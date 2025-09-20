const mongoose = require("mongoose")

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
    },
    website: {
      type: String,
      trim: true,
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    businessInfo: {
      registrationNumber: String,
      taxId: String,
      businessType: {
        type: String,
        enum: ["manufacturer", "distributor", "wholesaler", "retailer", "other"],
        default: "manufacturer",
      },
      yearEstablished: Number,
      employeeCount: {
        type: String,
        enum: ["1-10", "11-50", "51-200", "201-500", "500+"],
        default: "1-10", // <-- باش ما يطيحش error كان فارغة

      },
    },
    paymentTerms: {
      type: String,
      enum: ["net15", "net30", "net45", "net60", "cod", "prepaid"],
      default: "net30",
    },
    minimumOrderValue: {
      type: Number,
      default: 0,
    },
    leadTime: {
      type: Number, // in days
      default: 7,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "pending", "suspended"],
      default: "pending",
    },
    notes: String,
    isPreferred: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
)

// Index for search
supplierSchema.index({ name: "text", companyName: "text", email: "text" })

module.exports = mongoose.model("Supplier", supplierSchema)
