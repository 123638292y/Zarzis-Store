const express = require("express")
const RecommendationController = require("../controllers/RecommendationController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// All routes require authentication
router.get("/", auth, RecommendationController.getRecommendations)
router.get("/recently-viewed", auth, RecommendationController.getRecentlyViewed)
router.post("/track", auth, RecommendationController.trackActivity)

module.exports = router
