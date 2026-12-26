use std::time::Duration;

use chrono::{DateTime, Utc};
use erp_core::{event_types, init_db_pool, AppConfig};
use serde_json::{json, Value};
use uuid::Uuid;

#[derive(sqlx::FromRow)]
struct OutboxRow {
    id: Uuid,
    #[sqlx(rename = "type")]
    event_type: String,
    source: String,
    time: DateTime<Utc>,
    payload: Value,
    attempts: i32,
}

fn resolve_targets<'a>(cfg: &'a AppConfig, event_type: &str) -> Vec<&'a str> {
    let mut targets = Vec::new();
    match event_type {
        event_types::SHIPMENT_INSTRUCTION_ISSUED => {
            if let Some(url) = cfg.wms_goods_issue_relay_url.as_deref() {
                targets.push(url);
            }
        }
        event_types::INVOICE_ISSUED => {
            if let Some(url) = cfg.eis_invoice_issued_url.as_deref() {
                targets.push(url);
            }
        }
        "erp.customer.updated" => {
            if let Some(url) = cfg.crm_customer_updated_url.as_deref() {
                targets.push(url);
            }
        }
        _ => {}
    }
    if let Some(archive_url) = cfg.event_archive_url.as_deref() {
        targets.push(archive_url);
    }
    targets
}

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "ax_erp_worker=info".into()),
        )
        .init();

    let cfg = AppConfig::from_env().expect("invalid configuration");
    let pool = init_db_pool(&cfg.database_url)
        .await
        .expect("failed to connect to PostgreSQL");
    let client = reqwest::Client::new();
    let interval = Duration::from_millis(cfg.outbox_poll_ms);

    tracing::info!(
        poll_ms = cfg.outbox_poll_ms,
        max_attempts = cfg.outbox_max_attempts,
        wms_relay = ?cfg.wms_goods_issue_relay_url,
        event_archive = ?cfg.event_archive_url,
        eis_relay = ?cfg.eis_invoice_issued_url,
        crm_relay = ?cfg.crm_customer_updated_url,
        "ax-erp-worker started"
    );

    loop {
        let rows: Vec<OutboxRow> = match sqlx::query_as(
            r#"
            SELECT id, type, source, time::timestamptz AS time, payload, attempts
            FROM erp.outbox
            WHERE published_at IS NULL AND archived_at IS NULL
            ORDER BY created_at ASC
            LIMIT 50
            "#,
        )
        .fetch_all(&pool)
        .await
        {
            Ok(r) => r,
            Err(err) => {
                tracing::error!(error = %err, "failed to poll erp.outbox");
                tokio::time::sleep(interval).await;
                continue;
            }
        };

        for row in rows {
            let targets = resolve_targets(&cfg, &row.event_type);

            if targets.is_empty() {
                let _ = sqlx::query(
                    "UPDATE erp.outbox SET published_at = NOW() WHERE id = $1",
                )
                .bind(row.id)
                .execute(&pool)
                .await;
                continue;
            }

            let envelope = json!({
                "specversion": "1.0",
                "id": row.id,
                "type": row.event_type,
                "source": row.source,
                "time": row.time,
                "data": row.payload,
            });

            let mut all_ok = true;
            for url in targets {
                let mut req = client.post(url).json(&envelope);
                if let Some(secret) = &cfg.internal_event_secret {
                    req = req.header("x-internal-event-secret", secret);
                }
                match req.send().await {
                    Ok(resp) if resp.status().is_success() => {
                        tracing::info!(
                            event_id = %row.id,
                            event_type = %row.event_type,
                            target = url,
                            "outbox event relayed"
                        );
                    }
                    Ok(resp) => {
                        all_ok = false;
                        tracing::warn!(
                            event_id = %row.id,
                            event_type = %row.event_type,
                            target = url,
                            status = %resp.status(),
                            "relay returned non-2xx"
                        );
                    }
                    Err(err) => {
                        all_ok = false;
                        tracing::warn!(
                            event_id = %row.id,
                            event_type = %row.event_type,
                            target = url,
                            error = %err,
                            "relay request failed"
                        );
                    }
                }
            }

            if all_ok {
                let _ = sqlx::query(
                    "UPDATE erp.outbox SET published_at = NOW(), attempts = attempts + 1 WHERE id = $1",
                )
                .bind(row.id)
                .execute(&pool)
                .await;
            } else {
                let next_attempts = row.attempts + 1;
                if next_attempts >= cfg.outbox_max_attempts {
                    let _ = sqlx::query(
                        "UPDATE erp.outbox SET attempts = $2, archived_at = NOW() WHERE id = $1",
                    )
                    .bind(row.id)
                    .bind(next_attempts)
                    .execute(&pool)
                    .await;
                    tracing::error!(
                        event_id = %row.id,
                        event_type = %row.event_type,
                        attempts = next_attempts,
                        "outbox event moved to DLQ (archived_at set)"
                    );
                } else {
                    let _ = sqlx::query(
                        "UPDATE erp.outbox SET attempts = $2 WHERE id = $1",
                    )
                    .bind(row.id)
                    .bind(next_attempts)
                    .execute(&pool)
                    .await;
                }
            }
        }

        tokio::time::sleep(interval).await;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_domain_and_archive_targets() {
        let cfg = AppConfig {
            database_url: String::new(),
            port: 4020,
            internal_event_secret: None,
            wms_goods_issue_relay_url: Some("http://wms/si".into()),
            event_archive_url: Some("http://archive/events".into()),
            eis_invoice_issued_url: Some("http://eis/invoice".into()),
            crm_customer_updated_url: Some("http://crm/customer".into()),
            outbox_poll_ms: 2000,
            outbox_max_attempts: 5,
            auth_required: true,
            keycloak_issuer: String::new(),
            keycloak_jwks_url: None,
            keycloak_audience: None,
            copilot_mode: "rule-based-v1".to_string(),
            gemini_api_key: None,
            gemini_model: "gemini-2.5-flash".to_string(),
        };

        assert_eq!(
            resolve_targets(&cfg, event_types::SHIPMENT_INSTRUCTION_ISSUED),
            vec!["http://wms/si", "http://archive/events"]
        );
        assert_eq!(
            resolve_targets(&cfg, event_types::INVOICE_ISSUED),
            vec!["http://eis/invoice", "http://archive/events"]
        );
        assert_eq!(
            resolve_targets(&cfg, "erp.customer.updated"),
            vec!["http://crm/customer", "http://archive/events"]
        );
        assert_eq!(
            resolve_targets(&cfg, event_types::PRODUCTION_ORDER_COMPLETED),
            vec!["http://archive/events"]
        );
    }
}
