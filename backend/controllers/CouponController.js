const Coupon = require("../models/Coupon")
const { validationResult } = require("express-validator")

class CouponController {
    // Get all coupons for admin
  async getCoupons(req, res) {
    try {
      const search = req.query.search || ""
      const status = req.query.status || ""

      // Build filter
      const filter = {}
      if (search) {
        filter.code = new RegExp(search, "i")
      }
      if (status === "active") {
        filter.isActive = true
        filter.$or = [{ expiresAt: { $exists: false } }, { expiresAt: { $gte: new Date() } }]
      } else if (status === "inactive") {
        filter.isActive = false
      } else if (status === "expired") {
        filter.expiresAt = { $lt: new Date() }
      }

      const coupons = await Coupon.find(filter).sort({ createdAt: -1 })

      res.json({
        success: true,
        coupons,
      })
    } catch (error) {
      console.error("Get admin coupons error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  
  async createCoupon(req, res) {
    try {
      const { code, discountType, discountValue, minimumAmount, maximumDiscount, usageLimit, expiresAt, isActive } =
        req.body

      // Check if coupon code already exists
      const existingCoupon = await Coupon.findOne({ code: code.toUpperCase() })
      if (existingCoupon) {
        return res.status(400).json({
          success: false,
          message: "Coupon code already exists",
        })
      }

      const couponData = {
        code: code.toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        isActive: isActive !== false,
      }

      if (minimumAmount) couponData.minimumAmount = Number(minimumAmount)
      if (maximumDiscount) couponData.maximumDiscount = Number(maximumDiscount)
      if (usageLimit) couponData.usageLimit = Number(usageLimit)
      if (expiresAt) couponData.expiresAt = new Date(expiresAt)

      const coupon = new Coupon(couponData)
      await coupon.save()

      res.status(201).json({
        success: true,
        message: "Coupon created successfully",
        coupon,
      })
    } catch (error) {
      console.error("Create coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Update coupon
  async updateCoupon(req, res) {
    try {
      const { id } = req.params
      const { code, discountType, discountValue, minimumAmount, maximumDiscount, usageLimit, expiresAt, isActive } =
        req.body

      // Check if another coupon with same code exists
      const existingCoupon = await Coupon.findOne({
        code: code.toUpperCase(),
        _id: { $ne: id },
      })
      if (existingCoupon) {
        return res.status(400).json({
          success: false,
          message: "Coupon code already exists",
        })
      }

      const updateData = {
        code: code.toUpperCase(),
        discountType,
        discountValue: Number(discountValue),
        isActive,
      }

      if (minimumAmount) updateData.minimumAmount = Number(minimumAmount)
      if (maximumDiscount) updateData.maximumDiscount = Number(maximumDiscount)
      if (usageLimit) updateData.usageLimit = Number(usageLimit)
      if (expiresAt) updateData.expiresAt = new Date(expiresAt)

      const coupon = await Coupon.findByIdAndUpdate(id, updateData, { new: true })

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Coupon not found",
        })
      }

      res.json({
        success: true,
        message: "Coupon updated successfully",
        coupon,
      })
    } catch (error) {
      console.error("Update coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Delete coupon
  async deleteCoupon(req, res) {
    try {
      const { id } = req.params

      const coupon = await Coupon.findByIdAndDelete(id)
      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Coupon not found",
        })
      }

      res.json({
        success: true,
        message: "Coupon deleted successfully",
      })
    } catch (error) {
      console.error("Delete coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Validate coupon
  async validateCoupon(req, res) {
    try {
      const { code } = req.body

      const coupon = await Coupon.findOne({
        code: code.toUpperCase(),
        isActive: true,
        validFrom: { $lte: new Date() },
        validUntil: { $gte: new Date() },
      })

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Invalid or expired coupon code",
        })
      }

      // Check usage limit
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({
          success: false,
          message: "Coupon usage limit exceeded",
        })
      }

      res.json({
        success: true,
        message: "Coupon is valid",
        coupon: {
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          maxDiscount: coupon.maxDiscount,
          minOrderValue: coupon.minOrderValue,
        },
      })
    } catch (error) {
      console.error("Validate coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Apply coupon
  async applyCoupon(req, res) {
    try {
      const { code, orderTotal } = req.body

      const coupon = await Coupon.findOne({
        code: code.toUpperCase(),
        isActive: true,
        validFrom: { $lte: new Date() },
        validUntil: { $gte: new Date() },
      })

      if (!coupon) {
        return res.status(404).json({
          success: false,
          message: "Invalid or expired coupon code",
        })
      }

      // Check usage limit
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return res.status(400).json({
          success: false,
          message: "Coupon usage limit exceeded",
        })
      }

      // Check minimum order value
      if (orderTotal < coupon.minOrderValue) {
        return res.status(400).json({
          success: false,
          message: `Minimum order value of $${coupon.minOrderValue} required`,
        })
      }

      // Calculate discount
      let discountAmount = 0
      if (coupon.discountType === "percentage") {
        discountAmount = (orderTotal * coupon.discountValue) / 100
        if (coupon.maxDiscount) {
          discountAmount = Math.min(discountAmount, coupon.maxDiscount)
        }
      } else {
        discountAmount = coupon.discountValue
      }

      // Ensure discount doesn't exceed order total
      discountAmount = Math.min(discountAmount, orderTotal)

      res.json({
        success: true,
        message: "Coupon applied successfully",
        discount: {
          code: coupon.code,
          amount: discountAmount,
          type: coupon.discountType,
          value: coupon.discountValue,
        },
        newTotal: orderTotal - discountAmount,
      })
    } catch (error) {
      console.error("Apply coupon error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get active coupons for public display
  async getActiveCoupons(req, res) {
    try {
      const coupons = await Coupon.find({
        isActive: true,
        validFrom: { $lte: new Date() },
        validUntil: { $gte: new Date() },
      })
        .select("code description discountType discountValue minOrderValue validUntil")
        .sort({ createdAt: -1 })
        .limit(10)

      res.json({
        success: true,
        coupons,
      })
    } catch (error) {
      console.error("Get active coupons error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new CouponController()
