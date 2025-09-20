"use client"
import AdminLayout from "../../components/Layout/AdminLayout"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  Users,
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Eye,
  BarChart3,
  PieChart,
  Activity,
} from "lucide-react"
import { Chart } from "react-chartjs-2"
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js"
import Adminapi from "../../services/adminapi"
import LoadingSpinner from "../../components/UI/LoadingSpinner"

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
)

const AdminDashboard = () => {
  const [dateRange, setDateRange] = useState("7d")

  const { data: stats, isLoading } = useQuery({
    queryKey: ["admin-dashboard", dateRange],
    queryFn: () => Adminapi.get(`/admin/dashboard?range=${dateRange}`),
    staleTime: 5 * 60 * 1000, // Les données restent "fraîches" pendant 5 minutes
    gcTime: 10 * 60 * 1000, // Garde les données en cache pendant 10 minutes
  })

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  const dashboardStats = stats?.data?.stats

  const salesChartData = {
    labels: dashboardStats?.salesChartData?.map((item) => new Date(item._id).toLocaleDateString()) || [],
    datasets: [
      {
        label: "Sales ($)",
        data: dashboardStats?.salesChartData?.map((item) => item.sales) || [],
        borderColor: "rgb(59, 130, 246)",
        backgroundColor: "rgba(59, 130, 246, 0.1)",
        tension: 0.4,
      },
      {
        label: "Orders",
        data: dashboardStats?.salesChartData?.map((item) => item.orders) || [],
        borderColor: "rgb(16, 185, 129)",
        backgroundColor: "rgba(16, 185, 129, 0.1)",
        tension: 0.4,
        yAxisID: "y1",
      },
    ],
  }

  const salesChartOptions = {
    responsive: true,
    interaction: {
      mode: "index",
      intersect: false,
    },
    scales: {
      y: {
        type: "linear",
        display: true,
        position: "left",
      },
      y1: {
        type: "linear",
        display: true,
        position: "right",
        grid: {
          drawOnChartArea: false,
        },
      },
    },
    plugins: {
      legend: {
        position: "top",
      },
      title: {
        display: true,
        text: "Sales & Orders Trend",
      },
    },
  }

  const orderStatusData = {
    labels: dashboardStats?.orderStatusStats?.map((item) => item._id.charAt(0).toUpperCase() + item._id.slice(1)) || [],
    datasets: [
      {
        data: dashboardStats?.orderStatusStats?.map((item) => item.count) || [],
        backgroundColor: ["#3B82F6", "#F59E0B", "#10B981", "#059669", "#EF4444"],
        borderWidth: 2,
        borderColor: "#fff",
      },
    ],
  }

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
      },
    },
  }

  const topProductsData = {
    labels: dashboardStats?.topProducts?.map((item) => item.name) || [],
    datasets: [
      {
        label: "Units Sold",
        data: dashboardStats?.topProducts?.map((item) => item.totalSold) || [],
        backgroundColor: "rgba(59, 130, 246, 0.8)",
        borderColor: "rgb(59, 130, 246)",
        borderWidth: 1,
      },
    ],
  }

  const barOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  }

  const StatCard = ({ title, value, change, icon: Icon, color = "blue" }) => {
    const isPositive = change >= 0
    const colorClasses = {
      blue: "bg-blue-500",
      green: "bg-green-500",
      yellow: "bg-yellow-500",
      purple: "bg-purple-500",
    }

    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-3xl font-bold text-gray-900">{value}</p>
            <div className="flex items-center mt-2">
              {isPositive ? (
                <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500 mr-1" />
              )}
              <span className={`text-sm font-medium ${isPositive ? "text-green-600" : "text-red-600"}`}>
                {Math.abs(change).toFixed(1)}%
              </span>
              <span className="text-sm text-gray-500 ml-1">vs last month</span>
            </div>
          </div>
          <div className={`p-3 rounded-full ${colorClasses[color]}`}>
            <Icon className="h-6 w-6 text-white" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">

      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
              <p className="text-gray-600 mt-1">Welcome back! Here's what's happening with your store.</p>
            </div>
            <div className="flex items-center space-x-4">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Total Revenue"
            value={`$${dashboardStats?.totals?.revenue?.toLocaleString() || 0}`}
            change={dashboardStats?.growth?.revenue || 0}
            icon={DollarSign}
            color="green"
          />
          <StatCard
            title="Total Orders"
            value={dashboardStats?.totals?.orders?.toLocaleString() || 0}
            change={dashboardStats?.growth?.orders || 0}
            icon={ShoppingCart}
            color="blue"
          />
          <StatCard
            title="Total Users"
            value={dashboardStats?.totals?.users?.toLocaleString() || 0}
            change={dashboardStats?.growth?.users || 0}
            icon={Users}
            color="purple"
          />
          <StatCard
            title="Total Products"
            value={dashboardStats?.totals?.products?.toLocaleString() || 0}
            change={0}
            icon={Package}
            color="yellow"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Sales Overview</h3>
              <BarChart3 className="h-5 w-5 text-gray-500" />
            </div>
            <div className="h-80">
              <Chart type="line" data={salesChartData} options={salesChartOptions} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Order Status</h3>
              <PieChart className="h-5 w-5 text-gray-500" />
            </div>
            <div className="h-80 flex items-center justify-center">
              <Chart type="doughnut" data={orderStatusData} options={doughnutOptions} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Top Selling Products</h3>
              <Activity className="h-5 w-5 text-gray-500" />
            </div>
            <div className="h-80">
              <Chart type="bar" data={topProductsData} options={barOptions} />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">Recent Orders</h3>
              <Eye className="h-5 w-5 text-gray-500" />
            </div>
            <div className="space-y-4">
              {dashboardStats?.recentOrders?.map((order) => (
                <div key={order._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">#{order.orderNumber}</p>
                    <p className="text-sm text-gray-600">{order.user?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">${order.totalPrice}</p>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        order.status === "delivered"
                          ? "bg-green-100 text-green-800"
                          : order.status === "shipped"
                            ? "bg-blue-100 text-blue-800"
                            : order.status === "processing"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )

}

export default AdminDashboard