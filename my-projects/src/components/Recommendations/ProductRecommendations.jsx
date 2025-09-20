

import { useQuery } from "react-query"
import { recommendationAPI } from "../../services/api"
import { Link } from "react-router-dom"
import { Star, ShoppingCart } from "lucide-react"
import { useCart } from "../../contexts/CartContext"
import WishlistButton from "../Wishlist/WishlistButton"
import toast from "react-hot-toast"

const ProductRecommendations = ({ title = "Recommended for You", limit = 8 }) => {
  const { addToCart } = useCart()

  const { data: recommendations, isLoading } = useQuery(
    ["recommendations", limit],
    () => recommendationAPI.getRecommendations({ limit }),
    {
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  )

  const handleAddToCart = async (productId) => {
    const result = await addToCart(productId, 1)
    if (result.success) {
      toast.success("Added to cart!")
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-lg h-64 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const products = recommendations?.data?.recommendations || []

  if (products.length === 0) {
    return null
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((product) => (
          <div
            key={product._id}
            className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
          >
            <div className="relative">
              <Link to={`/products/${product._id}`}>
                <img
                  src={product.images?.[0]?.url || "/placeholder.svg?height=200&width=200"}
                  alt={product.name}
                  className="w-full h-48 object-cover"
                />
              </Link>
              <div className="absolute top-2 right-2">
                <WishlistButton productId={product._id} />
              </div>
            </div>

            <div className="p-4">
              <Link to={`/products/${product._id}`}>
                <h3 className="font-semibold text-gray-900 mb-2 hover:text-blue-600 transition-colors line-clamp-2">
                  {product.name}
                </h3>
              </Link>

              <div className="flex items-center mb-2">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(product.averageRating) ? "text-yellow-400 fill-current" : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600 ml-2">({product.reviewCount})</span>
              </div>

              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-bold text-gray-900">${product.price}</span>
                {product.stock === 0 && <span className="text-red-600 text-sm">Out of stock</span>}
              </div>

              <button
                onClick={() => handleAddToCart(product._id)}
                disabled={product.stock === 0}
                className="w-full bg-blue-600 text-white px-3 py-2 rounded text-sm hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-1"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Add to Cart</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ProductRecommendations
