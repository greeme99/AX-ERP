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

- The ERP `begin-dispatch` transition is currently fail-closed. An ERP JWT role alone cannot mark dispatch started because no authenticated MES HOLD-gate handoff is connected yet.
- Cancellation is allowed only from `RESERVED` with a positive no-issue evidence reference. Expired or started reservations are not released by timeout.
- A WMS goods-issue event may carry `reservationId`. ERP consumes only the linked LOT allocations, supports partial issues, and commits once the allocated quantity is fully issued.
- An unreserved legacy issue is rejected while the shipment line has an active reservation, preventing FIFO from silently taking reserved stock.
- Event inbox idempotency remains the replay guard. Internal event requests fail closed when the internal secret is missing or mismatched.

## Runtime and integration limits

- The reservation API is under the existing JWT-protected route tree and uses existing ERP operator/supervisor/admin role names.
- `ERP_SHIPMENT_LOT_RESERVATION_LEASE_SECONDS` is required; the E2E workflow sets it to 120 seconds only for synthetic testing. There is no production lease value in this PR.
- The caller must perform the MES HOLD gate before calling ERP's begin-dispatch operation. This PR does not add a WMS caller, automatic MES event forwarding, mTLS configuration, or proof that a physical carrier stopped.
- ERP LOT rows do not store a UOM; the implementation checks the shipment instruction line UOM and keeps it on the reservation. Item master/base-UOM cross-checking remains an integration prerequisite.
- Existing shipment-instruction creation still does not reserve stock automatically. A trusted caller must explicitly create the reservation and distribute the returned immutable reservation/allocation IDs to MES/WMS.

## Verification

The draft CI runs a fresh local PostgreSQL 16 database and the Rust API/worker O2C E2E. It checks FIFO LOT selection across two lots, replay and payload conflict, role rejection, non-posting reservation, legacy issue blocking, partial reserved issue, exact lot consumption, inventory reconciliation and event replay. No real ERP database, external WMS, production inventory, invoice, deployment or main branch is changed.

## P59 integration review

- ERP reservation now checks the ERP item reference's active status, company and `base_uom`, plus the active warehouse reference and sales-order company, before reserving. The same item/UOM/company and warehouse checks run again before consuming a reservation.
- The P57 MES allocation stores the ERP shipment-line UUID, local item key, LOT, UOM and quantity, but it does not store the ERP reservation header UUID or per-LOT allocation UUID. The P57 test uses a MES-local item key; it does not prove a mapping to the ERP `item_id`. These keys need an authenticated importer/handshake before the two stores can claim the same allocation.
- P57 has no exposed ERP reservation caller and neither repository configures or verifies an mTLS peer identity. No synthetic caller is treated as a WMS or as proof of a physical handoff.
- Until that service contract exists, ERP begin-dispatch returns conflict and leaves the reservation unchanged. The synthetic ERP E2E manually establishes a dispatch-start state only to test the subsequent exact-LOT issue path; it does not validate or authorize a real handoff.
- Required integration contract: trusted service identity; exact ERP line UUID + reservation UUID + child allocation UUID; ERP item UUID to verified MES MDM item key; warehouse, LOT, exact base UOM and allocated quantity; atomic HOLD-gate result; idempotent request and reconciliation references. WMS pre-dispatch and failure/unknown-outcome behavior remain unverified.
