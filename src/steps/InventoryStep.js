const InventoryService = require('../services/InventoryService');

/**
 * InventoryStep
 *
 * do:          Reserves stock for the order items.
 * compensate:  Releases the reservation if a later step fails.
 *
 * Reads from context:  orderId, items ([{ productId, quantity }])
 * Writes to context:   reservationId
 */
const InventoryStep = {
  name: 'Inventory',

  async execute(context) {
    const { orderId, items } = context;
    const reservationId = await InventoryService.reserve({ orderId, items });
    context.reservationId = reservationId;
  },

  async compensate(context) {
    if (context.reservationId) {
      await InventoryService.release({
        reservationId: context.reservationId,
        items: context.items,
      });
      console.log(`[InventoryStep] Compensation: released reservation ${context.reservationId}`);
    }
  },
};

module.exports = InventoryStep;
