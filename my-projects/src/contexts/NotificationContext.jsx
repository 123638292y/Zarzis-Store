"use client"

import { createContext, useContext, useReducer, useEffect } from "react"
import { notificationAPI } from "../services/api"
import { useAuth } from "./AuthContext"

const NotificationContext = createContext()

const initialState = {
  notifications: [],
  unreadCount: 0,
  loading: false,
}

const notificationReducer = (state, action) => {
  switch (action.type) {
    case "SET_LOADING":
      return { ...state, loading: action.payload }
    case "SET_NOTIFICATIONS":
      return {
        ...state,
        notifications: action.payload.notifications,
        unreadCount: action.payload.unreadCount,
        loading: false,
      }
    case "MARK_AS_READ":
      return {
        ...state,
        notifications: state.notifications.map((notif) =>
          notif._id === action.payload ? { ...notif, isRead: true } : notif,
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }
    case "MARK_ALL_AS_READ":
      return {
        ...state,
        notifications: state.notifications.map((notif) => ({ ...notif, isRead: true })),
        unreadCount: 0,
      }
    case "ADD_NOTIFICATION":
      return {
        ...state,
        notifications: [action.payload, ...state.notifications],
        unreadCount: state.unreadCount + 1,
      }
    default:
      return state
  }
}

export const NotificationProvider = ({ children }) => {
  const [state, dispatch] = useReducer(notificationReducer, initialState)
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    if (isAuthenticated) {
      loadNotifications()
      // Set up real-time notifications if needed
      setupWebSocket()
    }
  }, [isAuthenticated])

  const loadNotifications = async () => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await notificationAPI.getNotifications()
      dispatch({
        type: "SET_NOTIFICATIONS",
        payload: {
          notifications: response.data.notifications,
          unreadCount: response.data.pagination.unreadCount,
        },
      })
    } catch (error) {
      console.error("Load notifications error:", error)
      dispatch({ type: "SET_LOADING", payload: false })
    }
  }

  const markAsRead = async (notificationId) => {
    try {
      await notificationAPI.markAsRead(notificationId)
      dispatch({ type: "MARK_AS_READ", payload: notificationId })
    } catch (error) {
      console.error("Mark as read error:", error)
    }
  }

  const markAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead()
      dispatch({ type: "MARK_ALL_AS_READ" })
    } catch (error) {
      console.error("Mark all as read error:", error)
    }
  }

  const setupWebSocket = () => {
    // WebSocket setup for real-time notifications
    if (typeof window !== "undefined" && "WebSocket" in window) {
      const ws = new WebSocket(`${process.env.REACT_APP_WS_URL}/notifications`)

      ws.onmessage = (event) => {
        const notification = JSON.parse(event.data)
        dispatch({ type: "ADD_NOTIFICATION", payload: notification })
      }

      return () => ws.close()
    }
  }

  const value = {
    ...state,
    loadNotifications,
    markAsRead,
    markAllAsRead,
  }

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>
}

export const useNotifications = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationProvider")
  }
  return context
}
