# Saga Pattern — E-commerce Checkout
Design: I used an Orchestration-based Saga pattern. The `SagaOrchestrator` manages the transaction flow and ensures data consistency by executing compensation logic in LIFO (Last-In, First-Out) order if a failure occurs.

Code Link: [ОСЫ ЖЕРГЕ ГИТХАБ СІЛТЕМЕСІН ҚОЙЫҢЫЗ]

---

## Table of Contents
- [Project Structure](#project-structure)
- [Saga Steps](#saga-steps)
- [Compensation Flow](#compensation-flow)
- [API](#api)
- [Getting Started](#getting-started)
- [Running Tests](#running-tests)

---

## How it works

```
Step 1 (Payment)   →  Step 2 (Inventory)  →  Step 3 (Shipping)
    ✔ charged           ✔ reserved              ✖ FAILED
         ↑                   ↑
    ← compensate        ← compensate
       (refund)           (release)
```

---

## Project Structure

```
saga-pattern-ecommerce/
├── src/
│   ├── saga/
│   │   └── SagaOrchestrator.js   # Core orchestrator engine
│   ├── steps/
│   │   ├── PaymentStep.js        # Payment do/compensate
│   │   ├── InventoryStep.js      # Inventory do/compensate
│   │   └── ShippingStep.js       # Shipping do/compensate
│   ├── services/
│   │   ├── PaymentService.js     # Payment business logic
│   │   ├── InventoryService.js   # Inventory business logic
│   │   └── ShippingService.js    # Shipping business logic
│   ├── workflows/
│   │   └── CheckoutWorkflow.js   # Assembles the saga
│   ├── routes/
│   │   └── checkoutRoutes.js     # Express route handlers
│   ├── app.js                    # Express app
│   └── index.js                  # Server entry point
├── tests/
│   ├── saga/
│   │   └── SagaOrchestrator.test.js
│   └── integration/
│       └── checkout.test.js
├── package.json
└── README.md
```

---

## Saga Steps

### 1. Payment Step
- **execute**: Calls `PaymentService.charge()` — charges the customer's card. Stores `paymentId` in the saga context.
- **compensate**: Calls `PaymentService.refund()` — refunds the charge.

### 2. Inventory Step
- **execute**: Calls `InventoryService.reserve()` — decrements stock for all order items. Stores `reservationId` in context.
- **compensate**: Calls `InventoryService.release()` — restores the deducted stock.

### 3. Shipping Step
- **execute**: Calls `ShippingService.schedule()` — schedules a delivery. Stores `shipmentId` in context.
- **compensate**: Calls `ShippingService.cancel()` — cancels the scheduled shipment.

---

## Compensation Flow

| Failure point | Compensations triggered |
|---|---|
| Payment fails | *(none — nothing was done yet)* |
| Inventory fails | Payment → refund |
| Shipping fails | Inventory → release, Payment → refund |

---

## API

### `POST /api/checkout`

**Request body:**
```json
{
  "orderId":   "ORD-123",
  "amount":    99.99,
  "cardToken": "tok_visa",
  "items":     [{ "productId": "PROD-001", "quantity": 2 }],
  "address":   { "street": "123 Main St", "city": "Almaty", "zip": "050000", "country": "KZ" }
}
```

**Success response `200`:**
```json
{
  "success": true,
  "message": "Checkout completed successfully.",
  "data": {
    "orderId": "ORD-123",
    "status": "COMPLETED",
    "paymentId": "PAY-ORD-123",
    "reservationId": "RES-ORD-123",
    "shipmentId": "SHIP-ORD-123"
  }
}
```

**Failure response `422`:**
```json
{
  "success": false,
  "message": "Checkout failed. All completed steps have been compensated.",
  "failedStep": "Inventory",
  "error": "Inventory: insufficient stock for product \"PROD-003\"."
}
```

### `GET /health`
Returns `{ "status": "ok" }`.

---

## Getting Started

```bash
# Install dependencies
npm install

# Start server (port 3000)
npm start

# Development with auto-reload
npm run dev
```

**Example request with curl:**
```bash
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "ORD-001",
    "amount": 49.99,
    "cardToken": "tok_visa",
    "items": [{"productId": "PROD-001", "quantity": 1}],
    "address": {"street": "1 Main St", "city": "Almaty", "zip": "050000", "country": "KZ"}
  }'
```

**Trigger a failure (out-of-stock product):**
```bash
curl -X POST http://localhost:3000/api/checkout \
  -H "Content-Type: application/json" \
  -d '{
    "orderId": "ORD-002",
    "amount": 29.99,
    "cardToken": "tok_visa",
    "items": [{"productId": "PROD-003", "quantity": 1}],
    "address": {"street": "2 Side St", "city": "Astana", "zip": "010000", "country": "KZ"}
  }'
```
This will charge the card, fail on inventory, then **automatically refund** the charge.

---

## Running Tests

```bash
npm test
```

Tests cover:
- ✅ Successful checkout end-to-end
- ✅ Payment failure (no compensation needed)
- ✅ Inventory failure → payment refunded
- ✅ Shipping failure → payment refunded + inventory released
- ✅ Orchestrator reverse-order compensation logic
- ✅ Invalid step definition guard
