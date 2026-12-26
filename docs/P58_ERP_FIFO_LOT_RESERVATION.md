# P58 ERP FIFO shipment LOT reservation

This draft adds a pre-dispatch ERP reservation contract without changing ERP production data or deployment.

## Data and allocation

- The stable ERP line key is `shipment_instruction_lines.id`.
- Reservation rows reference that line and store its ERP item, warehouse, UOM and quantity.
- LOTs are selected from `erp.lots` for the same item and warehouse in existing FIFO order (`received_at, id`).
- Existing active reservations are subtracted from lot and line availability while their rows are locked. A request may allocate one line across multiple LOTs.
- Reservation request IDs are idempotent. Replaying the same request returns the same reservation/allocation IDs; a different line, quantity or UOM under the same ID conflicts.
- Creating a reservation does not decrement inventory or LOT balances and does not create an inventory transaction.

## State and issue behavior

- A caller marks the reservation `DISPATCH_STARTED` before physical movement.
- Cancellation is allowed only from `RESERVED` with a positive no-issue evidence reference. Expired or started reservations are not released by timeout.
- A WMS goods-issue event may carry `reservationId`. ERP consumes only the linked LOT allocations, supports partial issues, and commits once the allocated quantity is fully issued.
- An unreserved legacy issue is rejected while the shipment line has an active reservation, preventing FIFO from silently taking reserved stock.
- Event inbox idempotency remains the replay guard. The configured internal event secret is checked on WMS goods-issue requests.

## Runtime and integration limits

- The reservation API is under the existing JWT-protected route tree and uses existing ERP operator/supervisor/admin role names.
- `ERP_SHIPMENT_LOT_RESERVATION_LEASE_SECONDS` is required; the E2E workflow sets it to 120 seconds only for synthetic testing. There is no production lease value in this PR.
- The caller must perform the MES HOLD gate before calling ERP's begin-dispatch operation. This PR does not add a WMS caller, automatic MES event forwarding, mTLS configuration, or proof that a physical carrier stopped.
- ERP LOT rows do not store a UOM; the implementation checks the shipment instruction line UOM and keeps it on the reservation. Item master/base-UOM cross-checking remains an integration prerequisite.
- Existing shipment-instruction creation still does not reserve stock automatically. A trusted caller must explicitly create the reservation and distribute the returned immutable reservation/allocation IDs to MES/WMS.

## Verification

The draft CI runs a fresh local PostgreSQL 16 database and the Rust API/worker O2C E2E. It checks FIFO LOT selection across two lots, replay and payload conflict, role rejection, non-posting reservation, legacy issue blocking, partial reserved issue, exact lot consumption, inventory reconciliation and event replay. No real ERP database, external WMS, production inventory, invoice, deployment or main branch is changed.
