"use client"

import { useState, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
const useAuth = () => require('../../contexts/AuthContext').useAuth(); // ✅ Lazy-load

import { toast } from "react-hot-toast"

const AdminLogin = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const navigate = useNavigate()

  // On récupère les états nécessaires depuis le contexte
  const { adminLogin, loading, isAdmin } = useAuth()

  // Ce hook est la clé : il réagit au changement d'état d'authentification
  useEffect(() => {
    // Si l'utilisateur est identifié comme un admin (après la mise à jour de l'état),
    // alors on redirige.
    if (isAdmin) {
      navigate("/admin/dashboard")
    }
  }, [isAdmin, navigate]) // Dépendances : s'exécute si `isAdmin` change

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!email || !password) {
      toast.error("Please enter both email and password.")
      return
    }

    // On appelle simplement la fonction de login.
    // La redirection sera gérée par le useEffect ci-dessus, une fois l'état mis à jour.
    const result = await adminLogin(email, password)

    if (result.success) {
      // On peut afficher un toast ici si on le souhaite, mais la redirection est gérée ailleurs.
      toast.success("Login successful! Redirecting...")
    }
    // Les erreurs sont déjà gérées dans le contexte et affichent un toast.
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="bg-white p-8 rounded shadow-md w-96">
        <h2 className="text-2xl font-semibold mb-4 text-center">Admin Login</h2>
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label htmlFor="email" className="block text-gray-700 text-sm font-bold mb-2">
              Email
            </label>
            <input
              type="email"
              id="email"
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="mb-6">
            <label htmlFor="password" className="block text-gray-700 text-sm font-bold mb-2">
              Password
            </label>
            <input
              type="password"
              id="password"
              className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>
          <div className="flex items-center justify-between">
            {/* Voici le bouton avec la syntaxe corrigée */}
            <button
              className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline w-full disabled:bg-blue-300"
              type="submit"
              disabled={loading}
            >
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </div>
          <div className="text-center mt-4">
            <p className="text-sm text-gray-600">
              Need to create an admin account?{" "}
              <Link to="/admin/register" className="font-medium text-blue-600 hover:text-blue-500 transition-colors">
                Register here
              </Link>
            </p>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AdminLogin