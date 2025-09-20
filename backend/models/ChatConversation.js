const mongoose = require("mongoose")

const chatConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sessionId: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ["active", "resolved", "transferred", "closed"],
      default: "active",
    },
    category: {
      type: String,
      enum: ["general", "product", "order", "payment", "shipping", "technical", "complaint"],
      default: "general",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
    },
    assignedAgent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    tags: [String],
    satisfaction: {
      rating: {
        type: Number,
        min: 1,
        max: 5,
      },
      feedback: String,
      ratedAt: Date,
    },
    metadata: {
      userAgent: String,
      ipAddress: String,
      referrer: String,
      language: String,
    },
    lastActivity: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  },
)

chatConversationSchema.index({ user: 1, createdAt: -1 })
chatConversationSchema.index({ sessionId: 1 })
chatConversationSchema.index({ status: 1, priority: -1 })

module.exports = mongoose.model("ChatConversation", chatConversationSchema)
