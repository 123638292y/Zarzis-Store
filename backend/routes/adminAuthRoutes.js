const express = require("express")
const { body } = require("express-validator")
const {
  registerAdmin,
  loginAdmin,
  getAdminProfile,
  updateAdminProfile,
} = require("../controllers/AdminAuthController")
const { auth, adminAuth } = require("../middleware/auth")

const router = express.Router()

// Validation middleware
/*const registerValidation = [
  body("name").trim().isLength({ min: 2, max: 50 }).withMessage("Name must be between 2 and 50 characters"),
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage("Password must contain uppercase, lowercase, number, and special character"),
  //body("phone").isMobilePhone().withMessage("Please provide a valid phone number"),
  body("adminInfo.department").notEmpty().withMessage("Department is required"),
  body("adminInfo.position")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Position must be between 2 and 100 characters"),
  body("adminInfo.authorizationCode").notEmpty().withMessage("Authorization code is required"),
]/*/

const loginValidation = [
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
  body("password").notEmpty().withMessage("Password is required"),
]

const changePasswordValidation = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("New password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage("New password must contain uppercase, lowercase, number, and special character"),
]

// Routes
router.post("/register",  registerAdmin)
router.post("/login", loginValidation, loginAdmin)
router.get("/profile", auth, adminAuth, getAdminProfile)
router.put("/profile", auth, adminAuth, updateAdminProfile)

module.exports = router
