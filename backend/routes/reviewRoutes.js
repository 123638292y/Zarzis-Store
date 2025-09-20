const express = require("express")
const { body } = require("express-validator")
const ReviewController = require("../controllers/ReviewController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// Validation rules
const reviewValidation = [
  body("productId").isMongoId().withMessage("Valid product ID is required"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5"),
  body("comment").trim().isLength({ min: 10 }).withMessage("Comment must be at least 10 characters"),
]

// Public routes
router.get("/product/:productId",auth, ReviewController.getProductReviews)

// Protected routes
router.use(auth)
router.get("/user",auth, ReviewController.getUserReviews)
router.post("/",auth, reviewValidation, (req, res) => ReviewController.createReview(req, res))
router.put("/:id",auth, (req, res) => ReviewController.updateReview(req, res))
router.delete("/:id",auth, (req, res) => ReviewController.deleteReview(req, res))
router.put("/:id/helpful",auth, ReviewController. markHelpful)

module.exports = router
