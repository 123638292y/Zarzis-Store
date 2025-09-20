const express = require("express")
const passport = require("passport")
const { body } = require("express-validator")
const AuthController = require("../controllers/AuthController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// Validation rules
const registerValidation = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
body('password').isLength({ min: 6 })
  .withMessage('Le mot de passe doit contenir au moins 6 caractères')
  .matches(/^(?=.*[a-z])/).withMessage('Le mot de passe doit contenir au moins une lettre minuscule')
  .matches(/^(?=.*[A-Z])/).withMessage('Le mot de passe doit contenir au moins une lettre majuscule')
  .matches(/^(?=.*[\W_])/).withMessage('Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&* etc.)') ,
   body("phone").optional().isMobilePhone().withMessage("Please provide a valid phone number"),
]

const loginValidation = [
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
  body("password").notEmpty().withMessage("Password is required"),
]
const forgotPasswordValidation= [
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
]
const verifyCodeValidation= [
    body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
    body("code").notEmpty().withMessage("Code is required"),
]
const resetPasswordValidation= [
  body("email").isEmail().normalizeEmail().withMessage("Please provide a valid email"),
  body("code").notEmpty().withMessage("Code is required"),
  body('newPassword').isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères').matches(/^(?=.*[a-z])/).withMessage('Le mot de passe doit contenir au moins une lettre minuscule').matches(/^(?=.*[A-Z])/).withMessage('Le mot de passe doit contenir au moins une lettre majuscule').matches(/^(?=.*[\W_])/).withMessage('Le mot de passe doit contenir au moins un caractère spécial (!@#$%^&* etc.)') ,]



router.post("/register", registerValidation, AuthController.register)
router.post("/login", loginValidation, AuthController.login)
router.get("/me", auth, AuthController.getMe)
router.post("/forgot-password",forgotPasswordValidation, AuthController.forgotPassword)
router.post("/verify-code",verifyCodeValidation, AuthController.verifyCode);
router.post("/reset-password",resetPasswordValidation, AuthController.resetPassword)


router.get("/:provider/url", (req, res) => {
  const { provider } = req.params;
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const oauthUrls = {
    google: `${baseUrl}/auth/google`,
    facebook: `${baseUrl}/auth/facebook`,
  };

  if (oauthUrls[provider]) {
    res.json({ url: oauthUrls[provider] });
  } else {
    res.status(400).json({ error: "Unsupported provider" });
  }
});
// Google OAuth Routes
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  }),
)

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/api/auth/failure" }),
  AuthController.oauthSuccess,
)

// Facebook OAuth Routes
router.get(
  "/facebook",
  passport.authenticate("facebook", {
    scope: ["email"],
  }),
)

router.get(
  "/facebook/callback",
  passport.authenticate("facebook", { failureRedirect: "/api/auth/failure" }),
  AuthController.oauthSuccess,
)


// OAuth failure route
router.get("/failure", AuthController.oauthFailure)

module.exports = router
