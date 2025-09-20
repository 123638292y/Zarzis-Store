const express = require("express")
const WishlistController = require("../controllers/WishlistController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// Protected routes
router.get("/", auth, WishlistController.getWishlist)
router.post("/add", auth, WishlistController.addToWishlist)
router.delete("/remove/:productId", auth, WishlistController.removeFromWishlist)
router.post("/share", auth, WishlistController.shareWishlist)

// Public routes
router.get("/shared/:shareToken", WishlistController.getSharedWishlist)

module.exports = router
