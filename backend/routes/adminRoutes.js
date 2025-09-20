const express = require("express")
const multer = require("multer")
const AdminController = require("../controllers/AdminController")
const AdminSettingsController = require("../controllers/AdminSettingsController")
const CategoryController = require("../controllers/CategoryController")
const ProductController = require("../controllers/ProductController")
const OrderController = require("../controllers/OrderController")
const CouponController = require("../controllers/CouponController")
const ReviewController = require("../controllers/ReviewController")

const { auth, adminAuth } = require("../middleware/auth")

const router = express.Router()

// Configure multer for file uploads
const upload = multer({ dest: "uploads/" }); // الملفات تُرفع هنا مؤقتاً


// All admin routes require authentication and admin role

// Dashboard & Analytics
router.get("/dashboard",auth,adminAuth,AdminController.getDashboardStats)
router.get("/analytics", auth,adminAuth,AdminController.getAnalytics)

// Users Management
router.get("/users",auth,adminAuth, AdminController.getUsers)
router.put("/users/:id/status",auth,adminAuth, AdminController.updateUserStatus)
router.delete("/users/:id",auth,adminAuth, AdminController.deleteUser)

// Orders Management
router.get("/orders",auth,adminAuth, OrderController.getOrders)
router.put("/orders/:id/status",auth,adminAuth, OrderController.updateOrderStatus)

// Products Management
router.get("/products", ProductController.getProducts)
router.post("/products", upload.array("images", 5),auth,adminAuth, ProductController.createProduct)
router.put("/products/:id", upload.array("images", 5),auth, ProductController.updateProduct)
router.delete("/products/:id",auth,adminAuth,auth, ProductController.deleteProduct)

// Categories Management
router.get("/categories", CategoryController.getCategories)
router.post("/categories",auth,adminAuth, upload.single("image"), CategoryController.createCategory)
router.put("/categories/:id",auth,adminAuth, upload.single("image"), CategoryController.updateCategory)
router.delete("/categories/:id",auth,adminAuth, CategoryController.deleteCategory)

// Coupons Management
router.get("/coupons",auth,adminAuth, CouponController.getCoupons)
router.post("/coupons",auth,adminAuth, CouponController.createCoupon)
router.put("/coupons/:id",auth,adminAuth, CouponController.updateCoupon)
router.delete("/coupons/:id",auth,adminAuth, CouponController.deleteCoupon)

// Reviews Management
router.get("/reviews",auth,adminAuth, ReviewController.getReviews)
router.put("/reviews/:id/status",auth,adminAuth, (req, res) =>ReviewController.updateReviewStatus(req, res))
router.delete("/reviews/:id",auth,adminAuth, (req, res) =>ReviewController.deleteReview(req, res))

// Settings Management
router.get("/settings",auth,adminAuth, AdminSettingsController.getSettings)
router.put("/settings",auth,adminAuth, AdminSettingsController.updateSettings)

module.exports = router
