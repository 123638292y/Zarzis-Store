const mongoose = require("mongoose")

const cartItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    price: {
      type: Number,
      required: true,
    },
  },
  {
    timestamps: true,
  },
)

const cartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    items: [cartItemSchema],
    coupon: {
      code: String,
      discountAmount: Number,
      discountType: {
        type: String,
        enum: ["percentage", "fixed"],
      },
      discountValue: Number,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    totalItems: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  },
)

// Calculate totals before saving
cartSchema.pre("save", function (next) {
  this.totalItems = this.items.reduce((total, item) => total + item.quantity, 0)
  this.totalAmount = this.items.reduce((total, item) => total + item.price * item.quantity, 0)
  next()
})

// Virtual for final amount after discount
cartSchema.virtual("finalAmount").get(function () {
  let final = this.totalAmount
  if (this.coupon && this.coupon.discountAmount) {
    final -= this.coupon.discountAmount
  }
  return Math.max(final, 0)
})

// Ensure virtual fields are serialized
cartSchema.set("toJSON", { virtuals: true })

module.exports = mongoose.model("Cart", cartSchema)
