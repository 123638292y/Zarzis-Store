const mongoose = require("mongoose")

const stockMovementSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    type: {
      type: String,
      enum: ["in", "out", "adjustment", "return", "damaged", "transfer"],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    previousStock: {
      type: Number,
      required: true,
    },
    newStock: {
      type: Number,
      required: true,
    },
    reason: {
      type: String,
      required: true,
    },
    reference: {
      type: String, // Order ID, Supplier ID, etc.
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    notes: String,
    cost: {
      type: Number,
      default: 0,
    },
    supplier: {
      type: String,
    },
    location: {
      type: String,
      default: "Main Warehouse",
    },
  },
  {
    timestamps: true,
  },
)

// Index for better performance
stockMovementSchema.index({ product: 1, createdAt: -1 })
stockMovementSchema.index({ type: 1, createdAt: -1 })

module.exports = mongoose.model("StockMovement", stockMovementSchema)
