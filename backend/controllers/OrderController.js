const Order = require("../models/Order")
const Cart = require("../models/Cart")
const Product = require("../models/Product")
const Coupon = require("../models/Coupon")
const { validationResult } = require("express-validator")

class OrderController {
  // Create new order
  async createOrder(req, res) {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        })
      }

      const { shippingAddress, paymentMethod, couponCode } = req.body

      // Get user's cart
      const cart = await Cart.findOne({ user: req.user.userId }).populate("items.product")
      if (!cart || cart.items.length === 0) {
        return res.status(400).json({
          success: false,
          message: "Cart is empty",
        })
      }

      // Verify stock availability
      for (const item of cart.items) {
        if (item.product.stock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for ${item.product.name}`,
          })
        }
      }

      // Calculate prices
      const itemsPrice = cart.totalAmount
      let discountAmount = 0

      // Apply coupon if provided
      if (couponCode) {
        const coupon = await Coupon.findOne({
          code: couponCode.toUpperCase(),
          isActive: true,
          validFrom: { $lte: new Date() },
          validUntil: { $gte: new Date() },
        })

        if (coupon && itemsPrice >= coupon.minOrderValue) {
          if (coupon.discountType === "percentage") {
            discountAmount = (itemsPrice * coupon.discountValue) / 100
            if (coupon.maxDiscount) {
              discountAmount = Math.min(discountAmount, coupon.maxDiscount)
            }
          } else {
            discountAmount = coupon.discountValue
          }

          // Update coupon usage
          coupon.usedCount += 1
          await coupon.save()
        }
      }

      const taxPrice = (itemsPrice - discountAmount) * 0.1 // 10% tax
      const shippingPrice = itemsPrice > 100 ? 0 : 10 // Free shipping over $100
      const totalPrice = itemsPrice - discountAmount + taxPrice + shippingPrice

      // Create order items
      const orderItems = cart.items.map((item) => ({
        product: item.product._id,
        name: item.product.name,
        image: item.product.images[0]?.url || "",
        quantity: item.quantity,
        price: item.price,
      }))

      // Create order
      const order = new Order({
        user: req.user.userId,
        items: orderItems,
        shippingAddress,
        paymentMethod,
        itemsPrice,
        taxPrice,
        shippingPrice,
        totalPrice,
        couponCode,
        discountAmount,
      })

      await order.save()

      // Update product stock
      for (const item of cart.items) {
        await Product.findByIdAndUpdate(item.product._id, {
          $inc: { stock: -item.quantity },
        })
      }

      // Clear cart
      cart.items = []
      await cart.save()

      res.status(201).json({
        success: true,
        message: "Order created successfully",
        order,
      })
    } catch (error) {
      console.error("Create order error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }


 // Get all orders for admin
  async getOrders(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit
      const status = req.query.status || ""
      const search = req.query.search || ""
      const dateRange = req.query.dateRange || ""

      // Build filter
      const filter = {}
      if (status) {
        filter.status = status
      }
      if (search) {
        filter.orderNumber = new RegExp(search, "i")
      }
      if (dateRange) {
        const now = new Date()
        const startDate = new Date()

        switch (dateRange) {
          case "today":
            startDate.setHours(0, 0, 0, 0)
            break
          case "week":
            startDate.setDate(now.getDate() - 7)
            break
          case "month":
            startDate.setMonth(now.getMonth() - 1)
            break
          case "quarter":
            startDate.setMonth(now.getMonth() - 3)
            break
        }

        if (dateRange !== "") {
          filter.createdAt = { $gte: startDate }
        }
      }

      const orders = await Order.find(filter)
        .populate("user", "name email")
        .populate("items.product", "name images")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await Order.countDocuments(filter)

      res.json({
        success: true,
        orders,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalOrders: total,
        },
      })
    } catch (error) {
      console.error("Get admin orders error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }


  // Get user orders
  async getUserOrders(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit

      const orders = await Order.find({ user: req.user.userId })
        .populate("items.product", "name images")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await Order.countDocuments({ user: req.user.userId })

      res.json({
        success: true,
        orders,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalOrders: total,
        },
      })
    } catch (error) {
      console.error("Get user orders error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get single order
async getOrderById(req, res) {
  try {
    const { id } = req.params

    // Initialize order **first**
    const order = await Order.findById(id)
      .populate("items.product", "name images")
      .populate("user", "name email")

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      })
    }


    // Check if user owns the order
    if (order.user._id.toString() !== req.user.userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      })
    }

    res.json({
      success: true,
      order,
    })
  } catch (error) {
    console.error("Get order error:", error)
    res.status(500).json({
      success: false,
      message: "Server error",
    })
  }
}


  // Update order status (Admin only)
  async updateOrderStatus(req, res) {
    try {
      const { id } = req.params
      const { status } = req.body

      const order = await Order.findByIdAndUpdate(id, { status }, { new: true })

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        })
      }

      res.json({
        success: true,
        message: "Order status updated successfully",
        order,
      })
    } catch (error) {
      console.error("Update order status error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Cancel order
  async cancelOrder(req, res) {
    try {
      const { id } = req.params

      const order = await Order.findById(id)
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        })
      }

      // Check if user owns the order
      if (order.user.toString() !== req.user.userId.toString() ) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        })
      }

      // Check if order can be cancelled
      if (order.status === "delivered" || order.status === "cancelled") {
        return res.status(400).json({
          success: false,
          message: "Order cannot be cancelled",
        })
      }

      // Restore product stock
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: item.quantity },
        })
      }

      order.status = "cancelled"
      await order.save()

      res.json({
        success: true,
        message: "Order cancelled successfully",
        order,
      })
    } catch (error) {
      console.error("Cancel order error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
 // Update order status
  async updateOrderStatus(req, res) {
    try {
      const { id } = req.params
      const { status, trackingNumber } = req.body

      const updateData = { status }
      if (trackingNumber) {
        updateData.trackingNumber = trackingNumber
      }
      if (status === "delivered") {
        updateData.isDelivered = true
        updateData.deliveredAt = new Date()
      }

      const order = await Order.findByIdAndUpdate(id, updateData, { new: true })
        .populate("user", "name email")
        .populate("items.product", "name images")

      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        })
      }

      res.json({
        success: true,
        message: "Order status updated successfully",
        order,
      })
    } catch (error) {
      console.error("Update order status error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
  // Update payment status
  async updatePaymentStatus(req, res) {
    try {
      const { id } = req.params
      const { paymentResult } = req.body

      const order = await Order.findById(id)
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        })
      }

      order.isPaid = true
      order.paidAt = Date.now()
      order.paymentResult = paymentResult
      await order.save()
      res.json({
        success: true,
        message: "Payment status updated successfully",
        order,
      })
    } catch (error) {
      console.error("Update payment status error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new OrderController()
