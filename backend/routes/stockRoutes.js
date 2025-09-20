const express = require("express")
const StockController = require("../controllers/StockController")
const { auth, adminAuth } = require("../middleware/auth")

const router = express.Router()

// All stock routes require admin authentication
router.use(auth, adminAuth)

// Stock overview and dashboard
router.get("/overview", StockController.getStockOverview)
router.get("/reports", StockController.getStockReports)

// Stock movements
router.get("/movements", StockController.getStockMovements)
router.post("/adjustments", StockController.createStockAdjustment)
router.post("/bulk-adjustments", StockController.bulkStockAdjustment)

// Low stock and alerts
router.get("/low-stock", StockController.getLowStockProducts)
router.get("/alerts", StockController.getStockAlerts)
router.put("/alerts/:id/read", StockController.markAlertAsRead)
router.put("/alerts/:id/resolve", StockController.resolveAlert)

module.exports = router
