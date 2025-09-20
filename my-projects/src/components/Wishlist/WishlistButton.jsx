

import { useState } from "react"
import { Heart } from "lucide-react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-hot-toast"
import { useAuth } from "../../contexts/AuthContext"
import { useWishlist } from "../../contexts/WishlistContext"
import { wishlistAPI } from "../../services/api"

const WishlistButton = ({ product, size = "md", showText = false, className = "", variant = "default" }) => {
  const { user } = useAuth()
  const { isInWishlist, addToWishlist, removeFromWishlist } = useWishlist()
  const queryClient = useQueryClient()
  const [isHovered, setIsHovered] = useState(false)

  const isWishlisted = isInWishlist(product._id)

  // Wishlist mutation
  const wishlistMutation = useMutation(
    async () => {
      if (isWishlisted) {
        await wishlistAPI.remove(product._id)
        removeFromWishlist(product._id)
        return { action: "removed" }
      } else {
        await wishlistAPI.add(product._id)
        addToWishlist(product)
        return { action: "added" }
      }
    },
    {
      onSuccess: ({ action }) => {
        queryClient.invalidateQueries(["wishlist"])
        toast.success(action === "added" ? "Added to wishlist!" : "Removed from wishlist!")
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Something went wrong")
      },
    },
  )

  const handleClick = (e) => {
    e.preventDefault()
    e.stopPropagation()

    if (!user) {
      toast.error("Please log in to add items to your wishlist")
      return
    }

    wishlistMutation.mutate()
  }

  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
    xl: "h-8 w-8",
  }

  const buttonSizeClasses = {
    sm: "p-1",
    md: "p-2",
    lg: "p-3",
    xl: "p-4",
  }

  const getButtonClasses = () => {
    const baseClasses = `
      inline-flex items-center justify-center rounded-full transition-all duration-200 
      ${buttonSizeClasses[size]} ${className}
    `

    switch (variant) {
      case "ghost":
        return `${baseClasses} text-gray-400 hover:text-red-500 hover:bg-red-50`

      case "solid":
        return `${baseClasses} ${
          isWishlisted
            ? "bg-red-500 text-white hover:bg-red-600"
            : "bg-gray-100 text-gray-400 hover:bg-red-50 hover:text-red-500"
        }`

      case "outline":
        return `${baseClasses} border-2 ${
          isWishlisted
            ? "border-red-500 text-red-500 bg-red-50"
            : "border-gray-300 text-gray-400 hover:border-red-500 hover:text-red-500 hover:bg-red-50"
        }`

      default:
        return `${baseClasses} ${isWishlisted ? "text-red-500" : "text-gray-400 hover:text-red-500"}`
    }
  }

  const getHeartClasses = () => {
    return `${sizeClasses[size]} transition-all duration-200 ${isWishlisted || isHovered ? "fill-current" : ""}`
  }

  return (
    <button
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      disabled={wishlistMutation.isLoading}
      className={getButtonClasses()}
      title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
      aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
    >
      <Heart className={getHeartClasses()} />

      {showText && <span className="ml-2 text-sm font-medium">{isWishlisted ? "Wishlisted" : "Add to Wishlist"}</span>}

      {wishlistMutation.isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-75 rounded-full">
          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
        </div>
      )}
    </button>
  )
}

// Specialized wishlist button variants
export const WishlistIconButton = ({ product, ...props }) => (
  <WishlistButton product={product} variant="ghost" {...props} />
)

export const WishlistSolidButton = ({ product, ...props }) => (
  <WishlistButton product={product} variant="solid" showText {...props} />
)

export const WishlistOutlineButton = ({ product, ...props }) => (
  <WishlistButton product={product} variant="outline" showText {...props} />
)

// Wishlist counter component
export const WishlistCounter = ({ className = "" }) => {
  const { wishlistItems } = useWishlist()

  if (wishlistItems.length === 0) return null

  return (
    <span
      className={`
      absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full 
      h-5 w-5 flex items-center justify-center font-medium ${className}
    `}
    >
      {wishlistItems.length > 99 ? "99+" : wishlistItems.length}
    </span>
  )
}

export default WishlistButton
