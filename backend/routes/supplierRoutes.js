const express = require("express")
const { body } = require("express-validator")
const SupplierController = require("../controllers/SupplierController")
const { auth, adminAuth } = require("../middleware/auth")

const router = express.Router()

// Validation rules
const supplierValidation = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("companyName").trim().isLength({ min: 2 }).withMessage("Company name must be at least 2 characters"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("phone").trim().isLength({ min: 8 }).withMessage("Valid phone number is required"),
]

// All routes require authentication and admin access
router.use(auth, adminAuth)

// Routes
router.get("/", SupplierController.getAllSuppliers)
router.get("/stats", SupplierController.getSupplierStats)
router.get("/:id", SupplierController.getSupplier)
router.post("/", supplierValidation, SupplierController.createSupplier)
router.put("/:id", SupplierController.updateSupplier)
router.delete("/:id", SupplierController.deleteSupplier)
router.post("/:id/rate", SupplierController.rateSupplier)

module.exports = router
