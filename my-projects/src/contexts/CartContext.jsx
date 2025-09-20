"use client"

import { createContext, useContext, useReducer, useEffect } from "react"
import { cartAPI } from "../services/api"
import { useAuth } from "./AuthContext"
import toast from "react-hot-toast"

const CartContext = createContext()

const initialState = {
  items: [],
  totalAmount: 0,
  totalItems: 0,
  loading: false,
}

const cartReducer = (state, action) => {
  switch (action.type) {
    case "SET_LOADING":
      return {
        ...state,
        loading: action.payload,
      }
    case "LOAD_CART":
      return {
        ...state,
        items: action.payload.items || [],
        totalAmount: action.payload.totalAmount || 0,
        totalItems: action.payload.totalItems || 0,
        loading: false,
      }
    case "ADD_TO_CART":
    case "UPDATE_CART":
      return {
        ...state,
        items: action.payload.items || [],
        totalAmount: action.payload.totalAmount || 0,
        totalItems: action.payload.totalItems || 0,
      }
    case "CLEAR_CART":
      return {
        ...state,
        items: [],
        totalAmount: 0,
        totalItems: 0,
      }
    case "CART_ERROR":
      return {
        ...state,
        loading: false,
      }
    default:
      return state
  }
}

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, initialState)
  const { isAuthenticated, user } = useAuth()

  // Load cart when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      loadCart()
    } else {
      dispatch({ type: "CLEAR_CART" })
    }
  }, [isAuthenticated, user])

  const loadCart = async () => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await cartAPI.getCart()
      dispatch({ type: "LOAD_CART", payload: response.data.cart })
    } catch (error) {
      console.error("Load cart error:", error)
      dispatch({ type: "CART_ERROR" })
    }
  }

  const addToCart = async (productId, quantity = 1) => {
    try {
      const response = await cartAPI.addItem({ productId, quantity })
      dispatch({ type: "ADD_TO_CART", payload: response.data.cart })
      toast.success("Item added to cart!")
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to add item to cart"
      toast.error(message)
      return { success: false, message }
    }
  }

  const updateCartItem = async (itemId, quantity) => {
    try {
      const response = await cartAPI.updateItem(itemId, { quantity })
      dispatch({ type: "UPDATE_CART", payload: response.data.cart })
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to update cart item"
      toast.error(message)
      return { success: false, message }
    }
  }

  const removeFromCart = async (itemId) => {
    try {
      const response = await cartAPI.removeItem(itemId)
      dispatch({ type: "UPDATE_CART", payload: response.data.cart })
      toast.success("Item removed from cart")
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to remove item from cart"
      toast.error(message)
      return { success: false, message }
    }
  }

  const clearCart = async () => {
    try {
      await cartAPI.clear()
      dispatch({ type: "CLEAR_CART" })
      toast.success("Cart cleared")
      return { success: true }
    } catch (error) {
      const message = error.response?.data?.message || "Failed to clear cart"
      toast.error(message)
      return { success: false, message }
    }
  }

  const value = {
    ...state,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    loadCart,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error("useCart must be used within a CartProvider")
  }
  return context
}
