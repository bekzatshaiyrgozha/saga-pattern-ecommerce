/**
 * In-memory inventory store.
 * Key: productId, Value: { quantity }
 */
const inventory = new Map([
  ['PROD-001', { quantity: 100 }],
  ['PROD-002', { quantity: 50 }],
  ['PROD-003', { quantity: 0 }], // intentionally out of stock for testing
]);

const InventoryService = {
  /**
   * Reserve (decrease) stock for the given items.
   * Throws if any item is out of stock.
   * @param {Array<{productId, quantity}>} items
   * @returns {string} reservationId
   */
  async reserve({ orderId, items }) {
    // Validate stock first (all-or-nothing)
    for (const { productId, quantity } of items) {
      const stock = inventory.get(productId);
      if (!stock) {
        throw new Error(`Inventory: product "${productId}" not found.`);
      }
      if (stock.quantity < quantity) {
        throw new Error(
          `Inventory: insufficient stock for product "${productId}". Available: ${stock.quantity}, requested: ${quantity}.`
        );
      }
    }

    // Deduct stock
    await delay(50);
    for (const { productId, quantity } of items) {
      const stock = inventory.get(productId);
      stock.quantity -= quantity;
      inventory.set(productId, stock);
    }

    const reservationId = `RES-${orderId}`;
    console.log(`[InventoryService] Reserved items for order ${orderId} (reservationId: ${reservationId})`);
    return reservationId;
  },

  /**
   * Release a previously made reservation (restore stock).
   * @param {string} reservationId
   * @param {Array<{productId, quantity}>} items
   */
  async release({ reservationId, items }) {
    await delay(50);
    for (const { productId, quantity } of items) {
      const stock = inventory.get(productId);
      if (stock) {
        stock.quantity += quantity;
        inventory.set(productId, stock);
      }
    }
    console.log(`[InventoryService] Released reservation ${reservationId}`);
  },

  // Expose store for tests
  _inventory: inventory,
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = InventoryService;
