const Category = require("../models/Category")
const Product = require("../models/Product")
cloudinary = require("cloudinary").v2;
class CategoryController {
 /**
   * جلب جميع الأقسام مع عدد المنتجات
   */
  async getCategories(req, res) {
    try {
      const search = req.query.search || "";

      // بناء الفلتر
      const filter = {};
      if (search) {
        filter.$or = [
          { name: new RegExp(search, "i") },
          { description: new RegExp(search, "i") }
        ];
      }

      const categories = await Category.find(filter).sort({ createdAt: -1 });

      // إضافة عدد المنتجات لكل قسم
      const categoriesWithCount = await Promise.all(
        categories.map(async (category) => {
          const productCount = await Product.countDocuments({ category: category._id });
          return {
            ...category.toObject(),
            productCount,
          };
        })
      );

      res.json({
        success: true,
        categories: categoriesWithCount,
      });
    } catch (error) {
      console.error("Get admin categories error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  // Build category tree structure
  buildCategoryTree(categories) {
    const categoryMap = {}
    const tree = []

    // Create a map of categories
    categories.forEach((category) => {
      categoryMap[category._id] = { ...category.toObject(), children: [] }
    })

    // Build the tree
    categories.forEach((category) => {
      if (category.parent) {
        const parent = categoryMap[category.parent._id]
        if (parent) {
          parent.children.push(categoryMap[category._id])
        }
      } else {
        tree.push(categoryMap[category._id])
      }
    })

    return tree
  }

/**
   * إنشاء قسم جديد
   */
  async createCategory(req, res) {
    console.log("📝 Request Body (Raw):", req.body);
    console.log("📁 Request File:", req.file ? {
      originalname: req.file.originalname,
      size: req.file.size,
      path: req.file.path,
      mimetype: req.file.mimetype
    } : "No file uploaded");

    try {
      const { name, description, isActive } = req.body;

      // التحقق من تكرار اسم القسم
      const existingCategory = await Category.findOne({
        name: new RegExp(`^${name.trim()}$`, "i")
      });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Category already exists",
        });
      }

      const categoryData = {
        name: name.trim(),
        description: description?.trim() || "",
        isActive: isActive !== "false" && isActive !== false, // دعم string و boolean
      };

      // رفع الصورة إلى Cloudinary إن وُجدت
      if (req.file) {
        try {
          const result = await cloudinary.uploader.upload(req.file.path, {
            folder: "categories", // مجلد مناسب
            resource_type: "image",
            width: 800,
            height: 600,
            crop: "limit",
          });
          categoryData.image = result.secure_url.trim();
        } catch (uploadError) {
          console.error("Cloudinary upload error:", uploadError);
          return res.status(500).json({
            success: false,
            message: "Failed to upload image to Cloudinary",
          });
        }
      }

      const category = new Category(categoryData);
      await category.save();

      res.status(201).json({
        success: true,
        message: "Category created successfully",
        category,
      });
    } catch (error) {
      console.error("Create category error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  /**
   * تحديث قسم موجود
   */
  async updateCategory(req, res) {
    console.log("📝 Request Body (Raw):", req.body);
    console.log("📁 Request File:", req.file ? {
      originalname: req.file.originalname,
      size: req.file.size,
      path: req.file.path,
      mimetype: req.file.mimetype
    } : "No file uploaded");

    try {
      const { id } = req.params;
      const { name, description, isActive } = req.body;

      // التحقق من تكرار الاسم (باستثناء القسم الحالي)
      const existingCategory = await Category.findOne({
        name: new RegExp(`^${name.trim()}$`, "i"),
        _id: { $ne: id }
      });
      if (existingCategory) {
        return res.status(400).json({
          success: false,
          message: "Category name already exists",
        });
      }

      const updateData = {
        name: name.trim(),
        description: description?.trim() || "",
        isActive: isActive !== "false" && isActive !== false,
      };

      // إذا تم رفع صورة جديدة، ارفعها إلى Cloudinary
      if (req.file) {
        try {
          const result = await cloudinary.uploader.upload(req.file.path, {
            folder: "categories",
            resource_type: "image",
            width: 800,
            height: 600,
            crop: "limit",
          });
          updateData.image = result.secure_url.trim();
        } catch (uploadError) {
          console.error("Cloudinary upload error:", uploadError);
          return res.status(500).json({
            success: false,
            message: "Failed to upload image to Cloudinary",
          });
        }
      }
      // ⚠️ لا يتم تحديث الحقل image إذا لم تُرفع صورة جديدة

      const category = await Category.findByIdAndUpdate(id, updateData, { new: true });

      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      res.json({
        success: true,
        message: "Category updated successfully",
        category,
      });
    } catch (error) {
      console.error("Update category error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  /**
   * حذف قسم
   */
  async deleteCategory(req, res) {
    try {
      const { id } = req.params;

      // التحقق من وجود منتجات مرتبطة
      const productCount = await Product.countDocuments({ category: id });
      if (productCount > 0) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete category with existing products",
        });
      }

      const category = await Category.findByIdAndDelete(id);
      if (!category) {
        return res.status(404).json({
          success: false,
          message: "Category not found",
        });
      }

      res.json({
        success: true,
        message: "Category deleted successfully",
      });
    } catch (error) {
      console.error("Delete category error:", error);
      res.status(500).json({
        success: false,
        message: "Server error",
      });
    }
  }

  
}

module.exports = new CategoryController()
