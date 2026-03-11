/**
 * In-memory "database" for payment records.
 * In a real system this would be a database table or external payment gateway.
 */
const payments = new Map();

const PaymentService = {
  /**
   * Charge the customer.
   * Throws if amount <= 0 or if the card is flagged as invalid.
   */
  async charge({ orderId, amount, cardToken }) {
    if (!cardToken || cardToken === 'invalid') {
      throw new Error('Payment declined: invalid card token.');
    }
    if (amount <= 0) {
      throw new Error('Payment declined: amount must be greater than zero.');
    }

    // Simulate async payment gateway call
    await delay(50);

    const paymentId = `PAY-${orderId}`;
    payments.set(paymentId, { orderId, amount, cardToken, status: 'CHARGED' });
    console.log(`[PaymentService] Charged $${amount} for order ${orderId} (paymentId: ${paymentId})`);
    return paymentId;
  },

  /**
   * Refund a previously charged payment.
   */
  async refund({ paymentId }) {
    const payment = payments.get(paymentId);
    if (!payment) {
      throw new Error(`Payment ${paymentId} not found for refund.`);
    }
    await delay(50);
    payment.status = 'REFUNDED';
    payments.set(paymentId, payment);
    console.log(`[PaymentService] Refunded payment ${paymentId}`);
  },

  // Expose store for tests
  _payments: payments,
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = PaymentService;
