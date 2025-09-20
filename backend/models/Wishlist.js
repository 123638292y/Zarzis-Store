const mongoose = require("mongoose")

const wishlistSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    products: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
          required: true,
        },
        addedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    isPublic: {
      type: Boolean,
      default: false,
    },
    shareToken: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
  },
)

// Generate share token when making wishlist public
wishlistSchema.pre("save", function (next) {
  if (this.isPublic && !this.shareToken) {
    this.shareToken = Math.random().toString(36).substr(2, 10)
  }
  next()
})

module.exports = mongoose.model("Wishlist", wishlistSchema)
