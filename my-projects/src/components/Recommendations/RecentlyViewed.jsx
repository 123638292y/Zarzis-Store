

import { useQuery } from "react-query"
import { recommendationAPI } from "../../services/api"
import { Link } from "react-router-dom"
import { Clock, Star } from "lucide-react"

const RecentlyViewed = ({ limit = 6 }) => {
  const { data: recentlyViewed, isLoading } = useQuery(
    ["recentlyViewed", limit],
    () => recommendationAPI.getRecentlyViewed({ limit }),
    {
      staleTime: 2 * 60 * 1000, // 2 minutes
    },
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-gray-900 flex items-center">
          <Clock className="h-5 w-5 mr-2" />
          Recently Viewed
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-gray-200 rounded-lg h-32 animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const products = recentlyViewed?.data?.products || []

  if (products.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold text-gray-900 flex items-center">
        <Clock className="h-5 w-5 mr-2" />
        Recently Viewed
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {products.map((product) => (
          <Link
            key={product._id}
            to={`/products/${product._id}`}
            className="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-shadow"
          >
            <img
              src={product.images?.[0]?.url || "/placeholder.svg?height=120&width=120"}
              alt={product.name}
              className="w-full h-24 object-cover"
            />
            <div className="p-2">
              <h3 className="text-sm font-medium text-gray-900 line-clamp-2 mb-1">{product.name}</h3>
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-gray-900">${product.price}</span>
                <div className="flex items-center">
                  <Star className="h-3 w-3 text-yellow-400 fill-current" />
                  <span className="text-xs text-gray-600 ml-1">{product.averageRating}</span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default RecentlyViewed
