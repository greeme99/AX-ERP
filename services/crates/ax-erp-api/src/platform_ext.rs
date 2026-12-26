// Sprint 1-2 API: 결재 상태머신, 월마감 역분개, 시리얼 계보 역추적, MFDS 우선 UDI 메타
use std::collections::{HashSet, VecDeque};

use axum::{
    extract::{Extension, Path, Query, State},
    http::StatusCode,
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use erp_core::{auth::Actor, next_code, AppError};
use erp_domain::{
    finance::{JournalEntry, JournalEntryLine, JournalEntryWithLines},
    platform_ext::{
        assert_approval_decidable, normalize_approval_decision, normalize_udi_authority,
        swap_debit_credit, ApprovalRequest, CreateApprovalDto, CreateGenealogyLinkDto,
        CreateUdiRecordDto, DecideApprovalDto, GenealogyLink, GenealogyTraceResult, UdiRecord,
    },
};
use rust_decimal::Decimal;
use serde::Deserialize;
use uuid::Uuid;

use crate::AppState;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ContextQuery {
    pub company_code: Option<String>,
    pub plant_code: Option<String>,
}

pub fn routes() -> Router<AppState> {
    Router::new()
        .route("/approvals", get(list_approvals).post(create_approval))
        .route("/approvals/:id/decide", post(decide_approval))
        .route(
            "/finance/journal-entries/:id/reverse",
            post(reverse_journal_entry),
        )
        .route("/trace/genealogy", post(create_genealogy_link))
        .route("/trace/genealogy/:ref_key", get(trace_genealogy))
        .route("/trace/udi", get(list_udi_records).post(create_udi_record))
}

async fn list_approvals(
    State(state): State<AppState>,
    Query(q): Query<ContextQuery>,
) -> Result<Json<Vec<ApprovalRequest>>, AppError> {
    let items: Vec<ApprovalRequest> = match (q.company_code, q.plant_code) {
        (Some(cc), Some(pc)) => {
            sqlx::query_as(
                "SELECT * FROM erp.approval_requests WHERE company_code = $1 AND plant_code = $2 ORDER BY requested_at DESC",
            )
            .bind(cc)
            .bind(pc)
            .fetch_all(&state.pool)
            .await?
        }
        (Some(cc), None) => {
            sqlx::query_as(
                "SELECT * FROM erp.approval_requests WHERE company_code = $1 ORDER BY requested_at DESC",
            )
            .bind(cc)
            .fetch_all(&state.pool)
            .await?
        }
        _ => {
            sqlx::query_as("SELECT * FROM erp.approval_requests ORDER BY requested_at DESC")
                .fetch_all(&state.pool)
                .await?
        }
    };
    Ok(Json(items))
}

async fn create_approval(
    State(state): State<AppState>,
    actor: Option<Extension<Actor>>,
    Json(dto): Json<CreateApprovalDto>,
) -> Result<(StatusCode, Json<ApprovalRequest>), AppError> {
    let requested_by = actor.map(|Extension(a)| a.actor_id);
    let approval_no = next_code(&state.pool, "APPROVAL").await?;
    let row: ApprovalRequest = sqlx::query_as(
        r#"
        INSERT INTO erp.approval_requests
            (id, approval_no, company_code, plant_code, doc_type, doc_id, requested_by, comment)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
        "#,
    )
    .bind(Uuid::now_v7())
    .bind(approval_no)
    .bind(dto.company_code.unwrap_or_else(|| "AX".to_string()))
    .bind(dto.plant_code.unwrap_or_else(|| "P01".to_string()))
    .bind(dto.doc_type)
    .bind(dto.doc_id)
    .bind(requested_by)
    .bind(dto.comment)
    .fetch_one(&state.pool)
    .await?;

    Ok((StatusCode::CREATED, Json(row)))
}

async fn decide_approval(
    State(state): State<AppState>,
    actor: Option<Extension<Actor>>,
    Path(id): Path<Uuid>,
    Json(dto): Json<DecideApprovalDto>,
) -> Result<Json<ApprovalRequest>, AppError> {
    let decided_by = if let Some(Extension(a)) = actor {
        a.require_any_role(&["erp:supervisor", "erp:admin"])?;
        Some(a.actor_id)
    } else {
        None
    };
    let decision = normalize_approval_decision(&dto.decision)?;

    let mut tx = state.pool.begin().await?;
    let existing: ApprovalRequest =
        sqlx::query_as("SELECT * FROM erp.approval_requests WHERE id = $1")
            .bind(id)
            .fetch_optional(&mut *tx)
            .await?
            .ok_or_else(|| AppError::not_found("결재 요청을 찾을 수 없습니다"))?;
    assert_approval_decidable(&existing.status)?;

    let updated: ApprovalRequest = sqlx::query_as(
        r#"
        UPDATE erp.approval_requests
        SET status = $2, decided_by = $3, comment = COALESCE($4, comment), decided_at = NOW()
        WHERE id = $1 AND status = 'PENDING'
        RETURNING *
        "#,
    )
    .bind(id)
    .bind(decision)
    .bind(decided_by)
    .bind(dto.comment)
    .fetch_one(&mut *tx)
    .await?;

    tx.commit().await?;
    Ok(Json(updated))
}

/// Creates a balanced reversal journal entry (swapped DR/CR) linked via `reverses_entry_id`.
async fn reverse_journal_entry(
    State(state): State<AppState>,
    actor: Option<Extension<Actor>>,
    Path(id): Path<Uuid>,
) -> Result<(StatusCode, Json<JournalEntryWithLines>), AppError> {
    let created_by = if let Some(Extension(a)) = actor {
        a.require_any_role(&["erp:supervisor", "erp:admin"])?;
        Some(a.actor_id)
    } else {
        None
    };

    let mut tx = state.pool.begin().await?;
    let orig: JournalEntry = sqlx::query_as("SELECT * FROM erp.journal_entries WHERE id = $1")
        .bind(id)
        .fetch_optional(&mut *tx)
        .await?
        .ok_or_else(|| AppError::not_found("원본 전표를 찾을 수 없습니다"))?;
    if orig.status == "REVERSED" {
        return Err(AppError::conflict(
            "Already reversed",
            "이미 역분개된 전표입니다",
        ));
    }

    let orig_lines: Vec<JournalEntryLine> = sqlx::query_as(
        "SELECT * FROM erp.journal_entry_lines WHERE journal_entry_id = $1 ORDER BY line_no ASC",
    )
    .bind(id)
    .fetch_all(&mut *tx)
    .await?;

    let swapped = swap_debit_credit(
        &orig_lines
            .iter()
            .map(|l| (l.account_code.clone(), l.debit, l.credit))
            .collect::<Vec<_>>(),
    );

    let now = Utc::now();
    let period_key = now.format("%Y-%m").to_string();
    let entry_no = next_code(&state.pool, "JOURNAL_ENTRY").await?;
    let rev_id = Uuid::now_v7();

    let rev_entry: JournalEntry = sqlx::query_as(
        r#"
        INSERT INTO erp.journal_entries
            (id, entry_no, company_code, entry_date, period_key, currency, description, ref_type, ref_id, reverses_entry_id, created_by)
        VALUES ($1, $2, $3, $4, $5, $6, $7, 'REVERSAL', $8, $8, $9)
        RETURNING *
        "#,
    )
    .bind(rev_id)
    .bind(entry_no)
    .bind(&orig.company_code)
    .bind(now)
    .bind(period_key)
    .bind(&orig.currency)
    .bind(format!("역분개: {}", orig.entry_no))
    .bind(orig.id)
    .bind(created_by)
    .fetch_one(&mut *tx)
    .await?;

    let mut rev_lines = Vec::with_capacity(swapped.len());
    for (idx, (acc, dr, cr)) in swapped.into_iter().enumerate() {
        let line: JournalEntryLine = sqlx::query_as(
            r#"
            INSERT INTO erp.journal_entry_lines
                (id, journal_entry_id, line_no, account_code, debit, credit, memo)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING *
            "#,
        )
        .bind(Uuid::now_v7())
        .bind(rev_id)
        .bind((idx + 1) as i32)
        .bind(acc)
        .bind(dr)
        .bind(cr)
        .bind(format!("Reversal of {}", orig.entry_no))
        .fetch_one(&mut *tx)
        .await?;
        rev_lines.push(line);
    }

    sqlx::query("UPDATE erp.journal_entries SET status = 'REVERSED' WHERE id = $1")
        .bind(id)
        .execute(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok((
        StatusCode::CREATED,
        Json(JournalEntryWithLines {
            entry: rev_entry,
            lines: rev_lines,
        }),
    ))
}

async fn create_genealogy_link(
    State(state): State<AppState>,
    Json(dto): Json<CreateGenealogyLinkDto>,
) -> Result<(StatusCode, Json<GenealogyLink>), AppError> {
    let row: GenealogyLink = sqlx::query_as(
        r#"
        INSERT INTO erp.genealogy_links
            (id, company_code, plant_code, parent_type, parent_ref, child_type, child_ref, qty)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
        "#,
    )
    .bind(Uuid::now_v7())
    .bind(dto.company_code.unwrap_or_else(|| "AX".to_string()))
    .bind(dto.plant_code.unwrap_or_else(|| "P01".to_string()))
    .bind(dto.parent_type)
    .bind(dto.parent_ref)
    .bind(dto.child_type)
    .bind(dto.child_ref)
    .bind(dto.qty.unwrap_or(Decimal::ONE))
    .fetch_one(&state.pool)
    .await?;

    Ok((StatusCode::CREATED, Json(row)))
}

async fn trace_genealogy(
    State(state): State<AppState>,
    Path(ref_key): Path<String>,
) -> Result<Json<GenealogyTraceResult>, AppError> {
    let all_links: Vec<GenealogyLink> =
        sqlx::query_as("SELECT * FROM erp.genealogy_links ORDER BY linked_at ASC")
            .fetch_all(&state.pool)
            .await?;

    let mut upstream = Vec::new();
    let mut visited_up = HashSet::new();
    let mut q_up = VecDeque::new();
    visited_up.insert(ref_key.clone());
    q_up.push_back(ref_key.clone());
    while let Some(cur) = q_up.pop_front() {
        for link in &all_links {
            if link.child_ref == cur && visited_up.insert(link.parent_ref.clone()) {
                upstream.push(link.clone());
                q_up.push_back(link.parent_ref.clone());
            }
        }
    }

    let mut downstream = Vec::new();
    let mut visited_dn = HashSet::new();
    let mut q_dn = VecDeque::new();
    visited_dn.insert(ref_key.clone());
    q_dn.push_back(ref_key.clone());
    while let Some(cur) = q_dn.pop_front() {
        for link in &all_links {
            if link.parent_ref == cur && visited_dn.insert(link.child_ref.clone()) {
                downstream.push(link.clone());
                q_dn.push_back(link.child_ref.clone());
            }
        }
    }

    Ok(Json(GenealogyTraceResult {
        target_ref: ref_key,
        upstream,
        downstream,
    }))
}

async fn list_udi_records(
    State(state): State<AppState>,
) -> Result<Json<Vec<UdiRecord>>, AppError> {
    let items: Vec<UdiRecord> =
        sqlx::query_as("SELECT * FROM erp.udi_records ORDER BY created_at DESC")
            .fetch_all(&state.pool)
            .await?;
    Ok(Json(items))
}

async fn create_udi_record(
    State(state): State<AppState>,
    Json(dto): Json<CreateUdiRecordDto>,
) -> Result<(StatusCode, Json<UdiRecord>), AppError> {
    let authority = normalize_udi_authority(dto.authority.as_deref())?;
    let row: UdiRecord = sqlx::query_as(
        r#"
        INSERT INTO erp.udi_records
            (id, company_code, plant_code, item_id, serial_no, lot_no, authority, udi_di, udi_pi, manufactured_at, expires_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
        "#,
    )
    .bind(Uuid::now_v7())
    .bind(dto.company_code.unwrap_or_else(|| "AX".to_string()))
    .bind(dto.plant_code.unwrap_or_else(|| "P01".to_string()))
    .bind(dto.item_id)
    .bind(dto.serial_no)
    .bind(dto.lot_no)
    .bind(authority)
    .bind(dto.udi_di)
    .bind(dto.udi_pi)
    .bind(dto.manufactured_at)
    .bind(dto.expires_at)
    .fetch_one(&state.pool)
    .await?;

    Ok((StatusCode::CREATED, Json(row)))
}
