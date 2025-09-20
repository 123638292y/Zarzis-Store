import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import LoadingSpinner from "../UI/LoadingSpinner"

const ProtectedRoute = ({ children, requiredRole = null }) => {
  // 1. On récupère TOUS les états nécessaires, y compris isAdmin
  const { isAuthenticated, user, isAdmin, loading } = useAuth()
  const location = useLocation()

  // 2. La gestion du chargement est parfaite, on la garde
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Verifying authentication...</p>
        </div>
      </div>
    )
  }

  // 3. La vérification de l'authentification de base est aussi parfaite
  if (!isAuthenticated) {
    const redirectTo = requiredRole === "admin" ? "/admin/login" : "/login"
    return <Navigate to={redirectTo} state={{ from: location }} replace />
  }

  // 4. C'EST ICI QUE LA LOGIQUE EST CORRIGÉE
  // Si un rôle "admin" est requis...
  if (requiredRole === "admin") {
    // ... on vérifie simplement si l'utilisateur est un admin.
    if (!isAdmin) {
      // S'il ne l'est pas, on le redirige.
      return <Navigate to="/admin/login" replace />
    }
  } 
  // Si un autre rôle est requis (ex: "user")...
  else if (requiredRole) {
    // ... on vérifie l'objet user classique.
    if (!user || user.role !== requiredRole) {
      return <Navigate to="/" replace /> // Rediriger vers la page d'accueil par défaut
    }
  }
  
  // 5. Si toutes les vérifications sont passées, on affiche la page
  return children
}

export default ProtectedRoute;