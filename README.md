# PharmaTry Order Workflow API

This project implements the core order lifecycle for a pharmacy supply workflow. Pharmacies can submit carts, track order status, and reorder previous purchases, while administrators validate stock and progress orders through the approval pipeline.

## Getting started

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API will be available at `http://localhost:8000`. A simple health check is exposed at `/health`.

## Order lifecycle summary

* **Cart submission** – Pharmacies submit orders with line items. Quantities are validated against current stock before an order is recorded in a `pending` state.
* **Approval / rejection** – Administrators can approve or reject pending orders. Approvals atomically deduct stock levels; rejections capture a reason and record an audit entry.
* **Packing** – Approved orders can be marked as `packed` to complete the lifecycle. Invalid status transitions return `409 Conflict` responses.
* **Audit trail** – Every state transition writes to the order audit log, which is returned with order payloads so pharmacies can track progress and outcomes.
* **Reorder** – Pharmacies can rapidly place a new `pending` order using the items from a previous order, subject to stock validation.

All endpoints require an `X-Role` header (`pharmacy` or `admin`). Pharmacy actions also require an `X-Pharmacy-ID` header, which is used to enforce ownership over order resources.

## Testing

Automated tests cover stock guardrails, status transitions, unauthorized access, and reorder behaviour.

```bash
pytest
```
