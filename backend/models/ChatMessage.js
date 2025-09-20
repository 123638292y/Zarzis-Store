const mongoose = require("mongoose")

const chatMessageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatConversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    senderType: {
      type: String,
      enum: ["user", "bot", "agent"],
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    messageType: {
      type: String,
      enum: ["text", "image", "file", "quick_reply", "card", "carousel"],
      default: "text",
    },
    metadata: {
      intent: String,
      confidence: Number,
      entities: [
        {
          entity: String,
          value: String,
          confidence: Number,
        },
      ],
      quickReplies: [String],
      attachments: [
        {
          type: String,
          url: String,
          name: String,
          size: Number,
        },
      ],
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    editedAt: Date,
    deletedAt: Date,
  },
  {
    timestamps: true,
  },
)



module.exports = mongoose.model("ChatMessage", chatMessageSchema)
