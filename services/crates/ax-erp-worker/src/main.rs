use std::{fs, time::Duration};

use chrono::{DateTime, Utc};
use erp_core::{event_types, init_db_pool, AppConfig};
use serde_json::{json, Value};
use uuid::Uuid;

struct MesShipmentRelay {
    url: String,
    client: reqwest::Client,
}

fn mes_shipment_relays_from_env() -> Result<(Option<MesShipmentRelay>, Option<MesShipmentRelay>), String> {
    let instruction_url = std::env::var("MES_SHIPMENT_INSTRUCTION_URL").ok().filter(|v| !v.trim().is_empty());
    let reservation_url = std::env::var("MES_SHIPMENT_RESERVATION_URL").ok().filter(|v| !v.trim().is_empty());
    let identity_path = std::env::var("MES_SHIPMENT_INSTRUCTION_MTLS_IDENTITY_FILE").ok().filter(|v| !v.trim().is_empty());
    let ca_path = std::env::var("MES_SHIPMENT_INSTRUCTION_MTLS_CA_FILE").ok().filter(|v| !v.trim().is_empty());
    if instruction_url.is_none() && reservation_url.is_none() && identity_path.is_none() && ca_path.is_none() {
        return Ok((None, None));
    }
    let (Some(identity_path), Some(ca_path)) = (identity_path, ca_path) else {
        return Err("MES shipment relays require client identity PEM and trusted CA PEM together".to_string());
    };
    if instruction_url.is_none() && reservation_url.is_none() {
        return Err("MES mTLS identity and CA require at least one configured relay URL".to_string());
    }
    let identity = reqwest::Identity::from_pem(&fs::read(identity_path).map_err(|e| format!("MES mTLS identity file unavailable: {e}"))?)
        .map_err(|e| format!("MES mTLS identity PEM is invalid: {e}"))?;
    let ca = reqwest::Certificate::from_pem(&fs::read(ca_path).map_err(|e| format!("MES mTLS CA file unavailable: {e}"))?)
        .map_err(|e| format!("MES mTLS CA PEM is invalid: {e}"))?;
    let client = reqwest::Client::builder().identity(identity).add_root_certificate(ca)
        .timeout(Duration::from_secs(10)).build()
        .map_err(|e| format!("MES mTLS HTTP client configuration failed: {e}"))?;
    Ok((
        instruction_url.map(|url| MesShipmentRelay { url, client: client.clone() }),
        reservation_url.map(|url| MesShipmentRelay { url, client }),
    ))
}

fn shipment_instruction_envelope(row: &OutboxRow) -> serde_json::Value {
    let event_type = if row.event_type == event_types::SHIPMENT_INSTRUCTION_ISSUED_LEGACY {
        event_types::SHIPMENT_INSTRUCTION_ISSUED
    } else {
        row.event_type.as_str()
    };
    let source = if event_type == event_types::SHIPMENT_INSTRUCTION_ISSUED {
        "/domains/erp"
    } else {
        row.source.as_str()
    };
    json!({
        "specversion": "1.0",
        "id": row.id,
        "type": event_type,
        "source": source,
        "time": row.time,
        "datacontenttype": "application/json",
        "data": row.payload,
    })
}

fn reservation_evidence_envelope(row: &OutboxRow) -> serde_json::Value {
    json!({
        "specversion": "1.0",
        "id": row.id,
        "type": row.event_type,
        "source": row.source,
        "time": row.time,
        "datacontenttype": "application/json",
        "data": row.payload,
    })
}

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
    let (mes_instruction_relay, mes_reservation_relay) =
        mes_shipment_relays_from_env().expect("invalid MES mTLS relay configuration");
    let interval = Duration::from_millis(cfg.outbox_poll_ms);

    tracing::info!(
        poll_ms = cfg.outbox_poll_ms,
        wms_relay_enabled = cfg.wms_goods_issue_relay_url.is_some(),
        mes_shipment_instruction_mtls_enabled = mes_instruction_relay.is_some(),
        mes_shipment_reservation_mtls_enabled = mes_reservation_relay.is_some(),
        "ax-erp-worker started"
    );

    loop {
        let rows: Vec<OutboxRow> = match sqlx::query_as(
            r#"
            SELECT id, type, source, time, payload
            FROM erp.outbox
            WHERE published_at IS NULL AND archived_at IS NULL
              AND type <> $1
            ORDER BY created_at ASC
            LIMIT 50
            "#,
        )
        .bind(event_types::SHIPMENT_LOT_RESERVATION_CREATED)
        .fetch_all(&pool)
        .await
        {
            Ok(r) => r,
            Err(err) => {
                tracing::error!(error = %err, "failed to poll erp.outbox");
                tokio::time::sleep(interval).await;
                continue;
use std::{fs, time::Duration};

use chrono::{DateTime, Utc};
use erp_core::{event_types, init_db_pool, AppConfig};
use serde_json::{json, Value};
use uuid::Uuid;

struct MesShipmentRelay {
    url: String,
    client: reqwest::Client,
}

fn mes_shipment_relays_from_env() -> Result<(Option<MesShipmentRelay>, Option<MesShipmentRelay>), String> {
    let instruction_url = std::env::var("MES_SHIPMENT_INSTRUCTION_URL").ok().filter(|v| !v.trim().is_empty());
    let reservation_url = std::env::var("MES_SHIPMENT_RESERVATION_URL").ok().filter(|v| !v.trim().is_empty());
    let identity_path = std::env::var("MES_SHIPMENT_INSTRUCTION_MTLS_IDENTITY_FILE").ok().filter(|v| !v.trim().is_empty());
    let ca_path = std::env::var("MES_SHIPMENT_INSTRUCTION_MTLS_CA_FILE").ok().filter(|v| !v.trim().is_empty());
    if instruction_url.is_none() && reservation_url.is_none() && identity_path.is_none() && ca_path.is_none() {
        return Ok((None, None));
    }
    let (Some(identity_path), Some(ca_path)) = (identity_path, ca_path) else {
        return Err("MES shipment relays require client identity PEM and trusted CA PEM together".to_string());
    };
    if instruction_url.is_none() && reservation_url.is_none() {
        return Err("MES mTLS identity and CA require at least one configured relay URL".to_string());
    }
    let identity = reqwest::Identity::from_pem(&fs::read(identity_path).map_err(|e| format!("MES mTLS identity file unavailable: {e}"))?)
        .map_err(|e| format!("MES mTLS identity PEM is invalid: {e}"))?;
    let ca = reqwest::Certificate::from_pem(&fs::read(ca_path).map_err(|e| format!("MES mTLS CA file unavailable: {e}"))?)
        .map_err(|e| format!("MES mTLS CA PEM is invalid: {e}"))?;
    let client = reqwest::Client::builder().identity(identity).add_root_certificate(ca)
        .timeout(Duration::from_secs(10)).build()
        .map_err(|e| format!("MES mTLS HTTP client configuration failed: {e}"))?;
    Ok((
        instruction_url.map(|url| MesShipmentRelay { url, client: client.clone() }),
        reservation_url.map(|url| MesShipmentRelay { url, client }),
    ))
}

fn shipment_instruction_envelope(row: &OutboxRow) -> serde_json::Value {
    let event_type = if row.event_type == event_types::SHIPMENT_INSTRUCTION_ISSUED_LEGACY {
        event_types::SHIPMENT_INSTRUCTION_ISSUED
    } else {
        row.event_type.as_str()
    };
    let source = if event_type == event_types::SHIPMENT_INSTRUCTION_ISSUED {
        "/domains/erp"
    } else {
        row.source.as_str()
    };
    json!({
        "specversion": "1.0",
        "id": row.id,
        "type": event_type,
        "source": source,
        "time": row.time,
        "datacontenttype": "application/json",
        "data": row.payload,
    })
}

fn reservation_evidence_envelope(row: &OutboxRow) -> serde_json::Value {
    json!({
        "specversion": "1.0",
        "id": row.id,
        "type": row.event_type,
        "source": row.source,
        "time": row.time,
        "datacontenttype": "application/json",
        "data": row.payload,
    })
}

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
    let (mes_instruction_relay, mes_reservation_relay) =
        mes_shipment_relays_from_env().expect("invalid MES mTLS relay configuration");
    let interval = Duration::from_millis(cfg.outbox_poll_ms);

    tracing::info!(
        poll_ms = cfg.outbox_poll_ms,
        wms_relay_enabled = cfg.wms_goods_issue_relay_url.is_some(),
        mes_shipment_instruction_mtls_enabled = mes_instruction_relay.is_some(),
        mes_shipment_reservation_mtls_enabled = mes_reservation_relay.is_some(),
        "ax-erp-worker started"
    );

    loop {
        let rows: Vec<OutboxRow> = match sqlx::query_as(
            r#"
            SELECT id, type, source, time, payload
            FROM erp.outbox
            WHERE published_at IS NULL AND archived_at IS NULL
              AND type <> $1
            ORDER BY created_at ASC
            LIMIT 50
            "#,
        )
        .bind(event_types::SHIPMENT_LOT_RESERVATION_CREATED)
        .fetch_all(&pool)
        .await
        {
            Ok(r) => r,
            Err(err) => {
                tracing::error!(error = %err, "failed to poll erp.outbox");
                // Reservation evidence is independently acknowledged only after the MES
        // durable inbox confirms receipt. It is never marked by the legacy WMS relay.
        if let Some(mes) = &mes_reservation_relay {
            let rows: Vec<OutboxRow> = match sqlx::query_as(
                r#"SELECT id, type, source, time, payload
                   FROM erp.outbox
                   WHERE type = $1 AND mes_published_at IS NULL AND archived_at IS NULL
                   ORDER BY created_at ASC
                   LIMIT 50"#,
            )
            .bind(event_types::SHIPMENT_LOT_RESERVATION_CREATED)
            .fetch_all(&pool)
            .await
            {
                Ok(rows) => rows,
                Err(err) => {
                    tracing::error!(error = %err, "failed to poll MES shipment LOT reservation evidence outbox");
                    Vec::new()
                }
            };
            for row in rows {
                let envelope = reservation_evidence_envelope(&row);
                match mes.client.post(&mes.url).json(&envelope).send().await {
                    Ok(resp) if resp.status().is_success() => {
                        let _ = sqlx::query(
                            "UPDATE erp.outbox SET mes_published_at = NOW(), mes_attempts = mes_attempts + 1 WHERE id = $1",
                        ).bind(row.id).execute(&pool).await;
                        tracing::info!(event_id = %row.id, "ERP reservation evidence durably acknowledged by MES mTLS inbox");
                    }
                    Ok(resp) => {
                        tracing::warn!(event_id = %row.id, status = %resp.status(), "MES reservation evidence relay returned non-2xx");
                        let _ = sqlx::query("UPDATE erp.outbox SET mes_attempts = mes_attempts + 1 WHERE id = $1")
                            .bind(row.id).execute(&pool).await;
                    }
                    Err(err) => {
                        tracing::warn!(event_id = %row.id, error = %err, "MES reservation evidence mTLS relay failed");
                        let _ = sqlx::query("UPDATE erp.outbox SET mes_attempts = mes_attempts + 1 WHERE id = $1")
                            .bind(row.id).execute(&pool).await;
                    }
                }
            }
        }

        tokio::time::sleep(interval).await;
                continue;
            }
        };

        // Reservation evidence is independently acknowledged only after the MES
        // durable inbox confirms receipt. It is never marked by the legacy WMS relay.
        if let Some(mes) = &mes_reservation_relay {
            let rows: Vec<OutboxRow> = match sqlx::query_as(
                r#"SELECT id, type, source, time, payload
                   FROM erp.outbox
                   WHERE type = $1 AND mes_published_at IS NULL AND archived_at IS NULL
                   ORDER BY created_at ASC
                   LIMIT 50"#,
            )
            .bind(event_types::SHIPMENT_LOT_RESERVATION_CREATED)
            .fetch_all(&pool)
            .await
            {
                Ok(rows) => rows,
                Err(err) => {
                    tracing::error!(error = %err, "failed to poll MES shipment LOT reservation evidence outbox");
                    Vec::new()
                }
            };
            for row in rows {
                let envelope = reservation_evidence_envelope(&row);
                match mes.client.post(&mes.url).json(&envelope).send().await {
                    Ok(resp) if resp.status().is_success() => {
                        let _ = sqlx::query(
                            "UPDATE erp.outbox SET mes_published_at = NOW(), mes_attempts = mes_attempts + 1 WHERE id = $1",
                        ).bind(row.id).execute(&pool).await;
                        tracing::info!(event_id = %row.id, "ERP reservation evidence durably acknowledged by MES mTLS inbox");
                    }
                    Ok(resp) => {
                        tracing::warn!(event_id = %row.id, status = %resp.status(), "MES reservation evidence relay returned non-2xx");
                        let _ = sqlx::query("UPDATE erp.outbox SET mes_attempts = mes_attempts + 1 WHERE id = $1")
                            .bind(row.id).execute(&pool).await;
                    }
                    Err(err) => {
                        tracing::warn!(event_id = %row.id, error = %err, "MES reservation evidence mTLS relay failed");
                        let _ = sqlx::query("UPDATE erp.outbox SET mes_attempts = mes_attempts + 1 WHERE id = $1")
                            .bind(row.id).execute(&pool).await;
                    }
                }
            }
        }

        for row in rows {
            let target = match row.event_type.as_str() {
                event_types::SHIPMENT_INSTRUCTION_ISSUED | event_types::SHIPMENT_INSTRUCTION_ISSUED_LEGACY => cfg.wms_goods_issue_relay_url.as_deref(),
                _ => None,
            };

            if let Some(url) = target {
                let envelope = shipment_instruction_envelope(&row);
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

        // MES has an independent delivery marker. A successful WMS relay cannot acknowledge
        // the event for MES; retries keep the same outbox row UUID and canonical envelope.
        if let Some(mes) = &mes_instruction_relay {
            let rows: Vec<OutboxRow> = match sqlx::query_as(
                r#"SELECT id, type, source, time, payload
                   FROM erp.outbox
                   WHERE (type = $1 OR type = $2) AND mes_published_at IS NULL AND archived_at IS NULL
                   ORDER BY created_at ASC
                   LIMIT 50"#,
            )
            .bind(event_types::SHIPMENT_INSTRUCTION_ISSUED)
            .bind(event_types::SHIPMENT_INSTRUCTION_ISSUED_LEGACY)
            .fetch_all(&pool)
            .await
            {
                Ok(rows) => rows,
                Err(err) => {
                    tracing::error!(error = %err, "failed to poll MES shipment-instruction outbox");
                    Vec::new()
                }
            };
            for row in rows {
                let envelope = shipment_instruction_envelope(&row);
                match mes.client.post(&mes.url).json(&envelope).send().await {
                    Ok(resp) if resp.status().is_success() => {
                        let _ = sqlx::query(
                            "UPDATE erp.outbox SET mes_published_at = NOW(), mes_attempts = mes_attempts + 1 WHERE id = $1",
                        ).bind(row.id).execute(&pool).await;
                        tracing::info!(event_id = %row.id, "ERP shipment instruction acknowledged by MES mTLS listener");
                    }
                    Ok(resp) => {
                        tracing::warn!(event_id = %row.id, status = %resp.status(), "MES shipment-instruction relay returned non-2xx");
                        let _ = sqlx::query("UPDATE erp.outbox SET mes_attempts = mes_attempts + 1 WHERE id = $1")
                            .bind(row.id).execute(&pool).await;
                    }
                    Err(err) => {
                        tracing::warn!(event_id = %row.id, error = %err, "MES shipment-instruction mTLS relay failed");
                        let _ = sqlx::query("UPDATE erp.outbox SET mes_attempts = mes_attempts + 1 WHERE id = $1")
                            .bind(row.id).execute(&pool).await;
                    }
                }
            }
        }

        tokio::time::sleep(interval).await;
    }
}
