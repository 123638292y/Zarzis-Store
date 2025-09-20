import { Link } from "react-router-dom"
import { Star, ShoppingCart, Eye, Heart } from "lucide-react"
import { useCart } from "../../contexts/CartContext"
import { useAuth } from "../../contexts/AuthContext"
import { useWishlist } from "../../contexts/WishlistContext"
import { Badge } from "../components/ui/badge"
import { Button } from "../components/ui/button"
import toast from "react-hot-toast"

const ProductCard = ({ product, viewMode = "grid", className = "" }) => {
  const { addToCart } = useCart()
  const { isAuthenticated } = useAuth()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()

  const handleAddToCart = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAuthenticated) {
      toast.error("Please log in to add items to cart")
      return
    }

    if (product.stock === 0) {
      toast.error("Product is out of stock")
      return
    }

    try {
      await addToCart(product._id, 1)
      toast.success(`${product.name} added to cart!`)
    } catch (error) {
      toast.error("Failed to add to cart")
    }
  }

  const handleToggleWishlist = async (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!isAuthenticated) {
      toast.error("Please log in to manage your wishlist")
      return
    }

    try {
      if (isInWishlist(product._id)) {
        await removeFromWishlist(product._id)
        toast.success("Removed from wishlist")
      } else {
        await addToWishlist(product._id)
        toast.success("Added to wishlist")
      }
    } catch (error) {
      // Toast errors are handled inside context functions
    }
  }

  const renderStars = (rating) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`h-4 w-4 ${index < Math.floor(rating) ? "text-yellow-400 fill-current" : "text-gray-300"}`}
      />
    ))
  }

  const getDiscountPercentage = () => {
    if (product.originalPrice && product.originalPrice > product.price) {
      return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    }
    return 0
  }

  const isWishlisted = isInWishlist(product._id)

  if (viewMode === "list") {
    return (
      <div className={`bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow ${className}`}>
        <div className="flex items-center space-x-6">
          {/* Product Image */}
          <div className="flex-shrink-0 relative">
            <Link to={`/product/${product._id}`}>
              <img
                src={product.images?.[0]?.trim() || "/placeholder.svg?height=120&width=120"}
                alt={product.name}
                className="w-24 h-24 object-cover rounded-md"
              />
            </Link>
            {getDiscountPercentage() > 0 && (
              <Badge className="absolute -top-2 -left-2 bg-red-500 text-white">
                -{getDiscountPercentage()}%
              </Badge>
            )}
          </div>

          {/* Product Info */}
          <div className="flex-1 min-w-0">
            <Link
              to={`/product/${product._id}`}
              className="text-lg font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-2"
            >
              {product.name}
            </Link>

            <p className="text-gray-600 text-sm mt-1 line-clamp-2">{product.description}</p>

            <div className="flex items-center mt-2 space-x-4">
              <div className="flex items-center">
                {renderStars(product.averageRating || 0)}
                <span className="ml-1 text-sm text-gray-600">({product.reviewCount || 0})</span>
              </div>

              {product.brand && (
                <Link to={`/brand/${product.brand._id}`} className="text-sm text-blue-600 hover:text-blue-800">
                  {product.brand.name}
                </Link>
              )}
            </div>

            <div className="flex items-center mt-2 space-x-2">
              <Badge variant={product.stock > 0 ? "success" : "destructive"}>
                {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
              </Badge>

              {product.isFeatured && <Badge variant="secondary">Featured</Badge>}
              {product.isNew && <Badge className="bg-green-500">New</Badge>}
            </div>
          </div>

          {/* Price and Actions */}
          <div className="flex-shrink-0 text-right">
            <div className="mb-4">
              <div className="text-2xl font-bold text-gray-900">${product.price}</div>
              {product.originalPrice && product.originalPrice > product.price && (
                <div className="text-sm text-gray-500 line-through">${product.originalPrice}</div>
              )}
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant={isWishlisted ? "destructive" : "outline"}
                size="sm"
                onClick={handleToggleWishlist}
                className="flex items-center space-x-1"
              >
                <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
                <span>{isWishlisted ? "Remove" : "Wishlist"}</span>
              </Button>

              <Button variant="outline" size="sm" asChild>
                <Link to={`/product/${product._id}`}>
                  <Eye className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                size="sm"
                className="flex items-center space-x-2"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>Add to Cart</span>
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Grid View
  return (
    <div
      className={`bg-white rounded-lg shadow-sm overflow-hidden group hover:shadow-md transition-shadow ${className}`}
    >
      {/* Product Image */}
      <div className="relative">
        <Link to={`/products/${product._id}`}>
          <img
            src={product.images?.[0]?.trim() || "/placeholder.svg?height=200&width=200"}
            alt={product.name}
            className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {/* Discount Badge */}
        {getDiscountPercentage() > 0 && (
          <Badge className="absolute top-2 left-2 bg-red-500 text-white">
            -{getDiscountPercentage()}%
          </Badge>
        )}

        {/* Status Badges */}
        <div className="absolute top-2 right-2 flex flex-col space-y-1">
          {product.isFeatured && (
            <Badge variant="secondary" className="text-xs">
              Featured
            </Badge>
          )}
          {product.isNew && (
            <Badge className="bg-green-500 text-xs">New</Badge>
          )}
        </div>

        {/* Wishlist Button (Heart) */}
        <div className="absolute bottom-2 right-2">
          <Button
            variant={isWishlisted ? "destructive" : "secondary"}
            size="sm"
            onClick={handleToggleWishlist}
            className="flex items-center space-x-1"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
          </Button>
        </div>

        {/* Quick Actions Overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
          <div className="flex space-x-2">
            <Button variant="secondary" size="sm" asChild>
              <Link to={`/product/${product._id}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4">
        <div className="mb-2">
          {product.brand && (
            <Link to={`/brand/${product.brand._id}`} className="text-xs text-blue-600 hover:text-blue-800 font-medium">
              {product.brand.name}
            </Link>
          )}
        </div>

        <Link
          to={`/product/${product._id}`}
          className="text-lg font-semibold text-gray-900 hover:text-blue-600 transition-colors line-clamp-2 mb-2"
        >
          {product.name}
        </Link>

        {/* Rating */}
        <div className="flex items-center mb-3">
          {renderStars(product.averageRating || 0)}
          <span className="ml-1 text-sm text-gray-600">({product.reviewCount || 0})</span>
        </div>

        {/* Price */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <span className="text-xl font-bold text-gray-900">${product.price}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="ml-2 text-sm text-gray-500 line-through">${product.originalPrice}</span>
            )}
          </div>

          <Badge variant={product.stock > 0 ? "success" : "destructive"} className="text-xs">
            {product.stock > 0 ? "In Stock" : "Out of Stock"}
          </Badge>
        </div>

        {/* Add to Cart Button */}
        <Button
          onClick={handleAddToCart}
          disabled={product.stock === 0}
          className="w-full flex items-center justify-center space-x-2"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>{product.stock === 0 ? "Out of Stock" : "Add to Cart"}</span>
        </Button>

        {/* Low Stock Warning */}
        {product.stock > 0 && product.stock <= 5 && (
          <p className="text-orange-600 text-xs mt-2 text-center">Only {product.stock} left!</p>
        )}
      </div>
    </div>
  )
}

export default ProductCard