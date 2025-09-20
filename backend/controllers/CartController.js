const Cart = require("../models/Cart")
const Product = require("../models/Product")
const { validationResult } = require("express-validator")

class CartController {
  // Get user's cart
  async getCart(req, res) {
    try {
      let cart = await Cart.findOne({ user: req.user.userId }).populate({
        path: "items.product",
        select: "name price images stock isActive",
      })

      if (!cart) {
        cart = new Cart({
          user: req.user.userId,
          items: [],
        })
        await cart.save()
      }

      // Filter out inactive products and update cart
      const activeItems = cart.items.filter((item) => item.product && item.product.isActive)

      if (activeItems.length !== cart.items.length) {
        cart.items = activeItems
        await cart.save()
      }

      res.json({
        success: true,
        cart,
      })
    } catch (error) {
      console.error("Get cart error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Add item to cart
  async addToCart(req, res) {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        })
      }

      const { productId, quantity = 1 } = req.body

      // Check if product exists and is active
      const product = await Product.findById(productId)
      if (!product || !product.isActive) {
        return res.status(404).json({
          success: false,
          message: "Product not found or inactive",
        })
      }

      // Check stock availability
      if (product.stock < quantity) {
        return res.status(400).json({
          success: false,
          message: "Insufficient stock available",
        })
      }

      // Get or create cart
      let cart = await Cart.findOne({ user: req.user.userId })
      if (!cart) {
        cart = new Cart({
          user: req.user.userId,
          items: [],
        })
      }

      // Check if item already exists in cart
      const existingItemIndex = cart.items.findIndex((item) => item.product.toString() === productId)

      if (existingItemIndex > -1) {
        // Update quantity
        const newQuantity = cart.items[existingItemIndex].quantity + quantity

        if (newQuantity > product.stock) {
          return res.status(400).json({
            success: false,
            message: "Cannot add more items than available stock",
          })
        }

        cart.items[existingItemIndex].quantity = newQuantity
        cart.items[existingItemIndex].price = product.price
      } else {
        // Add new item
        cart.items.push({
          product: productId,
          quantity,
          price: product.price,
        })
      }

      await cart.save()
      await cart.populate({
        path: "items.product",
        select: "name price images stock isActive",
      })

      res.json({
        success: true,
        message: "Item added to cart",
        cart,
      })
    } catch (error) {
      console.error("Add to cart error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Update cart item quantity
  async updateCartItem(req, res) {
    try {
      const { itemId } = req.params
      const { quantity } = req.body

      if (quantity < 1) {
        return res.status(400).json({
          success: false,
          message: "Quantity must be at least 1",
        })
      }

      const cart = await Cart.findOne({ user: req.user.userId })
      if (!cart) {
        return res.status(404).json({
          success: false,
          message: "Cart not found",
        })
      }

      const itemIndex = cart.items.findIndex((item) => item._id.toString() === itemId)

      if (itemIndex === -1) {
        return res.status(404).json({
          success: false,
          message: "Item not found in cart",
        })
      }

      // Check product stock
      const product = await Product.findById(cart.items[itemIndex].product)
      if (!product || !product.isActive) {
        return res.status(404).json({
          success: false,
          message: "Product not found or inactive",
        })
      }

      if (quantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: "Insufficient stock available",
        })
      }

      // Update quantity and price
      cart.items[itemIndex].quantity = quantity
      cart.items[itemIndex].price = product.price

      await cart.save()
      await cart.populate({
        path: "items.product",
        select: "name price images stock isActive",
      })

      res.json({
        success: true,
        message: "Cart updated",
        cart,
      })
    } catch (error) {
      console.error("Update cart error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Remove item from cart
  async removeFromCart(req, res) {
    try {
      const { itemId } = req.params

      const cart = await Cart.findOne({ user: req.user.userId })
      if (!cart) {
        return res.status(404).json({
          success: false,
          message: "Cart not found",
        })
      }

      cart.items = cart.items.filter((item) => item._id.toString() !== itemId)

      await cart.save()
      await cart.populate({
        path: "items.product",
        select: "name price images stock isActive",
      })

      res.json({
        success: true,
        message: "Item removed from cart",
        cart,
      })
    } catch (error) {
      console.error("Remove from cart error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Clear cart
  async clearCart(req, res) {
    try {
      const cart = await Cart.findOne({ user: req.user.userId })
      if (!cart) {
        return res.status(404).json({
          success: false,
          message: "Cart not found",
        })
      }

      cart.items = []
      await cart.save()

      res.json({
        success: true,
        message: "Cart cleared",
        cart,
      })
    } catch (error) {
      console.error("Clear cart error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Apply coupon to cart
  async applyCoupon(req, res) {
    try {
      const { couponCode } = req.body

      const cart = await Cart.findOne({ user: req.user.userId }).populate("items.product")

      if (!cart || cart.items.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Cart is empty",
        })
      }

      // Validate coupon (this would integrate with CouponController)
      const Coupon = require("../models/Coupon")
      const coupon = await Coupon.findOne({
        code: couponCode.toUpperCase(),
        isActive: true,
        validFrom: { $lte: new Date() },
        validUntil: { $gte: new Date() },
      })

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Invalid or expired coupon",
        })
      }

      // Check minimum order value
      if (cart.totalAmount < coupon.minOrderValue) {
        return res.status(400).json({
          success: false,
          message: `Minimum order value of $${coupon.minOrderValue} required`,
        })
      }

      // Calculate discount
      let discountAmount = 0
      if (coupon.discountType === "percentage") {
        discountAmount = (cart.totalAmount * coupon.discountValue) / 100
        if (coupon.maxDiscount) {
          discountAmount = Math.min(discountAmount, coupon.maxDiscount)
        }
      } else {
        discountAmount = coupon.discountValue
      }

      cart.coupon = {
        code: coupon.code,
        discountAmount,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      }

      await cart.save()

      res.json({
        success: true,
        message: "Coupon applied successfully",
        cart,
        discount: {
          amount: discountAmount,
          newTotal: cart.totalAmount - discountAmount,
        },
      })
    } catch (error) {
      console.error("Apply coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Remove coupon from cart
  async removeCoupon(req, res) {
    try {
      const cart = await Cart.findOne({ user: req.user.userId })
      if (!cart) {
        return res.status(404).json({
          success: false,
          message: "Cart not found",
        })
      }

      cart.coupon = undefined
      await cart.save()

      res.json({
        success: true,
        message: "Coupon removed",
        cart,
      })
    } catch (error) {
      console.error("Remove coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new CartController()
