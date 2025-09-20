const Product = require("../models/Product")
const StockMovement = require("../models/StockMovement")
const StockAlert = require("../models/StockAlert")
const Order = require("../models/Order")

class StockController {


// Helper method to check and create stock alerts
async checkStockAlerts(product) {
  try {
    const lowStockThreshold = product.minStock || 10;
    const outOfStockThreshold = 0;

    // Remove existing active alerts for this product
    await StockAlert.updateMany({ product: product._id, isActive: true }, { isActive: false });

    // Create new alert if needed
    if (product.stock === outOfStockThreshold) {
      await StockAlert.create({
        product: product._id,
        type: "out_of_stock",
        message: `${product.name} is out of stock!`,
        currentStock: product.stock,
        threshold: outOfStockThreshold,
      });
    } else if (product.stock <= lowStockThreshold) {
      await StockAlert.create({
        product: product._id,
        type: "low_stock",
        message: `Stock for ${product.name} is low (${product.stock} units)`,
        currentStock: product.stock,
        threshold: lowStockThreshold,
      });
    }
  } catch (error) {
    console.error("checkStockAlerts error:", error);
  }
} 

  // Get stock overview
  async getStockOverview(req, res) {
    try {
      // Total products and stock value
      const totalProducts = await Product.countDocuments({ isActive: true })

      const stockStats = await Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            totalStock: { $sum: "$stock" },
            totalValue: { $sum: { $multiply: ["$stock", "$price"] } },
            lowStockCount: {
              $sum: {
                $cond: [{ $lte: ["$stock", 10] }, 1, 0],
              },
            },
            outOfStockCount: {
              $sum: {
                $cond: [{ $eq: ["$stock", 0] }, 1, 0],
              },
            },
          },
        },
      ])

      // Recent stock movements
      const recentMovements = await StockMovement.find()
        .populate("product", "name images")
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .limit(10)

      // Active alerts
      const activeAlerts = await StockAlert.find({ isActive: true, isRead: false })
        .populate("product", "name images")
        .sort({ createdAt: -1 })

      // Top moving products (last 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const topMovingProducts = await StockMovement.aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
            type: { $in: ["in", "out"] },
          },
        },
        {
          $group: {
            _id: "$product",
            totalMovements: { $sum: { $abs: "$quantity" } },
            inMovements: {
              $sum: {
                $cond: [{ $eq: ["$type", "in"] }, "$quantity", 0],
              },
            },
            outMovements: {
              $sum: {
                $cond: [{ $eq: ["$type", "out"] }, { $abs: "$quantity" }, 0],
              },
            },
          },
        },
        { $sort: { totalMovements: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
      ])

      // Stock movements by type (last 30 days)
      const movementsByType = await StockMovement.aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
          },
        },
        {
          $group: {
            _id: "$type",
            count: { $sum: 1 },
            totalQuantity: { $sum: { $abs: "$quantity" } },
          },
        },
      ])

      const stats = stockStats[0] || {
        totalStock: 0,
        totalValue: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
      }

      res.json({
        success: true,
        overview: {
          totalProducts,
          totalStock: stats.totalStock,
          totalValue: stats.totalValue,
          lowStockCount: stats.lowStockCount,
          outOfStockCount: stats.outOfStockCount,
          activeAlertsCount: activeAlerts.length,
          recentMovements,
          activeAlerts,
          topMovingProducts,
          movementsByType,
        },
      })
    } catch (error) {
      console.error("Get stock overview error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get stock movements with filters
  async getStockMovements(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 20
      const skip = (page - 1) * limit

      const { type, product, dateFrom, dateTo, search } = req.query

      // Build filter
      const filter = {}
      if (type) filter.type = type
      if (product) filter.product = product
      if (dateFrom || dateTo) {
        filter.createdAt = {}
        if (dateFrom) filter.createdAt.$gte = new Date(dateFrom)
        if (dateTo) filter.createdAt.$lte = new Date(dateTo)
      }

      let query = StockMovement.find(filter)
        .populate("product", "name images sku")
        .populate("user", "name")
        .sort({ createdAt: -1 })

      // Add search if provided
      if (search) {
        const products = await Product.find({
          $or: [{ name: new RegExp(search, "i") }, { sku: new RegExp(search, "i") }],
        }).select("_id")

        filter.product = { $in: products.map((p) => p._id) }
        query = StockMovement.find(filter)
          .populate("product", "name images sku")
          .populate("user", "name")
          .sort({ createdAt: -1 })
      }

      const movements = await query.skip(skip).limit(limit)
      const total = await StockMovement.countDocuments(filter)

      res.json({
        success: true,
        movements,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalMovements: total,
        },
      })
    } catch (error) {
      console.error("Get stock movements error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Create stock adjustment
  createStockAdjustment = async (req, res) => {
  try {
    const { productId, quantity, reason, notes, type = "adjustment" } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    const previousStock = product.stock;
    const newStock = Math.max(0, previousStock + quantity);

    const movement = new StockMovement({
      product: productId,
      type,
      quantity,
      previousStock,
      newStock,
      reason,
      notes,
      user: req.user.userId,
    });

    await movement.save();

    product.stock = newStock;
    await product.save();

    // هوني this بش تعرف checkStockAlerts صحيح
    await this.checkStockAlerts(product);

    await movement.populate("product", "name images sku");
    await movement.populate("user", "name");

    res.json({
      success: true,
      message: "Stock adjustment created successfully",
      movement,
    });
  } catch (error) {
    console.error("Create stock adjustment error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


  // Bulk stock adjustment
  async bulkStockAdjustment(req, res) {
    try {
      const { adjustments, reason } = req.body // adjustments: [{ productId, quantity }]

      const movements = []
      const updatedProducts = []

      for (const adjustment of adjustments) {
        const product = await Product.findById(adjustment.productId)
        if (!product) continue

        const previousStock = product.stock
        const newStock = Math.max(0, previousStock + adjustment.quantity)

        // Create movement record
        const movement = new StockMovement({
          product: adjustment.productId,
          type: "adjustment",
          quantity: adjustment.quantity,
          previousStock,
          newStock,
          reason,
          user: req.user.userId,
        })

        await movement.save()
        movements.push(movement)

        // Update product stock
        product.stock = newStock
        await product.save()
        updatedProducts.push(product)

        // Check alerts
        await this.checkStockAlerts(product)
      }

      res.json({
        success: true,
        message: `${movements.length} stock adjustments created successfully`,
        movements: movements.length,
        updatedProducts: updatedProducts.length,
      })
    } catch (error) {
      console.error("Bulk stock adjustment error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get low stock products
  async getLowStockProducts(req, res) {
    try {
      const threshold = Number.parseInt(req.query.threshold) || 10
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 20
      const skip = (page - 1) * limit

      const products = await Product.find({
        isActive: true,
        stock: { $lte: threshold },
      })
        .populate("category", "name")
        .sort({ stock: 1 })
        .skip(skip)
        .limit(limit)

      const total = await Product.countDocuments({
        isActive: true,
        stock: { $lte: threshold },
      })

      res.json({
        success: true,
        products,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalProducts: total,
        },
      })
    } catch (error) {
      console.error("Get low stock products error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get stock alerts
  async getStockAlerts(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 20
      const skip = (page - 1) * limit
      const { type, isRead } = req.query

      const filter = { isActive: true }
      if (type) filter.type = type
      if (isRead !== undefined) filter.isRead = isRead === "true"

      const alerts = await StockAlert.find(filter)
        .populate("product", "name images sku stock")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await StockAlert.countDocuments(filter)

      res.json({
        success: true,
        alerts,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalAlerts: total,
        },
      })
    } catch (error) {
      console.error("Get stock alerts error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Mark alert as read
  async markAlertAsRead(req, res) {
    try {
      const { id } = req.params

      const alert = await StockAlert.findByIdAndUpdate(id, { isRead: true }, { new: true }).populate(
        "product",
        "name images sku stock",
      )

      if (!alert) {
        return res.status(404).json({
          success: false,
          message: "Alert not found",
        })
      }

      res.json({
        success: true,
        message: "Alert marked as read",
        alert,
      })
    } catch (error) {
      console.error("Mark alert as read error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Resolve alert
  async resolveAlert(req, res) {
    try {
      const { id } = req.params

      const alert = await StockAlert.findByIdAndUpdate(
        id,
        {
          isActive: false,
          isRead: true,
          resolvedAt: new Date(),
          resolvedBy: req.user.userId,
        },
        { new: true },
      ).populate("product", "name images sku stock")

      if (!alert) {
        return res.status(404).json({
          success: false,
          message: "Alert not found",
        })
      }

      res.json({
        success: true,
        message: "Alert resolved successfully",
        alert,
      })
    } catch (error) {
      console.error("Resolve alert error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get stock reports
  async getStockReports(req, res) {
    try {
      const { period = "30d", type = "overview" } = req.query

      // Calculate date range
      const endDate = new Date()
      const startDate = new Date()

      switch (period) {
        case "7d":
          startDate.setDate(endDate.getDate() - 7)
          break
        case "30d":
          startDate.setDate(endDate.getDate() - 30)
          break
        case "90d":
          startDate.setDate(endDate.getDate() - 90)
          break
        case "1y":
          startDate.setFullYear(endDate.getFullYear() - 1)
          break
      }

      // Stock movements over time
      const movementsOverTime = await StockMovement.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate, $lte: endDate },
          },
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
              type: "$type",
            },
            count: { $sum: 1 },
            totalQuantity: { $sum: { $abs: "$quantity" } },
          },
        },
        { $sort: { "_id.date": 1 } },
      ])

      // Stock value over time
      const stockValueOverTime = await Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            totalValue: { $sum: { $multiply: ["$stock", "$price"] } },
            totalStock: { $sum: "$stock" },
          },
        },
      ])

      // Category stock distribution
      const categoryDistribution = await Product.aggregate([
        { $match: { isActive: true } },
        {
          $lookup: {
            from: "categories",
            localField: "category",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: "$category" },
        {
          $group: {
            _id: "$category._id",
            categoryName: { $first: "$category.name" },
            totalStock: { $sum: "$stock" },
            totalValue: { $sum: { $multiply: ["$stock", "$price"] } },
            productCount: { $sum: 1 },
          },
        },
        { $sort: { totalValue: -1 } },
      ])

      // Stock turnover (products sold vs stock)
      const stockTurnover = await Order.aggregate([
        {
          $match: {
            isPaid: true,
            createdAt: { $gte: startDate, $lte: endDate },
          },
        },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            totalSold: { $sum: "$items.quantity" },
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $project: {
            name: "$product.name",
            currentStock: "$product.stock",
            totalSold: 1,
            turnoverRate: {
              $cond: [{ $gt: ["$product.stock", 0] }, { $divide: ["$totalSold", "$product.stock"] }, 0],
            },
          },
        },
        { $sort: { turnoverRate: -1 } },
        { $limit: 20 },
      ])

      res.json({
        success: true,
        reports: {
          period,
          dateRange: { startDate, endDate },
          movementsOverTime,
          stockValue: stockValueOverTime[0] || { totalValue: 0, totalStock: 0 },
          categoryDistribution,
          stockTurnover,
        },
      })
    } catch (error) {
      console.error("Get stock reports error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  

  // Record stock movement (used by other controllers)
  async recordStockMovement(productId, type, quantity, reason, userId, reference = null) {
    try {
      const product = await Product.findById(productId)
      if (!product) return null

      const previousStock = product.stock
      const newStock =
        type === "out" ? Math.max(0, previousStock - Math.abs(quantity)) : previousStock + Math.abs(quantity)

      const movement = new StockMovement({
        product: productId,
        type,
        quantity: type === "out" ? -Math.abs(quantity) : Math.abs(quantity),
        previousStock,
        newStock,
        reason,
        user: userId,
        reference,
      })

      await movement.save()

      // Update product stock
      product.stock = newStock
      await product.save()

      // Check alerts
      await this.checkStockAlerts(product)

      return movement
    } catch (error) {
      console.error("Record stock movement error:", error)
      return null
    }
  }



}

module.exports = new StockController()
