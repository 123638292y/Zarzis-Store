"use client"

import { createContext, useContext, useReducer, useEffect } from "react"
import { wishlistAPI } from "../services/api"
import { useAuth } from "./AuthContext"
import toast from "react-hot-toast"

const WishlistContext = createContext()

const initialState = {
  items: [],
  loading: false,
  shareToken: null,
}

const wishlistReducer = (state, action) => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload }
    case "SET_WISHLIST":
      return { ...state, items: action.payload, loading: false }
    case "ADD_ITEM":
      return { ...state, items: [...state.items, action.payload] }
    case "REMOVE_ITEM":
      return { ...state, items: state.items.filter((item) => item.product._id !== action.payload) }
    case "SET_SHARE_TOKEN":
      return { ...state, shareToken: action.payload }
    case "CLEAR_WISHLIST":
      return { ...state, items: [] }
    default:
      return state
  }
}

export const WishlistProvider = ({ children }) => {
  const [state, dispatch] = useReducer(wishlistReducer, initialState)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      loadWishlist()
    } else {
      dispatch({ type: "CLEAR_WISHLIST" })
    }
  }, [isAuthenticated])

  const loadWishlist = async () => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await wishlistAPI.getWishlist()
      dispatch({ type: "SET_WISHLIST", payload: response.data.wishlist.products || [] })
    } catch (error) {
      console.error("Load wishlist error:", error)
      dispatch({ type: "SET_LOADING", payload: false })
    }
  }

  const addToWishlist = async (productId) => {
    try {
      await wishlistAPI.add(productId)
      await loadWishlist()
      toast.success("Added to wishlist!")
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to add to wishlist"
      toast.error(message)
      return { success: false, message }
    }
  }

  const removeFromWishlist = async (productId) => {
    try {
      await wishlistAPI.remove(productId)
      dispatch({ type: "REMOVE_ITEM", payload: productId })
      toast.success("Removed from wishlist!")
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to remove from wishlist"
      toast.error(message)
      return { success: false, message }
    }
  }

  const shareWishlist = async (isPublic) => {
    try {
      const response = await wishlistAPI.share(isPublic)
      dispatch({ type: "SET_SHARE_TOKEN", payload: response.data.shareToken })
      return {
        success: true,
        shareUrl: response.data.shareUrl,
        shareToken: response.data.shareToken,
      }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to share wishlist"
      toast.error(message)
      return { success: false, message }
    }
  }

  const isInWishlist = (productId) => {
    return state.items.some((item) => item.product._id === productId)
  }

  const value = {
    ...state,
    addToWishlist,
    removeFromWishlist,
    shareWishlist,
    isInWishlist,
    loadWishlist,
    totalItems: state.items.length,
  }

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export const useWishlist = () => {
  const context = useContext(WishlistContext)
  if (!context) {
    throw new Error("useWishlist must be used within a WishlistProvider")
  }
  return context
}
