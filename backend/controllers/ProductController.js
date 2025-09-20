const Product = require("../models/Product")
const Category = require("../models/Category")
const Review = require("../models/Review")
const mongoose = require('mongoose');
const cloudinary = require("cloudinary").v2;

class ProductController {
 
// Get all products for admin
  async getProducts(req, res) {
    try {
      const page = Number.parseInt(req.query.page) || 1
      const limit = Number.parseInt(req.query.limit) || 10
      const skip = (page - 1) * limit
      const search = req.query.search || ""
      const category = req.query.category || ""
      const sortBy = req.query.sortBy || "createdAt"
      const sortOrder = req.query.sortOrder || "desc"

      // Build filter
      const filter = {}
      if (search) {
        filter.$or = [
          { name: new RegExp(search, "i") },
          { description: new RegExp(search, "i") },
          { brand: new RegExp(search, "i") },
        ]
      }
      if (category && mongoose.Types.ObjectId.isValid(category)) {
  filter.category = mongoose.Types.ObjectId(category);
}

      // Build sort
      const sort = {}
      sort[sortBy] = sortOrder === "desc" ? -1 : 1

      const products = await Product.find(filter).populate("category", "name").sort(sort).skip(skip).limit(limit)

      const total = await Product.countDocuments(filter)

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
      console.error("Get admin products error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
  // Get single product by ID or slug
  async getProduct(req, res) {
    try {
      const { id } = req.params

      // Try to find by ID first, then by slug
      let product = await Product.findById(id).populate("category", "name slug").populate("vendor", "name email")

      if (!product) {
        product = await Product.findOne({ slug: id }).populate("category", "name slug").populate("vendor", "name email")
      }

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        })
      }

      // Get related products
      const relatedProducts = await Product.find({
        category: product.category._id,
        _id: { $ne: product._id },
        isActive: true,
      })
        .limit(4)
        .select("name price images averageRating reviewCount slug")

      res.json({
        success: true,
        product,
        relatedProducts,
      })
    } catch (error) {
      console.error("Get product error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }



   // Create product
 async createProduct(req, res) {
  try {
    const productData = req.body;
 console.log("📝 Request Body (Raw):", req.body); // يعرض كل البيانات النصية
    console.log("📁 Request Files:", req.files ? req.files.map(f => ({
      name: f.originalname,
      size: f.size,
      path: f.path,
      mimetype: f.mimetype
    })) : "No files uploaded");
    // معالجة المواصفات
    if (typeof productData.specifications === "string") {
      try {
        productData.specifications = JSON.parse(productData.specifications);
      } catch (e) {
        return res.status(400).json({
          success: false,
          message: "Invalid specifications format",
        });
      }
    }

    // رفع الصور على Cloudinary
    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const result = await cloudinary.uploader.upload(file.path, {
            folder: "products", // المجلد في Cloudinary
            resource_type: "image",
          });
          imageUrls.push(result.secure_url); // استخدم secure_url دائماً
        } catch (uploadError) {
          console.error("Cloudinary upload error:", uploadError);
          return res.status(500).json({
            success: false,
            message: "Failed to upload image to Cloudinary",
          });
        }
      }
      productData.images = imageUrls;
    }
    
    const product = new Product(productData);
    await product.save();
    await product.populate("category", "name");

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
}

  // Update product
  async updateProduct(req, res) {
    try {
       console.log("📝 Request Body (Raw):", req.body); // يعرض كل البيانات النصية
    console.log("📁 Request Files:", req.files ? req.files.map(f => ({
      name: f.originalname,
      size: f.size,
      path: f.path,
      mimetype: f.mimetype
    })) : "No files uploaded");
      const { id } = req.params
      const updateData = req.body

      // Handle specifications if it's a string
      if (typeof updateData.specifications === "string") {
        try {
          updateData.specifications = JSON.parse(updateData.specifications)
        } catch (e) {
          updateData.specifications = {}
        }
      }

      // Handle new images if files are uploaded
      if (req.files && req.files.length > 0) {
      const imageUrls = [];
      for (let file of req.files) {
        const result = await cloudinary.uploader.upload(file.path, {
          folder: "products",
          resource_type: "image",
        });
        imageUrls.push(result.secure_url);
      }
      updateData.images = imageUrls; // استبدال الصور
    }


      const product = await Product.findByIdAndUpdate(id, updateData, { new: true }).populate("category", "name")

      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        })
      }

      res.json({
        success: true,
        message: "Product updated successfully",
        product,
      })
    } catch (error) {
      console.error("Update product error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Delete product
  async deleteProduct(req, res) {
    try {
      const { id } = req.params

      const product = await Product.findByIdAndDelete(id)
      if (!product) {
        return res.status(404).json({
          success: false,
          message: "Product not found",
        })
      }

      // Also delete product reviews
      await Review.deleteMany({ product: id })

      res.json({
        success: true,
        message: "Product deleted successfully",
      })
    } catch (error) {
      console.error("Delete product error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

 

  // Get featured products
  async getFeaturedProducts(req, res) {
    try {
      const products = await Product.find({
        isFeatured: true,
        isActive: true,
      })
        .populate("category", "name slug")
        .limit(8)
        .sort({ createdAt: -1 })

      res.json({
        success: true,
        products,
      })
    } catch (error) {
      console.error("Get featured products error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }


}

module.exports = new ProductController()
