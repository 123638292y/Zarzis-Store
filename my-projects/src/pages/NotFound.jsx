"use client"

import { Link } from "react-router-dom"
import { Home, ArrowLeft, Search, ShoppingBag } from "lucide-react"
import { Button } from "../components/components/ui/button"

const NotFound = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg w-full text-center">
        {/* 404 Illustration */}
        <div className="mb-8">
          <div className="relative">
            <h1 className="text-9xl font-bold text-blue-200 select-none">404</h1>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 bg-blue-600 rounded-full flex items-center justify-center">
                <Search className="w-12 h-12 text-white" />
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Oops! Page not found</h2>
          <p className="text-lg text-gray-600 mb-2">The page you're looking for doesn't exist or has been moved.</p>
          <p className="text-gray-500">Don't worry, it happens to the best of us. Let's get you back on track!</p>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4 sm:space-y-0 sm:space-x-4 sm:flex sm:justify-center">
          <Button asChild className="w-full sm:w-auto">
            <Link to="/">
              <Home className="w-4 h-4 mr-2" />
              Go Home
            </Link>
          </Button>

          <Button variant="outline" asChild className="w-full sm:w-auto bg-transparent">
            <Link to="/products">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Browse Products
            </Link>
          </Button>

          <Button variant="ghost" onClick={() => window.history.back()} className="w-full sm:w-auto">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go Back
          </Button>
        </div>

        {/* Helpful Links */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Popular Pages</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <Link to="/products" className="text-blue-600 hover:text-blue-800 hover:underline">
              All Products
            </Link>
            <Link to="/categories" className="text-blue-600 hover:text-blue-800 hover:underline">
              Categories
            </Link>
            <Link to="/deals" className="text-blue-600 hover:text-blue-800 hover:underline">
              Special Deals
            </Link>
            <Link to="/contact" className="text-blue-600 hover:text-blue-800 hover:underline">
              Contact Us
            </Link>
          </div>
        </div>

        {/* Search Suggestion */}
        <div className="mt-8 p-4 bg-white rounded-lg shadow-sm">
          <p className="text-sm text-gray-600 mb-3">Looking for something specific?</p>
          <div className="flex">
            <input
              type="text"
              placeholder="Search products..."
              className="flex-1 px-3 py-2 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              onKeyPress={(e) => {
                if (e.key === "Enter" && e.target.value.trim()) {
                  window.location.href = `/search?q=${encodeURIComponent(e.target.value.trim())}`
                }
              }}
            />
            <Button
              className="rounded-l-none"
              onClick={(e) => {
                const input = e.target.previousElementSibling
                if (input.value.trim()) {
                  window.location.href = `/search?q=${encodeURIComponent(input.value.trim())}`
                }
              }}
            >
              <Search className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-xs text-gray-500">
          <p>Error Code: 404 | Page Not Found</p>
          <p className="mt-1">
            If you believe this is an error, please{" "}
            <Link to="/contact" className="text-blue-600 hover:text-blue-800 underline">
              contact our support team
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default NotFound
