const User = require("../models/User")
const Product = require("../models/Product")
const Order = require("../models/Order")
const Review = require("../models/Review")
const cloudinary = require("../config/cloudinary"); // استيراد التكوين

class AdminController {
  // Get dashboard statistics
  async getDashboardStats(req, res) {
    try {
      const now = new Date()
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0)
      // Total counts
      const totalUsers = await User.countDocuments({ role: "client" })
      const totalProducts = await Product.countDocuments()
      const totalOrders = await Order.countDocuments()
      const totalRevenue = await Order.aggregate([
        { $match: { isPaid: true } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ])

      // This month stats
      const thisMonthUsers = await User.countDocuments({
        role: "client",
        createdAt: { $gte: startOfMonth },
      })
      const thisMonthOrders = await Order.countDocuments({
        createdAt: { $gte: startOfMonth },
      })
      const thisMonthRevenue = await Order.aggregate([
        {
          $match: {
            isPaid: true,
            createdAt: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ])

      // Last month stats for comparison
      const lastMonthUsers = await User.countDocuments({
        role: "client",
        createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
      })
      const lastMonthOrders = await Order.countDocuments({
        createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
      })
      const lastMonthRevenue = await Order.aggregate([
        {
          $match: {
            isPaid: true,
            createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ])

      // Recent orders
      const recentOrders = await Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .select("orderNumber totalPrice status createdAt")

      // Top selling products
      const topProducts = await Order.aggregate([
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            totalSold: { $sum: "$items.quantity" },
            revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
          },
        },
        { $sort: { totalSold: -1 } },
        { $limit: 5 },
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
            totalSold: 1,
            revenue: 1,
          },
        },
      ])

      // Sales chart data (last 7 days)
      const salesChartData = await Order.aggregate([
        {
          $match: {
            isPaid: true,
            createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            sales: { $sum: "$totalPrice" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])

      // Order status distribution
      const orderStatusStats = await Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ])

      res.json({
        success: true,
        stats: {
          totals: {
            users: totalUsers,
            products: totalProducts,
            orders: totalOrders,
            revenue: totalRevenue[0]?.total || 0,
          },
          thisMonth: {
            users: thisMonthUsers,
            orders: thisMonthOrders,
            revenue: thisMonthRevenue[0]?.total || 0,
          },
          lastMonth: {
            users: lastMonthUsers,
            orders: lastMonthOrders,
            revenue: lastMonthRevenue[0]?.total || 0,
          },
          growth: {
            users: lastMonthUsers > 0 ? ((thisMonthUsers - lastMonthUsers) / lastMonthUsers) * 100 : 0,
            orders: lastMonthOrders > 0 ? ((thisMonthOrders - lastMonthOrders) / lastMonthOrders) * 100 : 0,
            revenue:
              (lastMonthRevenue[0]?.total || 0) > 0
                ? (((thisMonthRevenue[0]?.total || 0) - (lastMonthRevenue[0]?.total || 0)) /
                    (lastMonthRevenue[0]?.total || 0)) *
                  100
                : 0,
          },
          recentOrders,
          topProducts,
          salesChartData,
          orderStatusStats,
        },
      })
    } catch (error) {
      console.error("Get dashboard stats error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get analytics data
  async getAnalytics(req, res) {
    try {
      const { range = "30d", type = "overview" } = req.query

      // Calculate date range
      const startDate = new Date()
      switch (range) {
        case "7d":
          startDate.setDate(startDate.getDate() - 7)
          break
        case "30d":
          startDate.setDate(startDate.getDate() - 30)
          break
        case "90d":
          startDate.setDate(startDate.getDate() - 90)
          break
        case "1y":
          startDate.setFullYear(startDate.getFullYear() - 1)
          break
        default:
          startDate.setDate(startDate.getDate() - 30)
      }

      // Revenue analytics
      const revenueData = await Order.aggregate([
        {
          $match: {
            isPaid: true,
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            revenue: { $sum: "$totalPrice" },
          },
        },
        { $sort: { _id: 1 } },
      ])

      // Orders analytics
      const ordersData = await Order.aggregate([
        {
          $match: {
            createdAt: { $gte: startDate },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ])

      // Category performance
      const categoryStats = await Order.aggregate([
        { $match: { isPaid: true, createdAt: { $gte: startDate } } },
        { $unwind: "$items" },
        {
          $lookup: {
            from: "products",
            localField: "items.product",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $lookup: {
            from: "categories",
            localField: "product.category",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: "$category" },
        {
          $group: {
            _id: "$category._id",
            name: { $first: "$category.name" },
            revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
            orders: { $sum: 1 },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 8 },
      ])

      // Customer analytics
      const totalCustomers = await User.countDocuments({ role: "client" })
      const newCustomers = await User.countDocuments({
        role: "client",
        createdAt: { $gte: startDate },
      })
      const returningCustomers = totalCustomers - newCustomers

      // Top products
      const topProducts = await Order.aggregate([
        { $match: { isPaid: true, createdAt: { $gte: startDate } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            totalSold: { $sum: "$items.quantity" },
            revenue: { $sum: { $multiply: ["$items.quantity", "$items.price"] } },
          },
        },
        { $sort: { revenue: -1 } },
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
        {
          $project: {
            name: "$product.name",
            totalSold: 1,
            revenue: 1,
          },
        },
      ])

      // Recent activity (mock data for now)
      const recentActivity = [
        {
          description: "New order placed",
          timestamp: new Date(),
        },
        {
          description: "Product updated",
          timestamp: new Date(Date.now() - 1000 * 60 * 30),
        },
        {
          description: "User registered",
          timestamp: new Date(Date.now() - 1000 * 60 * 60),
        },
      ]

      // Calculate metrics
      const totalRevenue = await Order.aggregate([
        { $match: { isPaid: true, createdAt: { $gte: startDate } } },
        { $group: { _id: null, total: { $sum: "$totalPrice" } } },
      ])

      const totalOrders = await Order.countDocuments({ createdAt: { $gte: startDate } })
      const conversionRate = totalCustomers > 0 ? (totalOrders / totalCustomers) * 100 : 0

      res.json({
        success: true,
        analytics: {
          totalRevenue: totalRevenue[0]?.total || 0,
          totalOrders,
          newCustomers,
          conversionRate,
          revenueGrowth: 12.5, // Mock data
          ordersGrowth: 8.3, // Mock data
          customersGrowth: 15.2, // Mock data
          conversionGrowth: 5.1, // Mock data
          revenueChart: {
            labels: revenueData.map((item) => item._id),
            data: revenueData.map((item) => item.revenue),
          },
          ordersChart: {
            labels: ordersData.map((item) => item._id),
            data: ordersData.map((item) => item.orders),
          },
          categoryStats,
          customerStats: {
            new: newCustomers,
            returning: returningCustomers,
          },
          topProducts,
          recentActivity,
        },
      })
    } catch (error) {
      console.error("Get analytics error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Get all users
  async getUsers(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit
      const search = req.query.search || ""
      const role = req.query.role || ""
      const status = req.query.status || ""

      // Build filter
      const filter = {}
      if (search) {
        filter.$or = [{ name: new RegExp(search, "i") }, { email: new RegExp(search, "i") }]
      }
      if (role) {
        filter.role = role
      }
      if (status === "active") {
        filter.isActive = true
      } else if (status === "inactive") {
        filter.isActive = false
      }

      const users = await User.find(filter).select("-password").sort({ createdAt: -1 }).skip(skip).limit(limit)

      const total = await User.countDocuments(filter)

      res.json({
        success: true,
        users,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalUsers: total,
        },
      })
    } catch (error) {
      console.error("Get users error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Update user status
  async updateUserStatus(req, res) {
    try {
      const { id } = req.params
      const { isActive } = req.body

      const user = await User.findByIdAndUpdate(id, { isActive }, { new: true }).select("-password")

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        })
      }

      res.json({
        success: true,
        message: `User ${isActive ? "activated" : "deactivated"} successfully`,
        user,
      })
    } catch (error) {
      console.error("Update user status error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Delete user
  async deleteUser(req, res) {
    try {
      const { id } = req.params

      // Check if user has orders
      const orderCount = await Order.countDocuments({ user: id })
      if (orderCount > 0) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete user with existing orders",
        })
      }

      const user = await User.findByIdAndDelete(id)
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found",
        })
      }

      // Also delete user's reviews
      await Review.deleteMany({ user: id })

      res.json({
        success: true,
        message: "User deleted successfully",
      })
    } catch (error) {
      console.error("Delete user error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

 

 

  
 


}

module.exports = new AdminController()
