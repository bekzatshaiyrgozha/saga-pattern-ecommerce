/**
 * In-memory shipment store.
 */
const shipments = new Map();

const ShippingService = {
  /**
   * Schedule a shipment for the order.
   * Throws if the shipping address is missing.
   * @param {{ orderId, address }} params
   * @returns {string} shipmentId
   */
  async schedule({ orderId, address }) {
    if (!address || !address.street || !address.city) {
      throw new Error('Shipping: invalid or missing shipping address.');
    }

    await delay(50);

    const shipmentId = `SHIP-${orderId}`;
    shipments.set(shipmentId, { orderId, address, status: 'SCHEDULED' });
    console.log(`[ShippingService] Scheduled shipment ${shipmentId} to ${address.city}`);
    return shipmentId;
  },

  /**
   * Cancel a previously scheduled shipment.
   * @param {string} shipmentId
   */
  async cancel({ shipmentId }) {
    const shipment = shipments.get(shipmentId);
    if (!shipment) {
      throw new Error(`Shipping: shipment ${shipmentId} not found.`);
    }
    await delay(50);
    shipment.status = 'CANCELLED';
    shipments.set(shipmentId, shipment);
    console.log(`[ShippingService] Cancelled shipment ${shipmentId}`);
  },

  // Expose store for tests
  _shipments: shipments,
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = ShippingService;
