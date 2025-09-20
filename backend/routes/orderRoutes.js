const express = require("express")
const OrderController = require("../controllers/OrderController")
const { auth,adminAuth } = require("../middleware/auth")
const { recordOrderStockMovement } = require("../middleware/stockMiddleware")

const router = express.Router()



router.post("/",auth, recordOrderStockMovement, OrderController.createOrder)

router.get("/", auth,OrderController.getUserOrders)
console.log(typeof OrderController.getUserOrders); 

router.get("/:id",auth, OrderController.getOrderById)
router.put("/:id/cancel",auth, OrderController.cancelOrder)

module.exports = router
