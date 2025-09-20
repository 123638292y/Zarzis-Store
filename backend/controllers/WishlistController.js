const Wishlist = require("../models/Wishlist")
const Product = require("../models/Product")
const UserActivity = require("../models/UserActivity")

class WishlistController {
  // Get user's wishlist
  async getWishlist(req, res) {
    try {
      const wishlist = await Wishlist.findOne({ user: req.user.userId }).populate({
        path: "products.product",
        select: "name price images averageRating reviewCount stock isActive",
        populate: {
          path: "category",
          select: "name",
        },
      })

      if (!wishlist) {
        return res.json({
          success: true,
          wishlist: { products: [] },
        })
      }

      // Filter out inactive products
      wishlist.products = wishlist.products.filter((item) => item.product && item.product.isActive)

      res.json({
        success: true,
        wishlist,
      })
    } catch (error) {
      console.error("Get wishlist error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Add product to wishlist
  async addToWishlist(req, res) {
    try {
      const { productId } = req.body

      // Check if product exists
      const product = await Product.findById(productId)
      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        })
      }

      let wishlist = await Wishlist.findOne({ user: req.user.userId })

      if (!wishlist) {
        wishlist = new Wishlist({
          user: req.user.userId,
          products: [{ product: productId }],
        })
      } else {
        // Check if product already in wishlist
        const existingItem = wishlist.products.find((item) => item.product.toString() === productId)

        if (existingItem) {
          return res.status(400).json({
            success: false,
            message: "Product already in wishlist",
          })
        }

        wishlist.products.push({ product: productId })
      }

      await wishlist.save()

      // Track user activity
      await UserActivity.create({
        user: req.user.userId,
        type: "wishlist_add",
        product: productId,
      })

      res.json({
        success: true,
        message: "Product added to wishlist",
      })
    } catch (error) {
      console.error("Add to wishlist error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Remove product from wishlist
  async removeFromWishlist(req, res) {
    try {
      const { productId } = req.params

      const wishlist = await Wishlist.findOne({ user: req.user.userId })
      if (!wishlist) {
        return res.status(404).json({
          success: false,
          message: "Wishlist not found",
        })
      }

      wishlist.products = wishlist.products.filter((item) => item.product.toString() !== productId)
      await wishlist.save()

      res.json({
        success: true,
        message: "Product removed from wishlist",
      })
    } catch (error) {
      console.error("Remove from wishlist error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Share wishlist
  async shareWishlist(req, res) {
    try {
      const { isPublic } = req.body

      let wishlist = await Wishlist.findOne({ user: req.user.userId })
      if (!wishlist) {
        wishlist = new Wishlist({
          user: req.user.userId,
          products: [],
          isPublic,
        })
      } else {
        wishlist.isPublic = isPublic
      }

      await wishlist.save()

      res.json({
        success: true,
        shareToken: wishlist.shareToken,
        shareUrl: wishlist.isPublic ? `${process.env.CLIENT_URL}/wishlist/shared/${wishlist.shareToken}` : null,
      })
    } catch (error) {
      console.error("Share wishlist error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get shared wishlist
  async getSharedWishlist(req, res) {
    try {
      const { shareToken } = req.params

      const wishlist = await Wishlist.findOne({
        shareToken,
        isPublic: true,
      }).populate([
        {
          path: "products.product",
          select: "name price images averageRating reviewCount",
        },
        {
          path: "user",
          select: "name",
        },
      ])

      if (!wishlist) {
        return res.status(404).json({
          success: false,
          message: "Shared wishlist not found",
        })
      }

      res.json({
        success: true,
        wishlist,
      })
    } catch (error) {
      console.error("Get shared wishlist error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new WishlistController()
