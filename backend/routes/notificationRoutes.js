const express = require("express")
const NotificationController = require("../controllers/NotificationController")
const { auth } = require("../middleware/auth")

const router = express.Router()

// All routes require authentication
router.get("/", auth, NotificationController.getNotifications)
router.put("/:notificationId/read", auth, NotificationController.markAsRead)
router.put("/mark-all-read", auth, NotificationController.markAllAsRead)

module.exports = router
