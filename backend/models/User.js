const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const crypto = require("crypto") // Needed for getResetPasswordToken if you keep it

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Please add a name"],
      trim: true,
      maxlength: [50, "Name cannot be more than 50 characters"],
    },
    email: {
      type: String,
      required: [true, "Please add an email"],
      unique: true,
      lowercase: true,
      match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, "Please add a valid email"],
    },
    password: {
      type: String,
      required: function () {
        return !this.googleId && !this.facebookId
      },
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: ["client", "admin", "vendor"],
      default: "client",
    },
    avatar: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
    },
    authProvider: {
      type: String,
      required: true,
      enum: ["local", "google", "facebook"],
      default: "local",
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
    },
    addresses: [
      {
        type: {
          type: String,
          enum: ["home", "work", "other"],
          default: "home",
        },
        fullName: String,
        address: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
        phone: String,
        isDefault: {
          type: Boolean,
          default: false,
        },
      },
    ],
    preferences: {
      newsletter: {
        type: Boolean,
        default: true,
      },
      notifications: {
        email: {
          type: Boolean,
          default: true,
        },
        sms: {
          type: Boolean,
          default: false,
        },
        push: {
          type: Boolean,
          default: true,
        },
      },
      language: {
        type: String,
        default: "en",
      },
      currency: {
        type: String,
        default: "USD",
      },
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
    },
    // --- NEW FIELDS FOR PASSWORD RESET CODE ---
    verificationCode: {
      type: String,
      select: false, // Don't return this field by default in queries
      default: null
    },
    verificationCodeExpires: {
      type: Date,
      select: false, // Don't return this field by default in queries
      default: null

    },
    // --- END NEW FIELDS ---

    // You can keep or remove these if you decide to use only the new verificationCode mechanism
    // resetPasswordToken: String,
    // resetPasswordExpire: Date,

    emailVerificationToken: String,
    emailVerificationExpire: Date,
    // OAuth fields
    googleId: String,
    facebookId: String,
    // Vendor specific fields
    vendorInfo: {
      businessName: String,
      businessType: String,
      taxId: String,
      businessAddress: {
        address: String,
        city: String,
        state: String,
        postalCode: String,
        country: String,
      },
      bankDetails: {
        accountName: String,
        accountNumber: String,
        bankName: String,
        routingNumber: String,
      },
      isVerified: {
        type: Boolean,
        default: false,
      },
      verificationDocuments: [String],
      commission: {
        type: Number,
        default: 10, // 10% commission
      },
    },
    adminInfo: {
      department: String,
      position: String,
      registeredAt: Date,
      permissions: [String],
      lastPasswordChange: Date,
      twoFactorEnabled: {
        type: Boolean,
        default: false,
      },
      twoFactorSecret: String,
    },
  },
  {
    timestamps: true,
  },
)

// Encrypt password using bcrypt
userSchema.pre("save", async function (next) {
  // Only hash password if it's new or modified AND not an OAuth user
  if (!this.isModified("password") || (this.authProvider !== 'local' && this.authProvider !== undefined)) { // Added condition for authProvider
    next()
    return
  }

  const salt = await bcrypt.genSalt(10)
  this.password = await bcrypt.hash(this.password, salt)
  next() // Call next() after hashing
})

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function () {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE,
  })
}

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false; // Handle cases where password might be undefined (e.g., OAuth users)
  // When retrieving user for login, make sure password is selected
  // e.g., User.findOne({ email }).select('+password')
  return await bcrypt.compare(enteredPassword, this.password)
}

// Generate and hash password token (if you still want this alternative method)
// If you are only using the 5-digit code, you can remove this method and the related schema fields.
userSchema.methods.getResetPasswordToken = function () {
  // Generate token
  const resetToken = crypto.randomBytes(20).toString("hex")

  // Hash token and set to resetPasswordToken field
  this.resetPasswordToken = crypto.createHash("sha256").update(resetToken).digest("hex")

  // Set expire
  this.resetPasswordExpire = Date.now() + 10 * 60 * 1000

  return resetToken
}

// Check if user account is locked
userSchema.virtual("isLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now())
})

// Increment login attempts
userSchema.methods.incLoginAttempts = function () {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: {
        lockUntil: 1,
      },
      $set: {
        loginAttempts: 1,
      },
    })
  }

  const updates = { $inc: { loginAttempts: 1 } }

  // Lock account after 5 attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = {
      lockUntil: Date.now() + 2 * 60 * 60 * 1000,
    }
  }

  return this.updateOne(updates)
}

module.exports = mongoose.model("User", userSchema)