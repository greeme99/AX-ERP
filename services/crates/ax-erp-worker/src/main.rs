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
        wms_relay = ?cfg.wms_goods_issue_relay_url,
        "ax-erp-worker started"
    );

    loop {
        let rows: Vec<OutboxRow> = match sqlx::query_as(
            r#"
            SELECT id, type, source, time::timestamptz AS time, payload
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
            let target = match row.event_type.as_str() {
                event_types::SHIPMENT_INSTRUCTION_ISSUED => cfg.wms_goods_issue_relay_url.as_deref(),
                _ => None,
            };

            if let Some(url) = target {
                let envelope = json!({
                    "specversion": "1.0",
                    "id": row.id,
                    "type": row.event_type,
                    "source": row.source,
                    "time": row.time,
                    "data": row.payload,
                });
                let mut req = client.post(url).json(&envelope);
                if let Some(secret) = &cfg.internal_event_secret {
                    req = req.header("x-internal-event-secret", secret);
                }
                match req.send().await {
                    Ok(resp) if resp.status().is_success() => {
                        let _ = sqlx::query(
                            "UPDATE erp.outbox SET published_at = NOW(), attempts = attempts + 1 WHERE id = $1",
                        )
                        .bind(row.id)
                        .execute(&pool)
                        .await;
                        tracing::info!(event_id = %row.id, event_type = %row.event_type, "outbox event relayed");
                    }
                    Ok(resp) => {
                        tracing::warn!(event_id = %row.id, status = %resp.status(), "relay returned non-2xx");
                        let _ = sqlx::query(
                            "UPDATE erp.outbox SET attempts = attempts + 1 WHERE id = $1",
                        )
                        .bind(row.id)
                        .execute(&pool)
                        .await;
                    }
                    Err(err) => {
                        tracing::warn!(event_id = %row.id, error = %err, "relay request failed");
                        let _ = sqlx::query(
                            "UPDATE erp.outbox SET attempts = attempts + 1 WHERE id = $1",
                        )
                        .bind(row.id)
                        .execute(&pool)
                        .await;
                    }
                }
            } else {
                // Mark non-relayed events as published so the queue stays clean until downstream URLs are configured.
                let _ = sqlx::query(
                    "UPDATE erp.outbox SET published_at = NOW() WHERE id = $1",
                )
                .bind(row.id)
                .execute(&pool)
                .await;
            }
        }

        tokio::time::sleep(interval).await;
    }
}
