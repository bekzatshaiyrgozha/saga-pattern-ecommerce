const express = require('express');
const { runCheckout } = require('../workflows/CheckoutWorkflow');

const router = express.Router();

/**
 * POST /api/checkout
 *
 * Body:
 * {
 *   "orderId":   "ORD-123",
 *   "amount":    99.99,
 *   "cardToken": "tok_visa",
 *   "items":     [{ "productId": "PROD-001", "quantity": 2 }],
 *   "address":   { "street": "123 Main St", "city": "Almaty", "zip": "050000", "country": "KZ" }
 * }
 */
router.post('/checkout', async (req, res) => {
  const { orderId, amount, cardToken, items, address } = req.body;

  // Basic validation
  if (!orderId || !amount || !cardToken || !items || !address) {
    return res.status(400).json({
      success: false,
      error: 'Missing required fields: orderId, amount, cardToken, items, address',
    });
  }

  try {
    const result = await runCheckout({ orderId, amount, cardToken, items, address });
    return res.status(200).json({
      success: true,
      message: 'Checkout completed successfully.',
      data: {
        orderId:       result.orderId,
        status:        result.status,
        paymentId:     result.paymentId,
        reservationId: result.reservationId,
        shipmentId:    result.shipmentId,
      },
    });
  } catch (err) {
    return res.status(422).json({
      success: false,
      message: 'Checkout failed. All completed steps have been compensated.',
      failedStep: err.step || 'unknown',
      error: err.message,
    });
  }
});

module.exports = router;
