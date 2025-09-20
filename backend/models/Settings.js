const mongoose = require("mongoose")

const settingsSchema = new mongoose.Schema(
  {
    general: {
      siteName: { type: String, default: "E-Commerce Store" },
      siteDescription: { type: String, default: "" },
      siteUrl: { type: String, default: "" },
      contactEmail: { type: String, default: "" },
      contactPhone: { type: String, default: "" },
      address: { type: String, default: "" },
      currency: { type: String, default: "USD" },
      timezone: { type: String, default: "UTC" },
      language: { type: String, default: "en" },
    },
    email: {
      smtpHost: { type: String, default: "" },
      smtpPort: { type: String, default: "587" },
      smtpUser: { type: String, default: "" },
      smtpPassword: { type: String, default: "" },
      fromEmail: { type: String, default: "" },
      fromName: { type: String, default: "" },
      enableEmailNotifications: { type: Boolean, default: false },
    },
    payment: {
      stripePublishableKey: { type: String, default: "" },
      stripeSecretKey: { type: String, default: "" },
      paypalClientId: { type: String, default: "" },
      paypalClientSecret: { type: String, default: "" },
      enableStripe: { type: Boolean, default: false },
      enablePaypal: { type: Boolean, default: false },
      enableCOD: { type: Boolean, default: true },
      taxRate: { type: String, default: "0" },
    },
    shipping: {
      freeShippingThreshold: { type: Number, default: 0 },
      standardShippingRate: { type: Number, default: 0 },
      expressShippingRate: { type: Number, default: 0 },
    },
    security: {
      enableTwoFactor: { type: Boolean, default: false },
      sessionTimeout: { type: Number, default: 24 }, // hours
      maxLoginAttempts: { type: Number, default: 5 },
    },
    notifications: {
      emailOnNewOrder: { type: Boolean, default: true },
      emailOnLowStock: { type: Boolean, default: true },
      emailOnNewReview: { type: Boolean, default: false },
      lowStockThreshold: { type: Number, default: 10 },
    },
    appearance: {
      primaryColor: { type: String, default: "#3B82F6" },
      secondaryColor: { type: String, default: "#10B981" },
      logo: { type: String, default: "" },
      favicon: { type: String, default: "" },
    },
  },
  {
    timestamps: true,
  },
)

module.exports = mongoose.model("Settings", settingsSchema)
