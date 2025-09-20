const Product = require("../models/Product")
const UserActivity = require("../models/UserActivity")
const Order = require("../models/Order")

class RecommendationController {
  // Get personalized recommendations
  async getRecommendations(req, res) {
    try {
      const userId = req.user.userId
      const limit = Number.parseInt(req.query.limit) || 10

      // Get user's activity
      const userActivities = await UserActivity.find({ user: userId })
        .populate("product")
        .populate("category")
        .sort({ createdAt: -1 })
        .limit(100)

      // Get user's purchase history
      const userOrders = await Order.find({ user: userId, status: "delivered" }).populate("items.product").limit(20)

      const recommendations = []

      // 1. Based on viewed products (collaborative filtering)
      const viewedProducts = userActivities
        .filter((activity) => activity.type === "view" && activity.product)
        .map((activity) => activity.product._id)

      if (viewedProducts.length > 0) {
        const similarProducts = await this.findSimilarProducts(viewedProducts, limit / 2)
        recommendations.push(...similarProducts)
      }

      // 2. Based on categories
      const viewedCategories = userActivities
        .filter((activity) => activity.category)
        .map((activity) => activity.category._id)

      if (viewedCategories.length > 0) {
        const categoryProducts = await Product.find({
          category: { $in: viewedCategories },
          _id: { $nin: viewedProducts },
          isActive: true,
        })
          .populate("category")
          .sort({ averageRating: -1, reviewCount: -1 })
          .limit(limit / 2)

        recommendations.push(...categoryProducts)
      }

      // 3. Trending products (fallback)
      if (recommendations.length < limit) {
        const trendingProducts = await Product.find({
          _id: { $nin: recommendations.map((p) => p._id) },
          isActive: true,
        })
          .sort({ reviewCount: -1, averageRating: -1 })
          .limit(limit - recommendations.length)

        recommendations.push(...trendingProducts)
      }

      // Remove duplicates and limit
      const uniqueRecommendations = recommendations
        .filter((product, index, self) => index === self.findIndex((p) => p._id.toString() === product._id.toString()))
        .slice(0, limit)

      res.json({
        success: true,
        recommendations: uniqueRecommendations,
      })
    } catch (error) {
      console.error("Get recommendations error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Find similar products based on user behavior
  async findSimilarProducts(productIds, limit) {
    try {
      // Find users who viewed the same products
      const similarUsers = await UserActivity.aggregate([
        {
          $match: {
            type: "view",
            product: { $in: productIds },
          },
        },
        {
          $group: {
            _id: "$user",
            viewedProducts: { $addToSet: "$product" },
          },
        },
        {
          $match: {
            viewedProducts: { $size: { $gte: 2 } },
          },
        },
      ])

      if (similarUsers.length === 0) return []

      const similarUserIds = similarUsers.map((user) => user._id)

      // Find products viewed by similar users
      const similarProducts = await UserActivity.aggregate([
        {
          $match: {
            user: { $in: similarUserIds },
            type: "view",
            product: { $nin: productIds },
          },
        },
        {
          $group: {
            _id: "$product",
            viewCount: { $sum: 1 },
          },
        },
        {
          $sort: { viewCount: -1 },
        },
        {
          $limit: limit,
        },
        {
          $lookup: {
            from: "products",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        {
          $unwind: "$product",
        },
        {
          $match: {
            "product.isActive": true,
          },
        },
        {
          $replaceRoot: { newRoot: "$product" },
        },
      ])

      return similarProducts
    } catch (error) {
      console.error("Find similar products error:", error)
      return []
    }
  }

  // Get recently viewed products
  async getRecentlyViewed(req, res) {
    try {
      const userId = req.user.userId
      const limit = Number.parseInt(req.query.limit) || 10

      const recentlyViewed = await UserActivity.find({
        user: userId,
        type: "view",
        product: { $exists: true },
      })
        .populate({
          path: "product",
          match: { isActive: true },
          select: "name price images averageRating reviewCount",
        })
        .sort({ createdAt: -1 })
        .limit(limit)

      const products = recentlyViewed.filter((activity) => activity.product).map((activity) => activity.product)

      res.json({
        success: true,
        products,
      })
    } catch (error) {
      console.error("Get recently viewed error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Track user activity
  async trackActivity(req, res) {
    try {
      const { type, productId, searchQuery, categoryId, metadata } = req.body

      const activity = new UserActivity({
        user: req.user.userId,
        type,
        product: productId,
        searchQuery,
        category: categoryId,
        metadata: {
          ...metadata,
          userAgent: req.get("User-Agent"),
          ipAddress: req.ip,
        },
      })

      await activity.save()

      res.json({
        success: true,
        message: "Activity tracked",
      })
    } catch (error) {
      console.error("Track activity error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new RecommendationController()
