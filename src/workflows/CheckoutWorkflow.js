const SagaOrchestrator = require('../saga/SagaOrchestrator');
const PaymentStep = require('../steps/PaymentStep');
const InventoryStep = require('../steps/InventoryStep');
const ShippingStep = require('../steps/ShippingStep');

/**
 * CheckoutWorkflow
 *
 * Orchestrates the e-commerce checkout saga in three steps:
 *   1. Payment   — charge the customer
 *   2. Inventory — reserve stock
 *   3. Shipping  — schedule delivery
 *
 * If any step fails, all previously completed steps are compensated
 * in reverse order (Shipping → Inventory → Payment).
 *
 * @param {Object} order
 * @param {string} order.orderId
 * @param {number} order.amount        - total charge amount
 * @param {string} order.cardToken     - payment card token
 * @param {Array}  order.items         - [{ productId, quantity }]
 * @param {Object} order.address       - { street, city, zip, country }
 *
 * @returns {Promise<Object>} final saga context on success
 * @throws  {Error}           saga error with .step and .context on failure
 */
async function runCheckout(order) {
  const saga = new SagaOrchestrator();

  saga
    .addStep(PaymentStep)
    .addStep(InventoryStep)
    .addStep(ShippingStep);

  const context = { ...order, status: 'IN_PROGRESS' };
  return saga.execute(context);
}

module.exports = { runCheckout };
