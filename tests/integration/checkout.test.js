const request = require('supertest');
const app = require('../../src/app');
const InventoryService = require('../../src/services/InventoryService');
const PaymentService = require('../../src/services/PaymentService');
const ShippingService = require('../../src/services/ShippingService');

const validOrder = {
  orderId: 'ORD-TEST-1',
  amount: 49.99,
  cardToken: 'tok_visa',
  items: [{ productId: 'PROD-001', quantity: 2 }],
  address: { street: '1 Main St', city: 'Almaty', zip: '050000', country: 'KZ' },
};

describe('POST /api/checkout', () => {
  beforeEach(() => {
    // Reset inventory to known state before each test
    InventoryService._inventory.set('PROD-001', { quantity: 100 });
    InventoryService._inventory.set('PROD-002', { quantity: 50 });
    InventoryService._inventory.set('PROD-003', { quantity: 0 });
    PaymentService._payments.clear();
    ShippingService._shipments.clear();
  });

  // ── Happy path ─────────────────────────────────────────────────────────────

  test('returns 200 and all IDs on a successful checkout', async () => {
    const res = await request(app).post('/api/checkout').send(validOrder);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.paymentId).toBe(`PAY-${validOrder.orderId}`);
    expect(res.body.data.reservationId).toBe(`RES-${validOrder.orderId}`);
    expect(res.body.data.shipmentId).toBe(`SHIP-${validOrder.orderId}`);
    expect(res.body.data.status).toBe('COMPLETED');
  });

  test('stock is decreased after successful checkout', async () => {
    await request(app).post('/api/checkout').send(validOrder);
    expect(InventoryService._inventory.get('PROD-001').quantity).toBe(98);
  });

  // ── Validation ─────────────────────────────────────────────────────────────

  test('returns 400 when required fields are missing', async () => {
    const res = await request(app).post('/api/checkout').send({ orderId: 'X' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  // ── Payment failure → no compensation needed ────────────────────────────────

  test('returns 422 when payment fails (invalid card)', async () => {
    const res = await request(app)
      .post('/api/checkout')
      .send({ ...validOrder, orderId: 'ORD-FAIL-PAY', cardToken: 'invalid' });

    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.failedStep).toBe('Payment');
    // Inventory should NOT be touched
    expect(InventoryService._inventory.get('PROD-001').quantity).toBe(100);
  });

  // ── Inventory failure → Payment must be refunded ────────────────────────────

  test('refunds payment when inventory is out of stock', async () => {
    const res = await request(app).post('/api/checkout').send({
      ...validOrder,
      orderId: 'ORD-FAIL-INV',
      items: [{ productId: 'PROD-003', quantity: 1 }], // out of stock
    });

    expect(res.status).toBe(422);
    expect(res.body.failedStep).toBe('Inventory');

    // Payment was charged then refunded
    const payment = PaymentService._payments.get('PAY-ORD-FAIL-INV');
    expect(payment.status).toBe('REFUNDED');
  });

  // ── Shipping failure → Payment refunded + Inventory released ────────────────

  test('refunds payment and releases inventory when shipping fails (bad address)', async () => {
    const res = await request(app).post('/api/checkout').send({
      ...validOrder,
      orderId: 'ORD-FAIL-SHIP',
      address: { street: '', city: '', zip: '', country: '' }, // invalid address
    });

    expect(res.status).toBe(422);
    expect(res.body.failedStep).toBe('Shipping');

    // Payment refunded
    const payment = PaymentService._payments.get('PAY-ORD-FAIL-SHIP');
    expect(payment.status).toBe('REFUNDED');

    // Inventory released (stock restored)
    expect(InventoryService._inventory.get('PROD-001').quantity).toBe(100);
  });
});
