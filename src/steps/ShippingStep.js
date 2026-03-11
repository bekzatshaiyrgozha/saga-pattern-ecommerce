const ShippingService = require('../services/ShippingService');

/**
 * ShippingStep
 *
 * do:          Schedules a shipment for the order.
 * compensate:  Cancels the shipment if a later step fails (or if this step itself failed after scheduling).
 *
 * Reads from context:  orderId, address ({ street, city, zip, country })
 * Writes to context:   shipmentId
 */
const ShippingStep = {
  name: 'Shipping',

  async execute(context) {
    const { orderId, address } = context;
    const shipmentId = await ShippingService.schedule({ orderId, address });
    context.shipmentId = shipmentId;
  },

  async compensate(context) {
    if (context.shipmentId) {
      await ShippingService.cancel({ shipmentId: context.shipmentId });
      console.log(`[ShippingStep] Compensation: cancelled shipment ${context.shipmentId}`);
    }
  },
};

module.exports = ShippingStep;
