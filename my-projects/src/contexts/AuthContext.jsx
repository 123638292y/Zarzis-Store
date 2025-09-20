"use client"

import { createContext, useContext, useReducer, useEffect } from "react"
import { authAPI } from "../services/api"
import toast from "react-hot-toast"

const AuthContext = createContext()

const initialState = {
  user: null,
  admin: null,
  token: null,
  isAuthenticated: false,
  isAdmin: false,
  loading: true,
}

const authReducer = (state, action) => {
  switch (action.type) {
    case "LOGIN_SUCCESS":
      return {
        ...state,
        user: action.payload.user,
        admin: null,
        token: action.payload.token,
        isAuthenticated: true,
        isAdmin: false,
        loading: false,
      }
    case "ADMIN_LOGIN_SUCCESS":
      return {
        ...state,
        user: null,
        admin: {
          ...action.payload.admin,
          role: action.payload.admin.role || "admin", // s'assurer que le rôle est présent
        },
        token: action.payload.token,
        isAuthenticated: true,
        isAdmin: true,
        loading: false,
      }
    case "LOGOUT":
      return {
        ...state,
        user: null,
        admin: null,
        token: null,
        isAuthenticated: false,
        isAdmin: false,
        loading: false,
      }
    case "LOAD_USER":
      return {
        ...state,
        user: action.payload.user,
        admin: null,
        token: action.payload.token,
        isAuthenticated: true,
        isAdmin: false,
        loading: false,
      }
    case "LOAD_ADMIN":
      return {
        ...state,
        user: null,
        admin: {
          ...action.payload.admin,
          role: action.payload.admin.role || "admin",
        },
        token: action.payload.token,
        isAuthenticated: true,
        isAdmin: true,
        loading: false,
      }
    case "AUTH_ERROR":
      return {
        ...state,
        user: null,
        admin: null,
        token: null,
        isAuthenticated: false,
        isAdmin: false,
        loading: false,
      }
    case "SET_LOADING":
      return {
        ...state,
        loading: action.payload,
      }
    default:
      return state
  }
}

export const AuthProvider = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState)

  // Sauvegarde sélective des tokens
  useEffect(() => {
    if (state.isAuthenticated && state.isAdmin && state.token) {
      localStorage.setItem("adminToken", state.token)
    } else if (state.isAuthenticated && !state.isAdmin && state.token) {
      localStorage.setItem("userToken", state.token)
    } else {
      localStorage.removeItem("userToken")
      localStorage.removeItem("adminToken")
    }
  }, [state.isAuthenticated, state.isAdmin, state.token])

  // Chargement depuis le bon token
  useEffect(() => {
    const loadUserFromStorage = async () => {
      const adminToken = localStorage.getItem("adminToken")
      const userToken = localStorage.getItem("userToken")

      if (adminToken) {
        try {
          const response = await authAPI.getAdminProfile()
          const admin = response.data.admin
          dispatch({
            type: "LOAD_ADMIN",
            payload: { admin, token: adminToken },
          })
        } catch (error) {
          console.error("Échec du chargement de l'admin:", error)
          localStorage.removeItem("adminToken")
          dispatch({ type: "AUTH_ERROR" })
        }
      } else if (userToken) {
        try {
          const response = await authAPI.getMe()
          const user = response.data.user
          dispatch({
            type: "LOAD_USER",
            payload: { user, token: userToken },
          })
        } catch (error) {
          console.error("Échec du chargement de l'utilisateur:", error)
          localStorage.removeItem("userToken")
          dispatch({ type: "AUTH_ERROR" })
        }
      } else {
        dispatch({ type: "SET_LOADING", payload: false })
      }
    }

    loadUserFromStorage()
  }, [])



 useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search)
    const token = urlParams.get("token")
    const id = urlParams.get("id")
    const name = urlParams.get("name")
    const email = urlParams.get("email")
    const avatar = urlParams.get("avatar")
    const role = urlParams.get("role")

    if (token && id) { // Vérifier au moins token et id
      console.log("🔐 Token et UserID reçus dans l'URL après OAuth")

      // Nettoyer l'URL
      window.history.replaceState({}, document.title, window.location.pathname)

      const userProfile = {
        _id: id,
        name: name ? decodeURIComponent(name) : 'Utilisateur OAuth',
        email: email ? decodeURIComponent(email) : '',
        avatar: avatar ? decodeURIComponent(avatar) : '',
        role: role ? decodeURIComponent(role) : 'client', // Définir un rôle par défaut si non fourni
        authProvider: "oauth", // Indiquer que c'est une auth OAuth
      }

      // Déterminer si l'utilisateur est un admin via le rôle
      const isAdmin = userProfile.role === 'admin'; // Adapter si vous avez d'autres rôles admin

      // Stocker le bon token et dispatch l'action appropriée
      if (isAdmin) {
        localStorage.setItem("adminToken", token)
        localStorage.removeItem("userToken")
        dispatch({
          type: "ADMIN_LOGIN_SUCCESS",
          payload: { admin: userProfile, token },
        })
      } else {
        localStorage.setItem("userToken", token)
        localStorage.removeItem("adminToken")
        dispatch({
          type: "LOGIN_SUCCESS",
          payload: { user: userProfile, token },
        })
      }

      toast.success("Connexion réussie via OAuth !");

    } else if (urlParams.get("error")) {
        // Gérer les erreurs de redirection si l'URL contient un paramètre 'error'
        const errorMessage = urlParams.get("error");
        console.error("Erreur OAuth dans l'URL:", errorMessage);
        toast.error(`Erreur de connexion OAuth: ${errorMessage}`);
        window.history.replaceState({}, document.title, window.location.pathname); // Nettoyer l'URL
    }

  }, []); // Dépendances vides pour n'exécuter qu'au montage



  const login = async (email, password) => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await authAPI.login({ email, password })
      const { user, token } = response.data
      dispatch({
        type: "LOGIN_SUCCESS",
        payload: { user, token },
      })
      return { success: true }
    } catch (error) {
      dispatch({ type: "AUTH_ERROR" })
      toast.error(error.message || "Login failed")
      return { success: false, message: error.message }
    }
  }

  const adminLogin = async (email, password) => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await authAPI.adminLogin({ email, password })
      const { admin, token } = response.data
      dispatch({
        type: "ADMIN_LOGIN_SUCCESS",
        payload: { admin, token },
      })
      return { success: true }
    } catch (error) {
      dispatch({ type: "AUTH_ERROR" })
      toast.error(error.message || "Admin login failed")
      return { success: false, message: error.message }
    }
  }

  const register = async (userData) => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await authAPI.register(userData)
      const { user, token } = response.data
      dispatch({
        type: "LOGIN_SUCCESS",
        payload: { user, token },
      })
      return { success: true }
    } catch (error) {
      dispatch({ type: "AUTH_ERROR" })
      toast.error(error.message || "Registration failed")
      return { success: false, message: error.message }
    }
  }

  const adminRegister = async (adminData) => {
    try {
      dispatch({ type: "SET_LOADING", payload: true })
      const response = await authAPI.adminRegister(adminData)
      const { admin, token } = response.data
      dispatch({
        type: "ADMIN_LOGIN_SUCCESS",
        payload: { admin, token },
      })
      return { success: true }
    } catch (error) {
      dispatch({ type: "AUTH_ERROR" })
      toast.error(error.message || "Admin registration failed")
      return { success: false, message: error.message }
    }
  }

  const logout = () => {
    dispatch({ type: "LOGOUT" })
    toast.success("Logged out successfully")
  }

  // 🔐 Ajout d'utilitaires basés sur le rôle
  const value = {
    ...state,
    login,
    adminLogin,
    register,
    adminRegister,
    logout,
    // --- Nouvelles aides ---
    hasRole: (role) => state.isAdmin && state.admin?.role === role,
    isSuperAdmin: state.isAdmin && state.admin?.role === "superadmin",
    isAdminEditor: state.isAdmin && ["superadmin", "editor"].includes(state.admin?.role),
    // Tu peux ajouter d'autres helpers ici
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}