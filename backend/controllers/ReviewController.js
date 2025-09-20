const Review = require("../models/Review");
const Product = require("../models/Product");
const Order = require("../models/Order");
const { validationResult } = require("express-validator");

class ReviewController {

  //admin Review   


  
  // Get all reviews for admin
  async getReviews(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit
      const search = req.query.search || ""
      const rating = req.query.rating || ""
      const status = req.query.status || ""

      // Build filter
      const filter = {}
      if (search) {
        filter.comment = new RegExp(search, "i")
      }
      if (rating) {
        filter.rating = Number(rating)
      }
      if (status === "approved") {
        filter.isApproved = true
      } else if (status === "pending") {
        filter.isApproved = false
      }

      const reviews = await Review.find(filter)
        .populate("user", "name email")
        .populate("product", "name images price")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)

      const total = await Review.countDocuments(filter)

      res.json({
        success: true,
        reviews,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalReviews: total,
        },
      })
    } catch (error) {
      console.error("Get admin reviews error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Update review status
  async updateReviewStatus(req, res) {
    try {
      const { id } = req.params
      const { isApproved } = req.body

      const review = await Review.findByIdAndUpdate(id, { isApproved }, { new: true })
        .populate("user", "name email")
        .populate("product", "name images price")

      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found",
        })
      }

      res.json({
        success: true,
        message: `Review ${isApproved ? "approved" : "marked as pending"} successfully`,
        review,
      })
    } catch (error) {
      console.error("Update review status error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Delete review
  async deleteReview(req, res) {
    try {
      const { id } = req.params

      const review = await Review.findByIdAndDelete(id)
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found",
        })
      }

      res.json({
        success: true,
        message: "Review deleted successfully",
      })
    } catch (error) {
      console.error("Delete review error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
    //admin Review   


  // Update product rating and review count with arow function
  updateProductRating = async (productId) => {
    try {
      const reviews = await Review.find({ product: productId });

      if (reviews.length === 0) {
        await Product.findByIdAndUpdate(productId, {
          averageRating: 0,
          reviewCount: 0,
        });
        return;
      }

      const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
      const averageRating = totalRating / reviews.length;

      await Product.findByIdAndUpdate(productId, {
        averageRating: Math.round(averageRating * 10) / 10,
        reviewCount: reviews.length,
      });
    } catch (error) {
      console.error("Update product rating error:", error);
    }
  };

  // Get product reviews
  async getProductReviews(req, res) {
    try {
      const { productId } = req.params;
      const page = Number.parseInt(req.query.page) || 1;
      const limit = Number.parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;
      const { rating, sortBy } = req.query;
      const userId = req.user?.userId; // Get user ID from request if authenticated

      // Build query
      let query = { product: productId };
      if (rating && rating !== "all") {
        query.rating = Number(rating);
      }

      // Determine sort
      let sortOption = { createdAt: -1 }; // default newest
      if (sortBy === "oldest") sortOption = { createdAt: 1 };
      else if (sortBy === "highest") sortOption = { rating: -1 };
      else if (sortBy === "lowest") sortOption = { rating: 1 };
      else if (sortBy === "helpful") sortOption = { helpfulVotes: -1 }; // Sort by helpful votes

      let reviews = await Review.find(query)
        .populate("user", "name avatar")
        .sort(sortOption)
        .skip(skip)
        .limit(limit);

      const total = await Review.countDocuments(query);

      // Add isLikedByUser and likesCount (helpfulVotes) property to each review
      reviews = reviews.map((review) => ({
        ...review.toObject(), // Convert Mongoose document to plain JS object
        isLikedByUser: userId ? review.helpfulUsers.includes(userId) : false,
        likesCount: review.helpfulVotes, // Add likesCount for consistency with frontend
      }));

      // Rating distribution
      const ratingStats = await Review.aggregate([
        { $match: { product: productId } },
        { $group: { _id: "$rating", count: { $sum: 1 } } },
        { $sort: { _id: -1 } },
      ]);

      res.json({
        success: true,
        reviews,
        ratingStats, // Renamed from 'stats' for clarity
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalReviews: total,
        },
      });
    } catch (error) {
      console.error("Get product reviews error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  // Create review
  async createReview(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        });
      }

      const { productId, rating, comment } = req.body;

      // Check if product exists
      const product = await Product.findById(productId);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        });
      }

      // Check if user has purchased this product
      const order = await Order.findOne({
        user: req.user.userId,
        "items.product": productId,
        status: "delivered",
      });

      if (!order) {
        return res.status(400).json({
          success: false,
          message: "You can only review products you have purchased",
        });
      }

      // Check if user already reviewed this product
      const existingReview = await Review.findOne({
        user: req.user.userId,
        product: productId,
      });

      if (existingReview) {
        return res.status(400).json({
          success: false,
          message: "You have already reviewed this product",
        });
      }

      // Create review
      const review = new Review({
        user: req.user.userId,
        product: productId,
        rating,
        comment,
        isVerified: true, // Since we verified purchase
        helpfulUsers: [], // Initialize empty
        helpfulVotes: 0,  // Initialize to 0
      });

      await review.save();
      await review.populate("user", "name avatar");

      // Update product rating
      await this.updateProductRating(productId);

      res.status(201).json({
        success: true,
        message: "Review created successfully",
        review: {
            ...review.toObject(),
            isLikedByUser: false, // Newly created review, user hasn't liked it yet
            likesCount: 0,
        },
      });
    } catch (error) {
      console.error("Create review error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  // Update review
  async updateReview(req, res) {
    try {
      const { id } = req.params;
      const { rating, comment } = req.body;
      const userId = req.user?.userId; // Get user ID for isLikedByUser

      const review = await Review.findById(id);
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found",
        });
      }

      // Check if user owns the review
      if (review.user.toString() !== req.user.userId.toString()) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      review.rating = rating || review.rating;
      review.comment = comment || review.comment;

      await review.save();
      await review.populate("user", "name avatar");

      // Update product rating
      await this.updateProductRating(review.product);

      res.json({
        success: true,
        message: "Review updated successfully",
        review: {
            ...review.toObject(),
            isLikedByUser: userId ? review.helpfulUsers.includes(userId) : false,
            likesCount: review.helpfulVotes,
        },
      });
    } catch (error) {
      console.error("Update review error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  // Delete review
  async deleteReview(req, res) {
    try {
      const { id } = req.params;

      const review = await Review.findById(id);
      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found",
        });
      }

      // Check if user owns the review or is admin
      if (review.user.toString() !== req.user.userId.toString() && req.userDoc.role !== "admin") {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      const productId = review.product;
      await Review.findByIdAndDelete(id);

      // Update product rating
      await this.updateProductRating(productId);

      res.json({
        success: true,
        message: "Review deleted successfully",
      });
    } catch (error) {
      console.error("Delete review error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  // Get user reviews
  async getUserReviews(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1;
      const limit = Number.parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;
      const userId = req.user?.userId; // Get user ID from request if authenticated

      const { sortBy, rating } = req.query; // Add sortBy and rating for consistency

      // Build query for user reviews
      let query = { user: userId };
      if (rating && rating !== "all") {
        query.rating = Number(rating);
      }

      // Determine sort
      let sortOption = { createdAt: -1 }; // default newest
      if (sortBy === "oldest") sortOption = { createdAt: 1 };
      else if (sortBy === "highest") sortOption = { rating: -1 };
      else if (sortBy === "lowest") sortOption = { rating: 1 };
      else if (sortBy === "helpful") sortOption = { helpfulVotes: -1 };

      let reviews = await Review.find(query)
        .populate("product", "name images")
        .populate("user", "name avatar")
        .sort(sortOption)
        .skip(skip)
        .limit(limit);

      const total = await Review.countDocuments(query);

      // Add isLikedByUser and likesCount (helpfulVotes) property to each review
      reviews = reviews.map((review) => ({
        ...review.toObject(), // Convert Mongoose document to plain JS object
        isLikedByUser: userId ? review.helpfulUsers.includes(userId) : false,
        likesCount: review.helpfulVotes,
      }));

      res.json({
        success: true,
        reviews,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(total / limit),
          totalReviews: total,
        },
      });
    } catch (error) {
      console.error("Get user reviews error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  async markHelpful(req, res) {
    try {
      const { id: reviewId } = req.params;
      const userId = req.user?.userId; // Ensure userId is available from authentication

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "You must be logged in to mark a review as helpful.",
        });
      }

      const review = await Review.findById(reviewId);

      if (!review) {
        return res.status(404).json({
          success: false,
          message: "Review not found",
        });
      }

      const hasUserAlreadyLiked = review.helpfulUsers.includes(userId);

      if (hasUserAlreadyLiked) {
        // User already liked, so 'unlike' it
        review.helpfulUsers = review.helpfulUsers.filter(
          (id) => id.toString() !== userId.toString()
        );
        review.helpfulVotes = Math.max(0, review.helpfulVotes - 1); // Ensure count doesn't go below zero

        await review.save();

        return res.status(200).json({
          success: true,
          message: "Review un-marked as helpful",
          review: {
            ...review.toObject(),
            isLikedByUser: false, // User no longer likes it
            likesCount: review.helpfulVotes,
          },
        });
      } else {
        // User has not liked, so 'like' it
        review.helpfulUsers.push(userId);
        review.helpfulVotes += 1;
        await review.save();

        return res.status(200).json({
          success: true,
          message: "Review marked as helpful",
          review: {
            ...review.toObject(),
            isLikedByUser: true, // User now likes it
            likesCount: review.helpfulVotes,
          },
        });
      }
    } catch (error) {
      console.error("Mark helpful error:", error);
      if (error.name === "CastError") {
        return res.status(400).json({
          success: false,
          message: "Invalid review ID",
        });
      }
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }
}
module.exports = new ReviewController();