const StockController = require("../controllers/StockController")

// Middleware to automatically record stock movements for orders
const recordOrderStockMovement = async (req, res, next) => {
  try {
    // Store original response methods
    const originalSend = res.send
    const originalJson = res.json

    // Override response methods to capture successful order creation
    res.send = function (data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // Parse response data
        let responseData
        try {
          responseData = typeof data === "string" ? JSON.parse(data) : data
        } catch (e) {
          responseData = data
        }

        // If this is a successful order creation, record stock movements
        if (responseData.success && responseData.order && req.method === "POST") {
          recordStockMovementsForOrder(responseData.order, req.user?.id)
        }
      }
      originalSend.call(this, data)
    }

    res.json = function (data) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        // If this is a successful order creation, record stock movements
        if (data.success && data.order && req.method === "POST") {
          recordStockMovementsForOrder(data.order, req.user?.id)
        }
      }
      originalJson.call(this, data)
    }

    next()
  } catch (error) {
    console.error("Stock middleware error:", error)
    next()
  }
}

// Helper function to record stock movements for order items
const recordStockMovementsForOrder = async (order, userId) => {
  try {
    if (!order.items || !Array.isArray(order.items)) return

    for (const item of order.items) {
      await StockController.recordStockMovement(
        item.product,
        "out",
        item.quantity,
        `Order ${order.orderNumber}`,
        userId,
        order._id,
      )
    }
  } catch (error) {
    console.error("Record order stock movements error:", error)
  }
}

module.exports = {
  recordOrderStockMovement,
}
