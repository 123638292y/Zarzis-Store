"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Plus, Search, Edit, Trash2, Percent, Copy } from "lucide-react"
import toast from "react-hot-toast"
import Adminapi from "../../services/adminapi"
import LoadingSpinner from "../../components/UI/LoadingSpinner"
import Modal from "../../components/UI/Modal"

const AdminCoupons = () => {
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingCoupon, setEditingCoupon] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [couponToDelete, setCouponToDelete] = useState(null)

  const queryClient = useQueryClient()

  // Fetch coupons
  const { data: couponsData, isLoading } = useQuery({
    queryKey: ["admin-coupons", searchTerm, statusFilter],
    queryFn: () => Adminapi.get(`/admin/coupons?search=${searchTerm}&status=${statusFilter}`),
  })

 const couponMutation = useMutation({
  mutationFn: (couponData) => {
    if (editingCoupon) {
      // تحديث كوبون موجود: نستخدم PUT مع ID في المسار
      return Adminapi.put(`/admin/coupons/${editingCoupon._id}`, couponData)
    } else {
     
      return Adminapi.post("/admin/coupons", couponData)
    }
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["admin-coupons"] })
    setShowModal(false)
    setEditingCoupon(null)
    toast.success(editingCoupon ? "Coupon updated successfully!" : "Coupon created successfully!")
  },
  onError: (error) => {
    toast.error(error.response?.data?.message || "Something went wrong!")
  },
})
  const deleteMutation = useMutation({
    mutationFn: (couponId) => Adminapi.delete(`/admin/coupons/${couponId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-coupons"] })
      setShowDeleteModal(false)
      setCouponToDelete(null)
      toast.success("Coupon deleted successfully!")
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete coupon!")
    },
  })

  const CouponForm = ({ coupon, onSubmit, onCancel }) => {
    const [formData, setFormData] = useState({
      code: coupon?.code || "",
      discountType: coupon?.discountType || "percentage",
      discountValue: coupon?.discountValue || "",
      minimumAmount: coupon?.minimumAmount || "",
      maximumDiscount: coupon?.maximumDiscount || "",
      usageLimit: coupon?.usageLimit || "",
      expiresAt: coupon?.expiresAt ? new Date(coupon.expiresAt).toISOString().split("T")[0] : "",
      isActive: coupon?.isActive !== false,
    })

    const generateCode = () => {
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
      let result = ""
      for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length))
      }
      setFormData({ ...formData, code: result })
    }

    const handleSubmit = (e) => {
      e.preventDefault()
      onSubmit(formData)
    }

    return (
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Coupon Code *</label>
            <div className="flex space-x-2">
              <input
                type="text"
                required
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="SAVE20"
              />
              <button
                type="button"
                onClick={generateCode}
                className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Generate
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Discount Type *</label>
            <select
              required
              value={formData.discountType}
              onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed Amount</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Discount Value * {formData.discountType === "percentage" ? "(%)" : "($)"}
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={formData.discountValue}
              onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder={formData.discountType === "percentage" ? "20" : "10.00"}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Minimum Order Amount ($)</label>
            <input
              type="number"
              step="0.01"
              value={formData.minimumAmount}
              onChange={(e) => setFormData({ ...formData, minimumAmount: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="50.00"
            />
          </div>

          {formData.discountType === "percentage" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Maximum Discount ($)</label>
              <input
                type="number"
                step="0.01"
                value={formData.maximumDiscount}
                onChange={(e) => setFormData({ ...formData, maximumDiscount: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="100.00"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Usage Limit</label>
            <input
              type="number"
              value={formData.usageLimit}
              onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
            <input
              type="date"
              value={formData.expiresAt}
              onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="isActive" className="ml-2 block text-sm text-gray-900">
                Coupon is active
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-4 pt-6 border-t">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={couponMutation.isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {couponMutation.isLoading ? "Saving..." : editingCoupon ? "Update Coupon" : "Create Coupon"}
          </button>
        </div>
      </form>
    )
  }

  const getStatusColor = (coupon) => {
    if (!coupon.isActive) return "bg-red-100 text-red-800"
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return "bg-gray-100 text-gray-800"
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return "bg-yellow-100 text-yellow-800"
    return "bg-green-100 text-green-800"
  }

  const getStatusText = (coupon) => {
    if (!coupon.isActive) return "Inactive"
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return "Expired"
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return "Used Up"
    return "Active"
  }

  const copyToClipboard = (code) => {
    navigator.clipboard.writeText(code)
    toast.success("Coupon code copied to clipboard!")
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  const coupons = couponsData?.data?.coupons || []

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Coupons Management</h1>
              <p className="text-gray-600 mt-1">Create and manage discount coupons</p>
            </div>
            <button
              onClick={() => {
                setEditingCoupon(null)
                setShowModal(true)
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
            >
              <Plus className="h-5 w-5" />
              <span>Add Coupon</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search coupons..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        {/* Coupons Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coupons.map((coupon) => (
            <div key={coupon._id} className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Percent className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{coupon.code}</h3>
                    <button
                      onClick={() => copyToClipboard(coupon.code)}
                      className="text-xs text-blue-600 hover:text-blue-800 flex items-center space-x-1"
                    >
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(coupon)}`}>
                  {getStatusText(coupon)}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Discount:</span>
                  <span className="font-medium">
                    {coupon.discountType === "percentage" ? `${coupon.discountValue}%` : `$${coupon.discountValue}`}
                  </span>
                </div>

                {coupon.minimumAmount && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Min. Order:</span>
                    <span className="font-medium">${coupon.minimumAmount}</span>
                  </div>
                )}

                {coupon.usageLimit && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Usage:</span>
                    <span className="font-medium">
                      {coupon.usedCount || 0}/{coupon.usageLimit}
                    </span>
                  </div>
                )}

                {coupon.expiresAt && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Expires:</span>
                    <span className="font-medium">{new Date(coupon.expiresAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setEditingCoupon(coupon)
                    setShowModal(true)
                  }}
                  className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center space-x-1"
                >
                  <Edit className="h-4 w-4" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => {
                    setCouponToDelete(coupon)
                    setShowDeleteModal(true)
                  }}
                  className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {coupons.length === 0 && (
          <div className="text-center py-12">
            <Percent className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No coupons found</h3>
            <p className="text-gray-600 mb-4">Create your first coupon to start offering discounts.</p>
            <button
              onClick={() => {
                setEditingCoupon(null)
                setShowModal(true)
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Add Coupon
            </button>
          </div>
        )}

        {/* Coupon Form Modal */}
        <Modal
          isOpen={showModal}
          onClose={() => {
            setShowModal(false)
            setEditingCoupon(null)
          }}
          title={editingCoupon ? "Edit Coupon" : "Add New Coupon"}
          size="large"
        >
          <CouponForm
            coupon={editingCoupon}
            onSubmit={(data) => couponMutation.mutate(data)}
            onCancel={() => {
              setShowModal(false)
              setEditingCoupon(null)
            }}
          />
        </Modal>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false)
            setCouponToDelete(null)
          }}
          title="Delete Coupon"
        >
          <div className="space-y-4">
            <p className="text-gray-600">
              Are you sure you want to delete coupon "{couponToDelete?.code}"? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-4">
              <button
                onClick={() => {
                  setShowDeleteModal(false)
                  setCouponToDelete(null)
                }}
                className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(couponToDelete._id)}
                disabled={deleteMutation.isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleteMutation.isLoading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  )
}

export default AdminCoupons