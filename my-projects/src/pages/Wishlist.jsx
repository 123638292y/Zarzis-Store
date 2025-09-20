"use client"

import { useState, useEffect } from "react" // ✅ Ajoutez useEffect
import { Link } from "react-router-dom"
import { useWishlist } from "../contexts/WishlistContext"
import { useCart } from "../contexts/CartContext"
import { Heart, ShoppingCart, Share2, Trash2, Star } from "lucide-react"
import LoadingSpinner from "../components/UI/LoadingSpinner"
import WishlistButton from "../components/Wishlist/WishlistButton"
import toast from "react-hot-toast"

const Wishlist = () => {
  const [shareModalOpen, setShareModalOpen] = useState(false)
  const { items, loading, loadWishlist, shareWishlist, removeFromWishlist } = useWishlist() // ✅ Destructurez loadWishlist
  const { addToCart } = useCart()

  

  const handleAddToCart = async (productId) => {
    const result = await addToCart(productId, 1)
    if (result.success) {
      toast.success("Added to cart!")
    }
  }

  const handleShare = async (isPublic) => {
    const result = await shareWishlist(isPublic)
    if (result.success && result.shareUrl) {
      navigator.clipboard.writeText(result.shareUrl)
      toast.success("Share link copied to clipboard!")
      setShareModalOpen(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="large" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Wishlist</h1>
        {items.length > 0 && (
          <button
            onClick={() => setShareModalOpen(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Share2 className="h-4 w-4" />
            <span>Share Wishlist</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="text-center py-16">
          <Heart className="mx-auto h-16 w-16 text-gray-400 mb-4" />
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Your wishlist is empty</h2>
          <p className="text-gray-600 mb-8">Save items you love to your wishlist and shop them later.</p>
          <Link
            to="/products"
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((item) => (
            <div
              key={item.product._id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="relative">
                <Link to={`/products/${item.product._id}`}>
                  <img
                    src={item.product.images?.[0]?.trim() || "/placeholder.svg?height=200&width=200"}
                    alt={item.product.name}
                    className="w-full h-48 object-cover"
                  />
                </Link>
                <div className="absolute top-2 right-2">
                  {/* ✅ CORRECTION : passer 'product', pas 'productId' */}
                  <WishlistButton product={item.product} />
                </div>
              </div>

              <div className="p-4">
                <Link to={`/products/${item.product._id}`}>
                  <h3 className="font-semibold text-gray-900 mb-2 hover:text-blue-600 transition-colors line-clamp-2">
                    {item.product.name}
                  </h3>
                </Link>

                <div className="flex items-center mb-2">
                  <div className="flex items-center">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < Math.floor(item.product.averageRating) ? "text-yellow-400 fill-current" : "text-gray-300"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm text-gray-600 ml-2">({item.product.reviewCount})</span>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <span className="text-lg font-bold text-gray-900">${item.product.price}</span>
                  {item.product.stock === 0 && <span className="text-red-600 text-sm">Out of stock</span>}
                </div>

                <div className="flex space-x-2">
                  <button
                    onClick={() => handleAddToCart(item.product._id)}
                    disabled={item.product.stock === 0}
                    className="flex-1 bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    <span>Add to Cart</span>
                  </button>

                  <button
                    onClick={() => removeFromWishlist(item.product._id)}
                    className="p-2 border border-gray-300 rounded text-gray-600 hover:bg-gray-50 transition-colors"
                    title="Remove from wishlist"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <p className="text-xs text-gray-500 mt-2">Added {new Date(item.addedAt).toLocaleDateString()}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Share Modal */}
      {shareModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Share Your Wishlist</h3>
            <p className="text-gray-600 mb-6">Make your wishlist public so others can see your favorite items.</p>
            <div className="flex space-x-4">
              <button
                onClick={() => handleShare(true)}
                className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Create Share Link
              </button>
              <button
                onClick={() => setShareModalOpen(false)}
                className="flex-1 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Wishlist