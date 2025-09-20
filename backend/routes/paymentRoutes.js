const express = require("express")
const PaymentController = require("../controllers/PaymentController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// All routes require authentication
router.post("/create-intent", auth, PaymentController.createPaymentIntent)
router.get("/methods", auth, PaymentController.getPaymentMethods)
router.delete("/methods/:paymentMethodId", auth, PaymentController.deletePaymentMethod)
router.put("/methods/:paymentMethodId/default", auth, PaymentController.setDefaultPaymentMethod)
router.post("/refund", auth, PaymentController.processRefund)

module.exports = router
