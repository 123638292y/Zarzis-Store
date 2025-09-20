const Supplier = require("../models/Supplier")
const SupplierOrder = require("../models/SupplierOrder")
const Product = require("../models/Product")
const { validationResult } = require("express-validator")

class SupplierController {
  // Get all suppliers with filtering and pagination
  async getAllSuppliers(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit

      // Build filter object
      const filter = {}

      if (req.query.status) {
        filter.status = req.query.status
      }

      if (req.query.category) {
        filter.categories = req.query.category
      }

      if (req.query.search) {
        filter.$or = [
          { name: new RegExp(req.query.search, "i") },
          { companyName: new RegExp(req.query.search, "i") },
          { email: new RegExp(req.query.search, "i") },
        ]
      }

      if (req.query.isPreferred) {
        filter.isPreferred = req.query.isPreferred === "true"
      }

      // Build sort object
      const sort = {}
      switch (req.query.sortBy) {
        case "name":
          sort.name = req.query.sortOrder === "desc" ? -1 : 1
          break
        case "rating":
          sort["rating.overall"] = req.query.sortOrder === "desc" ? -1 : 1
          break
        case "performance":
          sort["performance.onTimeDeliveryRate"] = req.query.sortOrder === "desc" ? -1 : 1
          break
        default:
          sort.createdAt = -1
      }

      const suppliers = await Supplier.find(filter)
        .populate( "name")
        .populate("name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean()

      const total = await Supplier.countDocuments(filter)

      res.json({
        success: true,
        suppliers,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalSuppliers: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1,
        },
      })
    } catch (error) {
      console.error("Get suppliers error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get single supplier
  async getSupplier(req, res) {
    try {
      const { id } = req.params

      const supplier = await Supplier.findById(id).populate("categories", "name").populate("createdBy", "name email")

      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: "Supplier not found",
        })
      }

      // Get supplier's products
      const products = await Product.find({ supplier: id }).select("name price stock images")

      // Get recent orders
      const recentOrders = await SupplierOrder.find({ supplier: id })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate( "name")

      res.json({
        success: true,
        supplier,
        products,
        recentOrders,
      })
    } catch (error) {
      console.error("Get supplier error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Create new supplier
  async createSupplier(req, res) {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        })
      }

      const supplierData = {
        ...req.body,
        createdBy: req.user.userId,
      }

      const supplier = new Supplier(supplierData)
      await supplier.save()

      await supplier.populate( "name")
      await supplier.populate( "name email")

      res.status(201).json({
        success: true,
        message: "Supplier created successfully",
        supplier,
      })
    } catch (error) {
      console.error("Create supplier error:", error)
      if (error.code === 11000) {
        return res.status(400).json({
          success: false,
          message: "Email already exists",
        })
      }
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Update supplier
  async updateSupplier(req, res) {
    try {
      const { id } = req.params
      const updates = req.body

      const supplier = await Supplier.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      })
        .populate( "name")
        .populate( "name email")

      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: "Supplier not found",
        })
      }

      res.json({
        success: true,
        message: "Supplier updated successfully",
        supplier,
      })
    } catch (error) {
      console.error("Update supplier error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Delete supplier
  async deleteSupplier(req, res) {
    try {
      const { id } = req.params

      // Check if supplier has active orders
      const activeOrders = await SupplierOrder.countDocuments({
        supplier: id,
        status: { $in: ["sent", "confirmed", "partial"] },
      })

      if (activeOrders > 0) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete supplier with active orders",
        })
      }

      const supplier = await Supplier.findByIdAndDelete(id)
      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: "Supplier not found",
        })
      }

      // Update products to remove supplier reference
      await Product.updateMany({ supplier: id }, { $unset: { supplier: 1 } })

      res.json({
        success: true,
        message: "Supplier deleted successfully",
      })
    } catch (error) {
      console.error("Delete supplier error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get supplier statistics
  async getSupplierStats(req, res) {
    try {
      const stats = await Supplier.aggregate([
        {
          $group: {
            _id: null,
            totalSuppliers: { $sum: 1 },
            activeSuppliers: {
              $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
            },
            pendingSuppliers: {
              $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] },
            },
            preferredSuppliers: {
              $sum: { $cond: ["$isPreferred", 1, 0] },
            },
            averageRating: { $avg: "$rating.overall" },
            averageDeliveryTime: { $avg: "$performance.averageDeliveryTime" },
            averageOnTimeRate: { $avg: "$performance.onTimeDeliveryRate" },
          },
        },
      ])

      const topSuppliers = await Supplier.find({ status: "active" })
        .sort({ "rating.overall": -1, "performance.onTimeDeliveryRate": -1 })
        .limit(5)
        .select("name companyName rating performance")

      const suppliersByCategory = await Supplier.aggregate([
        { $match: { status: "active" } },
        { $unwind: "$categories" },
        {
          $lookup: {
            from: "categories",
            localField: "categories",
            foreignField: "_id",
            as: "categoryInfo",
          },
        },
        { $unwind: "$categoryInfo" },
        {
          $group: {
            _id: "$categoryInfo.name",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ])

      res.json({
        success: true,
        stats: stats[0] || {},
        topSuppliers,
        suppliersByCategory,
      })
    } catch (error) {
      console.error("Get supplier stats error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Rate supplier
  async rateSupplier(req, res) {
    try {
      const { id } = req.params
      const { quality, delivery, communication, pricing, comment } = req.body

      const supplier = await Supplier.findById(id)
      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: "Supplier not found",
        })
      }

      // Calculate overall rating
      const overall = (quality + delivery + communication + pricing) / 4

      supplier.rating = {
        overall,
        quality,
        delivery,
        communication,
        pricing,
      }

      await supplier.save()

      res.json({
        success: true,
        message: "Supplier rated successfully",
        rating: supplier.rating,
      })
    } catch (error) {
      console.error("Rate supplier error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new SupplierController()
