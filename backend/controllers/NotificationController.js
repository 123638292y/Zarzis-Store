const Notification = require("../models/Notification")
const nodemailer = require("nodemailer")

class NotificationController {
  // Get user notifications
  async getNotifications(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 20
      const skip = (page - 1) * limit

      const notifications = await Notification.find({ user: req.user.userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await Notification.countDocuments({ user: req.user.userId })
      const unreadCount = await Notification.countDocuments({
        user: req.user.userId,
        isRead: false,
      })

      res.json({
        success: true,
        notifications,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          total,
          unreadCount,
        },
      })
    } catch (error) {
      console.error("Get notifications error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Mark notification as read
  async markAsRead(req, res) {
    try {
      const { notificationId } = req.params

      await Notification.findOneAndUpdate(
        { _id: notificationId, user: req.user.userId },
        { isRead: true },
        { new: true },
      )

      res.json({
        success: true,
        message: "Notification marked as read",
      })
    } catch (error) {
      console.error("Mark notification as read error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Mark all notifications as read
  async markAllAsRead(req, res) {
    try {
      await Notification.updateMany({ user: req.user.userId }, { isRead: true })

      res.json({
        success: true,
        message: "All notifications marked as read",
      })
    } catch (error) {
      console.error("Mark all notifications as read error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Create notification (internal use)
  static async createNotification(data) {
    try {
      const notification = new Notification(data)
      await notification.save()

      // Send email if enabled
      if (data.sendEmail) {
        await this.sendEmailNotification(notification)
      }

      return notification
    } catch (error) {
      console.error("Create notification error:", error)
    }
  }

  // Send email notification
  static async sendEmailNotification(notification) {
    try {
      const transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: false,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      })

      const user = await notification.populate("user")

      const mailOptions = {
        from: process.env.FROM_EMAIL,
        to: user.email,
        subject: notification.title,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>${notification.title}</h2>
            <p>${notification.message}</p>
            <hr>
            <p style="color: #666; font-size: 12px;">
              This is an automated message from ECommerce Store.
            </p>
          </div>
        `,
      }

      await transporter.sendMail(mailOptions)

      // Mark email as sent
      notification.isEmailSent = true
      await notification.save()
    } catch (error) {
      console.error("Send email notification error:", error)
    }
  }
}

module.exports = new NotificationController()
