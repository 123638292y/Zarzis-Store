import axios from "axios";

// Configuration de base Axios
const Adminapi = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
  timeout: 10000, // Timeout de 10 secondes
  headers: {
    'Accept': 'application/json'
  }
});
Adminapi.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("adminToken");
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
Adminapi.interceptors.response.use(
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

export default Adminapi;