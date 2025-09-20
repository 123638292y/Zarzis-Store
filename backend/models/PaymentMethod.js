const mongoose = require("mongoose")

const paymentMethodSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["card", "paypal", "bank"],
      required: true,
    },
    provider: {
      type: String,
      enum: ["stripe", "paypal"],
      required: true,
    },
    providerPaymentMethodId: {
      type: String,
      required: true,
    },
    cardDetails: {
      last4: String,
      brand: String,
      expiryMonth: Number,
      expiryYear: Number,
    },
    paypalDetails: {
      email: String,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
)

module.exports = mongoose.model("PaymentMethod", paymentMethodSchema)
