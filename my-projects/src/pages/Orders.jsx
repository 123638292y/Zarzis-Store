"use client"

import { Link } from "react-router-dom"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ordersAPI } from "../services/api"
import { Package, Eye, Calendar, DollarSign, XCircle } from "lucide-react"
import LoadingSpinner from "../components/UI/LoadingSpinner"
import { formatDistanceToNow } from "date-fns"
import toast from "react-hot-toast"

const Orders = () => {
  const queryClient = useQueryClient()

  const { data: ordersData, isLoading } = useQuery({
    queryKey: ["userOrders"],
    queryFn: ordersAPI.getAll,
  })

  // 🚫 Mutation pour annuler une commande
  const cancelOrderMutation = useMutation({
    mutationFn: (id) => ordersAPI.cancel(id), // ← Héna n7otou l’appel API
    onSuccess: () => {
      toast.success("Order cancelled successfully!")
      queryClient.invalidateQueries({ queryKey: ["userOrders"] }) // ← Refresh liste
    },
    onError: (error) => {
      toast.error(error.message || "Failed to cancel order")
    }
  })

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "processing":
        return "bg-blue-100 text-blue-800"
      case "shipped":
        return "bg-purple-100 text-purple-800"
      case "delivered":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  const orders = ordersData?.data?.orders || []

  if (orders.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h2 className="mt-4 text-2xl font-bold text-gray-900">No orders yet</h2>
          <p className="mt-2 text-gray-600">Start shopping to see your orders here.</p>
          <Link
            to="/products"
            className="mt-6 inline-block bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Orders</h1>

      <div className="space-y-6">
        {orders.map((order) => (
          <div key={order._id} className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center space-x-4">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Order #{order.orderNumber}</h3>
                    <div className="flex items-center space-x-4 mt-1">
                      <div className="flex items-center text-sm text-gray-600">
                        <Calendar className="h-4 w-4 mr-1" />
                        {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <DollarSign className="h-4 w-4 mr-1" />${order.totalPrice.toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3 mt-4 sm:mt-0">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </span>
                  <Link
                    to={`/orders/${order._id}`}
                    className="flex items-center text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View Details
                  </Link>
                </div>
              </div>
            </div>

            <div className="px-6 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {order.items.slice(0, 3).map((item) => (
                  <div key={item._id} className="flex items-center space-x-3">
                    <img
  src={
    item.image?.trim() ||
    item.product?.images?.[0]?.trim() ||
    "/placeholder.svg?height=60&width=60"
  }
  alt={item.name}
  className="w-15 h-15 object-cover rounded-lg"
/>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                      <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                      <p className="text-sm font-medium text-gray-900">${item.price.toFixed(2)}</p>
                    </div>
                  </div>
                ))}
                {order.items.length > 3 && (
                  <div className="flex items-center justify-center text-sm text-gray-600">
                    +{order.items.length - 3} more items
                  </div>
                )}
              </div>
            </div>

            <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <div className="text-sm text-gray-600">
                  {order.isPaid ? (
                    <span className="text-green-600 font-medium">Paid</span>
                  ) : (
                    <span className="text-red-600 font-medium">Payment Pending</span>
                  )}
                  {order.trackingNumber && (
                    <span className="ml-4">
                      Tracking: <span className="font-medium">{order.trackingNumber}</span>
                    </span>
                  )}
                </div>

                <div className="flex space-x-3">
                  {order.status === "pending" && (
                    <button
                      onClick={() => {
                        if (window.confirm("Are you sure you want to cancel this order?")) {
                          cancelOrderMutation.mutate(order._id)
                        }
                      }}
                      disabled={cancelOrderMutation.isPending}
                      className="flex items-center text-red-600 hover:text-red-800 text-sm font-medium disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Cancel Order
                    </button>
                  )}
                  <Link
                    to={`/orders/${order._id}`}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
                  >
                    View Order
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {ordersData?.data?.pagination?.totalPages > 1 && (
        <div className="flex justify-center mt-8">
          <nav className="flex items-center space-x-2">
            <button className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
              Previous
            </button>
            <button className="px-3 py-2 text-sm font-medium bg-blue-600 text-white rounded-md">1</button>
            <button className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50">
              Next
            </button>
          </nav>
        </div>
      )}
    </div>
  )
}

export default Orders