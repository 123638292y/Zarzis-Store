const mongoose = require("mongoose")

const userActivitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["view", "search", "purchase", "cart_add", "wishlist_add"],
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
    },
    searchQuery: String,
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    metadata: {
      userAgent: String,
      ipAddress: String,
      location: {
        country: String,
        city: String,
        coordinates: [Number], // [longitude, latitude]
      },
    },
  },
  {
    timestamps: true,
  },
)

// Index for better performance
userActivitySchema.index({ user: 1, createdAt: -1 })
userActivitySchema.index({ product: 1, type: 1 })

module.exports = mongoose.model("UserActivity", userActivitySchema)
