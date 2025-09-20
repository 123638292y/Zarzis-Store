import axios from "axios";
import Adminapi from "./adminapi";
import publicApi from "./publicapi";
// Configuration de base Axios
const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 10000, // Timeout de 10 secondes
  headers: {
    'Accept': 'application/json'
  }
});



// Intercepteur de requête
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("userToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Log en développement
    if (process.env.NODE_ENV === 'development') {
      console.log(`[API] ${config.method?.toUpperCase()} ${config.url}`, {
        data: config.data,
        params: config.params
      });
    }
    
    return config;
  },
  (error) => {
    console.error("[API] Request Error:", error);
    return Promise.reject(error);
  }
);

// Intercepteur de réponse
api.interceptors.response.use(
  (response) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(`[API] Response from ${response.config.url}`, response.data);
    }
    return response;
  },
  (error) => {
    // Gestion centralisée des erreurs
    if (error.response) {
      const { status, data } = error.response;

      switch (status) {
        case 401: // Non autorisé
          break;
          
        case 403: // Interdit
          console.warn("[API] Accès refusé");
          break;
          
        case 404: // Non trouvé
          console.warn("[API] Ressource non trouvée");
          break;
          
        case 429: // Trop de requêtes
          alert("Trop de tentatives. Veuillez patienter.");
          break;
          
        default:
          console.error(`[API] Erreur ${status}:`, data?.message || "Erreur inconnue");
      }
    } else if (error.code === "ECONNABORTED") {
      alert("La requête a pris trop de temps. Veuillez réessayer.");
    } else if (error.message === "Network Error") {
      alert("Problème de connexion. Vérifiez votre réseau.");
    }

    return Promise.reject(error.response?.data || { message: "Erreur inconnue" });
  }
);

// ===== SERVICES API =====

export const authAPI = {
  register: (data) => publicApi.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getMe: () => publicApi.get("/auth/me"),
 forgotPassword: (email) => publicApi.post("/auth/forgot-password", { email }),
  verifyCode: ({ email, code }) => publicApi.post("/auth/verify-code", { email, code }),
resetPassword: (data) => publicApi.post("/auth/reset-password", data),
  logout: () => api.post("/auth/logout"),
  adminRegister: (data) => publicApi.post("/admin/auth/register", data),
  adminLogin: (data) => Adminapi.post("/admin/auth/login", data),
  getAdminProfile: () => publicApi.get("/admin/auth/profile"),
  updateAdminProfile: (data) => api.put("/admin/auth/profile", data),

  googleLogin: () => {
  const baseUrl = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";
  window.location.href = `${baseUrl}/auth/google`;
},
facebookLogin: () => {
  const baseUrl = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";
  window.location.href = `${baseUrl}/auth/facebook`;
},
  getOAuthUrl: (provider) => {
    const urls = {
      google: "/api/auth/google",
      facebook: "/api/auth/facebook",
    };
    return urls[provider] || null;
  },
};

export const productsAPI = {
  getAll: (params) => publicApi.get("/products", { params }),
  getById: (id) => api.get(`/products/${id}`),
  getFeatured: () => publicApi.get("/products/featured"),
};

export const categoriesAPI = {
  getAll: () => publicApi.get("admin/categories"),
  getById: (id) => publicApi.get(`/categories/${id}`),
  getProducts: (id, params) => publicApi.get(`/categories/${id}/products`, { params }),
  create: (categoryData) => api.post("/categories", categoryData),
  update: (id, categoryData) => api.put(`/categories/${id}`, categoryData),
  delete: (id) => api.delete(`/categories/${id}`),
};

export const cartAPI = {
  getCart: () => api.get("/cart"),
  addItem: (productId, quantity = 1) => api.post("/cart/add",  productId, quantity ),
  updateItem: (itemId, quantity) => api.put(`/cart/items/${itemId}`,  quantity ),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}`),
  clear: () => api.delete("/cart/clear"),
  applyCoupon: (code) => api.post("/cart/coupons", { code }),
  removeCoupon: () => api.delete("/cart/coupons"),
};

export const ordersAPI = {
  create: (orderData) => api.post("/orders", orderData),
  getAll: (params) => api.get("/orders", { params }),
  getById: (id) => api.get(`/orders/${id}`),
  cancel: (id) => api.put(`/orders/${id}/cancel`),
  getInvoice: (id) => api.get(`/orders/${id}/invoice`, { responseType: 'blob' }),
};

export const reviewsAPI = {
getByProduct: (productId, params = {}) => api.get(`/reviews/product/${productId}`, { params }),
  getByUser: () => api.get("/reviews/user"),
  create: (productId, reviewData) => 
    api.post("/reviews", { productId, ...reviewData }),
  update: (id, reviewData) => api.put(`/reviews/${id}`, reviewData),
  delete: (id) => api.delete(`/reviews/${id}`),
  report: (id, reason) => api.post(`/reviews/${id}/report`, { reason }),
  markHelpful: (id) => api.put(`/reviews/${id}/helpful`),

};

export const wishlistAPI = {
  getWishlist: () => api.get("/wishlist"),
  add: (productId) => api.post("/wishlist/add", { productId }),
  remove: (productId) => api.delete(`/wishlist/remove/${productId}`),
  share: () => api.post("/wishlist/share"),
  getShared: (shareToken) => api.get(`/wishlist/shared/${shareToken}`),
};

export const adminChatAPI = {
  getConversations: (params) => Adminapi.get("/chat/conversations", { params }),
  getConversation: (id) => Adminapi.get(`/chat/conversations/${id}`),
  createConversation: (subject) => Adminapi.post("/chat/conversations", { subject }),
  sendMessage: (conversationId, content) => Adminapi.post(`/chat/conversations/${conversationId}/messages`, { content }),
  closeConversation: (conversationId) => Adminapi.patch(`/chat/conversations/${conversationId}/close`),
  rateConversation: (conversationId, rating, feedback) => Adminapi.post(`/chat/conversations/${conversationId}/rate`, { rating, feedback }),
};

export const notificationAPI = {
  getNotifications: (params) => api.get("/notifications", { params }),
  markAsRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllAsRead: () => api.patch("/notifications/read-all"),
  getUnreadCount: () => api.get("/notifications/unread-count"),
};

export const userAPI = {
  updateProfile: (userData) => api.put("/users/me", userData),
  updatePassword: (currentPassword, newPassword) => api.put("/users/me/password", { currentPassword, newPassword }),
  uploadAvatar: (formData) => 
    api.put("/users/me/avatar", formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  deleteAccount: () => api.delete("/users/me"),
};

export const couponsAPI = {
  // Admin
  getAllCoupons: (params) => api.get("/coupons", { params }),
  createCoupon: (data) => api.post("/coupons", data),
  updateCoupon: (id, data) => api.put(`/coupons/${id}`, data),
  deleteCoupon: (id) => api.delete(`/coupons/${id}`),

  // Public & User
  validateCoupon: (code) => api.post("/coupons/validate", { code }),
  applyCoupon: (data) => api.post("/coupons/apply", data),
  getActiveCoupons: () => api.get("/coupons/active"),
}

export default api;