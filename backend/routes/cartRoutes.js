const express = require("express")
const { body } = require("express-validator")
const CartController = require("../controllers/CartController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// Validation rules
const addToCartValidation = [
  body("productId").isMongoId().withMessage("Valid product ID is required"),
  body("quantity").optional().isInt({ min: 1 }).withMessage("Quantity must be at least 1"),
]

const updateCartValidation = [body("quantity").isInt({ min: 1 }).withMessage("Quantity must be at least 1")]

const applyCouponValidation = [body("couponCode").trim().isLength({ min: 1 }).withMessage("Coupon code is required")]

// Apply auth middleware to all routes
router.use(auth)

// Cart routes
router.get("/", CartController.getCart)
router.post("/add", addToCartValidation, CartController.addToCart)
router.put("/items/:itemId", updateCartValidation, CartController.updateCartItem)
router.delete("/items/:itemId", CartController.removeFromCart)
router.delete("/clear", CartController.clearCart)
router.post("/coupon", applyCouponValidation, CartController.applyCoupon)
router.delete("/coupon", CartController.removeCoupon)

module.exports = router
