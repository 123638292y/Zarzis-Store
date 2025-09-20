const express = require("express")
const { body } = require("express-validator")
const ProductController = require("../controllers/ProductController")

const router = express.Router()

const productValidation = [
  body("name").trim().isLength({ min: 2 }).withMessage("Product name must be at least 2 characters"),
  body("description").trim().isLength({ min: 10 }).withMessage("Description must be at least 10 characters"),
  body("price").isFloat({ min: 0 }).withMessage("Price must be a positive number"),
  body("stock").isInt({ min: 0 }).withMessage("Stock must be a non-negative integer"),
  body("category").isMongoId().withMessage("Valid category ID is required"),
]

router.get("/featured", ProductController.getFeaturedProducts)
router.get("/", ProductController.getProducts)
router.get("/:id", ProductController.getProduct)

// jawha bahi

module.exports = router
