const Settings = require("../models/Settings")

class AdminSettingsController {
  // Get all settings
  async getSettings(req, res) {
    try {
      let settings = await Settings.findOne()

      if (!settings) {
        // Create default settings if none exist
        settings = new Settings({
          general: {
            siteName: "E-Commerce Store",
            siteDescription: "Your one-stop shop for everything",
            siteUrl: "https://yourstore.com",
            contactEmail: "contact@yourstore.com",
            contactPhone: "+1234567890",
            address: "123 Main St, City, Country",
            currency: "USD",
            timezone: "UTC",
            language: "en",
          },
          email: {
            smtpHost: "",
            smtpPort: "587",
            smtpUser: "",
            smtpPassword: "",
            fromEmail: "",
            fromName: "",
            enableEmailNotifications: false,
          },
          payment: {
            stripePublishableKey: "",
            stripeSecretKey: "",
            paypalClientId: "",
            paypalClientSecret: "",
            enableStripe: false,
            enablePaypal: false,
            enableCOD: true,
            taxRate: "0",
          },
        })
        await settings.save()
      }

      res.json({
        success: true,
        settings,
      })
    } catch (error) {
      console.error("Get settings error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Update settings
  async updateSettings(req, res) {
    try {
      const updateData = req.body

      let settings = await Settings.findOne()

      if (!settings) {
        settings = new Settings(updateData)
      } else {
        // Merge the update data with existing settings
        Object.keys(updateData).forEach((key) => {
          if (typeof updateData[key] === "object" && updateData[key] !== null) {
            settings[key] = { ...settings[key], ...updateData[key] }
          } else {
            settings[key] = updateData[key]
          }
        })
      }

      await settings.save()

      res.json({
        success: true,
        message: "Settings updated successfully",
        settings,
      })
    } catch (error) {
      console.error("Update settings error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new AdminSettingsController()
