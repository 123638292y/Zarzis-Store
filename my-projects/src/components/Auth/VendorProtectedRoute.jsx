
import { Navigate, useLocation } from "react-router-dom"
import { useState, useEffect } from "react"
import LoadingSpinner from "../UI/LoadingSpinner"

const VendorProtectedRoute = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)
  const location = useLocation()

  useEffect(() => {
    checkVendorAuth()
  }, [])

  const checkVendorAuth = async () => {
    try {
      const token = localStorage.getItem("vendorToken")

      if (!token) {
        setLoading(false)
        return
      }

      const response = await fetch(`${process.env.REACT_APP_API_URL}/api/vendor-auth/profile`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        // const data = await response.json()
        // setVendorProfile(data.vendorProfile)  // supprimé
        setIsAuthenticated(true)
      } else {
        localStorage.removeItem("vendorToken")
        localStorage.removeItem("vendorProfile")
      }
    } catch (error) {
      console.error("Vendor auth check error:", error)
      localStorage.removeItem("vendorToken")
      localStorage.removeItem("vendorProfile")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="large" />
          <p className="mt-4 text-gray-600">Verifying vendor authentication...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/vendor/login" state={{ from: location }} replace />
  }

  return children
}

export default VendorProtectedRoute
