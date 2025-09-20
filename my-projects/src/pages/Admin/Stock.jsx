"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Plus,
  Search,
  Download,
  Bell,
  CheckCircle,
  XCircle,
  BarChart3,
  Calendar,
  DollarSign,
} from "lucide-react"
import toast from "react-hot-toast"
import Adminapi from "../../services/adminapi"
import LoadingSpinner from "../../components/UI/LoadingSpinner"
import Modal from "../../components/UI/Modal"

const AdminStock = () => {
  const [activeTab, setActiveTab] = useState("overview")
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [adjustmentType, setAdjustmentType] = useState("adjustment")
  const [filters, setFilters] = useState({
    search: "",
    type: "",
    dateFrom: "",
    dateTo: "",
    threshold: 10,
  })

  const queryClient = useQueryClient()

    // Fetch products for select


const { data: productsData } = useQuery({
    queryKey: ["products"],
    queryFn: () => Adminapi.get("/admin/products"),
  })
  const products = productsData?.data?.products || []



  // Fetch stock overview
  const { data: overviewData, isLoading: overviewLoading } = useQuery({
    queryKey: ["stock-overview"],
    queryFn: () => Adminapi.get("/stock/overview"),
    refetchInterval: 30000,
  })

  // Fetch stock movements
  const { data: movementsData, isLoading: movementsLoading } = useQuery({
    queryKey: ["stock-movements", filters],
    queryFn: () => Adminapi.get("/stock/movements", { params: filters }),
    enabled: activeTab === "movements",
  })

  // Fetch low stock products
  const { data: lowStockData, isLoading: lowStockLoading } = useQuery({
    queryKey: ["low-stock", filters.threshold],
    queryFn: () => Adminapi.get("/stock/low-stock", { params: { threshold: filters.threshold } }),
    enabled: activeTab === "alerts",
  })

  // Fetch stock alerts
  const { data: alertsData, isLoading: alertsLoading } = useQuery({
    queryKey: ["stock-alerts"],
    queryFn: () => api.get("/stock/alerts"),
    enabled: activeTab === "alerts",
    refetchInterval: 60000,
  })

  // Fetch stock reports
  const { data: reportsData, isLoading: reportsLoading } = useQuery({
    queryKey: ["stock-reports"],
    queryFn: () => Adminapi.get("/stock/reports", { params: { period: "30d" } }),
    enabled: activeTab === "reports",
  })

  // Stock adjustment mutation
  const adjustmentMutation = useMutation({
    mutationFn: (data) => Adminapi.post("/stock/adjustments", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] })
      queryClient.invalidateQueries({ queryKey: ["stock-movements"] })
      queryClient.invalidateQueries({ queryKey: ["low-stock"] })
      setShowAdjustmentModal(false)
      setSelectedProduct(null)
      toast.success("Stock adjustment created successfully!")
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to create adjustment")
    },
  })

  // Mark alert as read mutation
  const markReadMutation = useMutation({
    mutationFn: (alertId) => Adminapi.put(`/stock/alerts/${alertId}/read`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-alerts"] })
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] })
    },
  })

  // Resolve alert mutation
  const resolveAlertMutation = useMutation({
    mutationFn: (alertId) => Adminapi.put(`/stock/alerts/${alertId}/resolve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["stock-alerts"] })
      queryClient.invalidateQueries({ queryKey: ["stock-overview"] })
      toast.success("Alert resolved successfully!")
    },
  })

  const StockAdjustmentForm = () => {
    const [formData, setFormData] = useState({
      quantity: "",
      reason: "",
      notes: "",
      type: adjustmentType,
    })

    const handleSubmit = (e) => {
      e.preventDefault()
      if (!selectedProduct || !formData.quantity || !formData.reason) {
        toast.error("Please fill in all required fields")
        return
      }

      adjustmentMutation.mutate({
        productId: selectedProduct._id,
        quantity: Number.parseInt(formData.quantity),
        reason: formData.reason,
        notes: formData.notes,
        type: formData.type,
      })
    }

    return (
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Select Product */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Produit *</label>
          <select
            value={selectedProduct?._id || ""}
            onChange={(e) => {
              const product = products.find(p => p._id === e.target.value)
              setSelectedProduct(product)
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">-- Choisir produit --</option>
            {products.map(p => (
              <option key={p._id} value={p._id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Product Info */}
        {selectedProduct && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Product Information</h4>
            <div className="flex items-center space-x-4">
              <img
                src={selectedProduct?.images?.[0] || "/placeholder.svg"}
                alt={selectedProduct?.name}
                className="w-16 h-16 object-cover rounded-lg"
              />
              <div>
                <p className="font-medium">{selectedProduct?.name}</p>
                <p className="text-sm text-gray-600">Current Stock: {selectedProduct?.stock} units</p>
                <p className="text-sm text-gray-600">SKU: {selectedProduct?.sku}</p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Adjustment Type *</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="adjustment">Manual Adjustment</option>
              <option value="in">Stock In</option>
              <option value="out">Stock Out</option>
              <option value="return">Return</option>
              <option value="damaged">Damaged</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Quantity *</label>
            <input
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              placeholder={formData.type === "out" ? "Enter negative value" : "Enter positive value"}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Reason *</label>
          <input
            type="text"
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            placeholder="e.g., Inventory count correction, Supplier delivery, etc."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            placeholder="Additional notes (optional)"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div className="flex justify-end space-x-4 pt-6 border-t">
          <button
            type="button"
            onClick={() => {
              setShowAdjustmentModal(false)
              setSelectedProduct(null)
            }}
            className="px-4 py-2 text-gray-700 bg-gray-200 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={adjustmentMutation.isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {adjustmentMutation.isLoading ? "Creating..." : "Create Adjustment"}
          </button>
        </div>
      </form>
    )
  }

  const StockOverview = () => {
    const overview = overviewData?.data?.overview

    if (overviewLoading) {
      return (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Products</p>
                <p className="text-2xl font-bold text-gray-900">{overview?.totalProducts || 0}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Stock</p>
                <p className="text-2xl font-bold text-gray-900">{overview?.totalStock || 0}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Stock Value</p>
                <p className="text-2xl font-bold text-gray-900">${(overview?.totalValue || 0).toLocaleString()}</p>
              </div>
              <DollarSign className="h-8 w-8 text-purple-600" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Alerts</p>
                <p className="text-2xl font-bold text-red-600">{overview?.activeAlertsCount || 0}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-red-600" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Alerts</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="text-sm font-medium text-red-800">Out of Stock</span>
                </div>
                <span className="text-sm font-bold text-red-600">{overview?.outOfStockCount || 0}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  <span className="text-sm font-medium text-yellow-800">Low Stock</span>
                </div>
                <span className="text-sm font-bold text-yellow-600">{overview?.lowStockCount || 0}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-lg shadow-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Movements</h3>
            <div className="space-y-3">
              {overview?.recentMovements?.slice(0, 5).map((movement) => (
                <div key={movement._id} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-1 rounded-full ${movement.type === "in" ? "bg-green-100" : "bg-red-100"}`}>
                      {movement.type === "in" ? (
                        <TrendingUp className="h-4 w-4 text-green-600" />
                      ) : (
                        <TrendingDown className="h-4 w-4 text-red-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{movement.product?.name}</p>
                      <p className="text-xs text-gray-500">{movement.reason}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-medium ${movement.quantity > 0 ? "text-green-600" : "text-red-600"}`}>
                    {movement.quantity > 0 ? "+" : ""}
                    {movement.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Moving Products (Last 30 Days)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Movements
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stock In
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Stock Out
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {overview?.topMovingProducts?.map((item) => (
                  <tr key={item._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-lg object-cover"
                          src={item.product?.images?.[0] || "/placeholder.svg"}
                          alt={item.product?.name}
                        />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{item.product?.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.totalMovements}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600">+{item.inMovements}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">-{item.outMovements}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  const StockMovements = () => {
    const movements = movementsData?.data?.movements || []

    if (movementsLoading) {
      return (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              <option value="in">Stock In</option>
              <option value="out">Stock Out</option>
              <option value="adjustment">Adjustment</option>
              <option value="return">Return</option>
              <option value="damaged">Damaged</option>
            </select>

            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Previous Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    New Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Reason
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {movements.map((movement) => (
                  <tr key={movement._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-lg object-cover"
                          src={movement.product?.images?.[0] || "/placeholder.svg"}
                          alt={movement.product?.name}
                        />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{movement.product?.name}</div>
                          <div className="text-sm text-gray-500">{movement.product?.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          movement.type === "in"
                            ? "bg-green-100 text-green-800"
                            : movement.type === "out"
                              ? "bg-red-100 text-red-800"
                              : movement.type === "adjustment"
                                ? "bg-blue-100 text-blue-800"
                                : movement.type === "return"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {movement.type.charAt(0).toUpperCase() + movement.type.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`text-sm font-medium ${movement.quantity > 0 ? "text-green-600" : "text-red-600"}`}
                      >
                        {movement.quantity > 0 ? "+" : ""}
                        {movement.quantity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{movement.previousStock}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{movement.newStock}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{movement.reason}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(movement.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{movement.user?.name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  const StockAlerts = () => {
    const alerts = alertsData?.data?.alerts || []
    const lowStockProducts = lowStockData?.data?.products || []

    if (alertsLoading || lowStockLoading) {
      return (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-lg shadow-md">
          <div className="flex items-center space-x-4">
            <label className="text-sm font-medium text-gray-700">Low Stock Threshold:</label>
            <input
              type="number"
              value={filters.threshold}
              onChange={(e) => setFilters({ ...filters, threshold: Number.parseInt(e.target.value) || 10 })}
              className="w-24 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <span className="text-sm text-gray-500">units</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Active Alerts</h3>
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div
                key={alert._id}
                className={`p-4 rounded-lg border-l-4 ${
                  alert.type === "out_of_stock"
                    ? "border-red-500 bg-red-50"
                    : alert.type === "low_stock"
                      ? "border-yellow-500 bg-yellow-50"
                      : "border-blue-500 bg-blue-50"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <img
                      className="h-12 w-12 rounded-lg object-cover"
                      src={alert.product?.images?.[0] || "/placeholder.svg"}
                      alt={alert.product?.name}
                    />
                    <div>
                      <h4 className="font-medium text-gray-900">{alert.product?.name}</h4>
                      <p className="text-sm text-gray-600">Current Stock: {alert.currentStock} units</p>
                      <p className="text-xs text-gray-500">
                        {alert.type === "out_of_stock"
                          ? "Out of stock"
                          : alert.type === "low_stock"
                            ? `Below threshold of ${alert.threshold} units`
                            : "Overstock"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {!alert.isRead && (
                      <button
                        onClick={() => markReadMutation.mutate(alert._id)}
                        className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Mark as read"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      onClick={() => resolveAlertMutation.mutate(alert._id)}
                      className="p-2 text-green-600 hover:bg-green-100 rounded-lg transition-colors"
                      title="Resolve alert"
                    >
                      <XCircle className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        setSelectedProduct(alert.product)
                        setAdjustmentType("in")
                        setShowAdjustmentModal(true)
                      }}
                      className="p-2 text-purple-600 hover:bg-purple-100 rounded-lg transition-colors"
                      title="Adjust stock"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Low Stock Products</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Current Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {lowStockProducts.map((product) => (
                  <tr key={product._id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <img
                          className="h-10 w-10 rounded-lg object-cover"
                          src={product.images?.[0] || "/placeholder.svg"}
                          alt={product.name}
                        />
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{product.name}</div>
                          <div className="text-sm text-gray-500">{product.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{product.category?.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          product.stock === 0
                            ? "bg-red-100 text-red-800"
                            : product.stock <= 5
                              ? "bg-orange-100 text-orange-800"
                              : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {product.stock} units
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          product.stock === 0 ? "bg-red-100 text-red-800" : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {product.stock === 0 ? "Out of Stock" : "Low Stock"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => {
                          setSelectedProduct(product)
                          setAdjustmentType("in")
                          setShowAdjustmentModal(true)
                        }}
                        className="text-blue-600 hover:text-blue-900 flex items-center space-x-1"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Add Stock</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  const StockReports = () => {
    const reports = reportsData?.data?.reports

    if (reportsLoading) {
      return (
        <div className="flex justify-center py-8">
          <LoadingSpinner />
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h4 className="text-sm font-medium text-gray-600 mb-2">Total Stock Value</h4>
            <p className="text-2xl font-bold text-gray-900">
              ${(reports?.stockValue?.totalValue || 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h4 className="text-sm font-medium text-gray-600 mb-2">Total Units</h4>
            <p className="text-2xl font-bold text-gray-900">
              {(reports?.stockValue?.totalStock || 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h4 className="text-sm font-medium text-gray-600 mb-2">Categories</h4>
            <p className="text-2xl font-bold text-gray-900">{reports?.categoryDistribution?.length || 0}</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock by Category</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Category
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Products
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Value
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reports?.categoryDistribution?.map((category) => (
                  <tr key={category._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {category.categoryName}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{category.productCount}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{category.totalStock}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      ${category.totalValue.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Stock Turnover (Last 30 Days)</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Product
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Current Stock
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Units Sold
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Turnover Rate
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {reports?.stockTurnover?.map((item) => (
                  <tr key={item._id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{item.name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.currentStock}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{item.totalSold}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          item.turnoverRate > 2
                            ? "bg-green-100 text-green-800"
                            : item.turnoverRate > 1
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-red-100 text-red-800"
                        }`}
                      >
                        {item.turnoverRate.toFixed(2)}x
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  if (overviewLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Stock Management</h1>
              <p className="text-gray-600 mt-1">Monitor and manage your inventory</p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => {
                  setSelectedProduct(null)
                  setAdjustmentType("adjustment")
                  setShowAdjustmentModal(true)
                }}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <Plus className="h-5 w-5" />
                <span>Stock Adjustment</span>
              </button>
              <button className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2">
                <Download className="h-5 w-5" />
                <span>Export Report</span>
              </button>
            </div>
          </div>
        </div>

        <div className="mb-6">
          <nav className="flex space-x-8">
            {[
              { id: "overview", name: "Overview", icon: BarChart3 },
              { id: "movements", name: "Movements", icon: TrendingUp },
              { id: "alerts", name: "Alerts", icon: Bell },
              { id: "reports", name: "Reports", icon: Calendar },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                }`}
              >
                <tab.icon className="h-5 w-5" />
                <span>{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        <div>
          {activeTab === "overview" && <StockOverview />}
          {activeTab === "movements" && <StockMovements />}
          {activeTab === "alerts" && <StockAlerts />}
          {activeTab === "reports" && <StockReports />}
        </div>

        <Modal
          isOpen={showAdjustmentModal}
          onClose={() => {
            setShowAdjustmentModal(false)
            setSelectedProduct(null)
          }}
          title="Stock Adjustment"
          size="large"
        >
          <StockAdjustmentForm />
        </Modal>
      </div>
    </div>
  )
}

export default AdminStock