const User = require("../models/User")
const jwt = require("jsonwebtoken")
const { validationResult } = require("express-validator")

class AdminAuthController {
  generateToken = (userId) => {
    return jwt.sign({ userId }, process.env.JWT_SECRET || "your-secret-key", {
      expiresIn: "7d",
    })
  }

  registerAdmin = async (req, res) => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: "Validation errors",
          errors: errors.array(),
        })
      }

      const { name, email, password, phone, adminCode, department, position } = req.body

      const validAdminCode = process.env.ADMIN_REGISTRATION_CODE || "ADMIN123456"
      
      if (adminCode !== validAdminCode) {
        return res.status(401).json({
          success: false,
          message: "Invalid admin authorization code",
        })
      }

      const existingAdmin = await User.findOne({ email })
      if (existingAdmin) {
        return res.status(400).json({
          success: false,
          message: "Admin already exists with this email",
        })
      }

      const admin = new User({
        name,
        email,
        password,
        phone,
        role: "admin",
        authProvider: "local",
        adminInfo: {
          department,
          position,
          registeredAt: new Date(),
          permissions: [
            "users.read", "users.write", "products.read", "products.write",
            "orders.read", "orders.write", "categories.read", "categories.write",
            "coupons.read", "coupons.write", "reviews.read", "reviews.write",
            "analytics.read", "settings.read", "settings.write",
          ],
        },
        isActive: true,
        isEmailVerified: true,
      })

      await admin.save()


      res.status(201).json({
        success: true,
        message: "Admin account created successfully",
       
      })
    } catch (error) {
      console.error("Admin registration error:", error)
      res.status(500).json({
        success: false,
        message: "Server error during admin registration",
      })
    }
  }

 loginAdmin = async (req, res) => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Validation errors",
        errors: errors.array(),
      })
    }

    const { email, password } = req.body
    const admin = await User.findOne({ email, role: "admin" }).select("+password")
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      })
    }

    if (!admin.isActive) {
      return res.status(401).json({
        success: false,
        message: "Admin account is deactivated",
      })
    }

    const isPasswordValid = await admin.matchPassword(password)
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin credentials",
      })
    }

    admin.lastLogin = new Date()
    await admin.save({ validateBeforeSave: false })

    const token = this.generateToken(admin._id)

    // ----- LA SEULE LIGNE À CORRIGER EST CI-DESSOUS -----
    res.json({
      success: true,
      message: "Admin login successful",
      token,
      admin: { // <-- Corrigé. Le nom est maintenant "admin".
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        avatar: admin.avatar,
        department: admin.adminInfo?.department,
        position: admin.adminInfo?.position,
        permissions: admin.adminInfo?.permissions,
      },
    })
  } catch (error) {
    console.error("Admin login error:", error)
    res.status(500).json({
      success: false,
      message: "Server error during admin login",
    })
  }
}

  getAdminProfile = async (req, res) => {
    try {
      const admin = await User.findById(req.user.userId).select("-password")
      if (!admin || admin.role !== "admin") {
        return res.status(404).json({
          success: false,
          message: "Admin not found",
        })
      }

      res.json({
        success: true,
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          phone: admin.phone,
          role: admin.role,
          avatar: admin.avatar,
          department: admin.adminInfo?.department,
          position: admin.adminInfo?.position,
          permissions: admin.adminInfo?.permissions,
          registeredAt: admin.adminInfo?.registeredAt,
          lastLogin: admin.lastLogin,
          createdAt: admin.createdAt,
        },
      })
    } catch (error) {
      console.error("Get admin profile error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  updateAdminProfile = async (req, res) => {
    try {
      const { name, phone, department, position } = req.body

      const admin = await User.findById(req.user.userId)
      if (!admin || admin.role !== "admin") {
        return res.status(404).json({
          success: false,
          message: "Admin not found",
        })
      }

      if (name) admin.name = name
      if (phone) admin.phone = phone
      if (department) admin.adminInfo.department = department
      if (position) admin.adminInfo.position = position

      await admin.save()

      res.json({
        success: true,
        message: "Admin profile updated successfully",
        admin: {
          id: admin._id,
          name: admin.name,
          email: admin.email,
          phone: admin.phone,
          role: admin.role,
          department: admin.adminInfo?.department,
          position: admin.adminInfo?.position,
        },
      })
    } catch (error) {
      console.error("Update admin profile error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }
}

module.exports = new AdminAuthController()