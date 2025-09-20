const express = require("express")
const { body } = require("express-validator")
const CouponController = require("../controllers/CouponController")
const { auth, adminAuth } = require("../middleware/auth")

const router = express.Router()

// Validation rules
const couponValidation = [
  body("code").trim().isLength({ min: 3 }).withMessage("Coupon code must be at least 3 characters"),
  body("discountType").isIn(["percentage", "fixed"]).withMessage("Invalid discount type"),
  body("discountValue").isFloat({ min: 0 }).withMessage("Discount value must be positive"),
  body("validUntil").isISO8601().withMessage("Valid until date is required"),
]

// Public routes
router.get("/active", CouponController.getActiveCoupons)
router.post("/validate", CouponController.validateCoupon)
router.post("/apply", CouponController.applyCoupon)

// Admin routes
router.use(auth, adminAuth)
router.post("/", couponValidation, CouponController.createCoupon)
router.put("/:id", CouponController.updateCoupon)
router.delete("/:id", CouponController.deleteCoupon)

module.exports = router
