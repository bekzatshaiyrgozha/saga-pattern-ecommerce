const PaymentService = require('../services/PaymentService');

/**
 * PaymentStep
 *
 * do:          Charges the customer's card.
 * compensate:  Refunds the charge if a later step fails.
 *
 * Reads from context:  orderId, amount, cardToken
 * Writes to context:   paymentId
 */
const PaymentStep = {
  name: 'Payment',

  async execute(context) {
    const { orderId, amount, cardToken } = context;
    const paymentId = await PaymentService.charge({ orderId, amount, cardToken });
    context.paymentId = paymentId;
  },

  async compensate(context) {
    if (context.paymentId) {
      await PaymentService.refund({ paymentId: context.paymentId });
      console.log(`[PaymentStep] Compensation: refunded payment ${context.paymentId}`);
    }
  },
};

module.exports = PaymentStep;
