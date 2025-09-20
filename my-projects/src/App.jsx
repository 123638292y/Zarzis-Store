import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";

// Context Providers
import { AuthProvider } from "./contexts/AuthContext";
import { CartProvider } from "./contexts/CartContext";
import { WishlistProvider } from "./contexts/WishlistContext";
/*import { NotificationProvider } from "./contexts/NotificationContext.jsx";*/

// Layout Components
import Navbar from "./components/Layout/Navbar";
import Footer from "./components/Layout/Footer";
import AdminLayout from "./components/Layout/AdminLayout";
import AdminSidebar from "./components/Layout/AdminSidebar";
// Auth Components
import ProtectedRoute from "./components/Auth/ProtectedRoute";
import VendorProtectedRoute from "./components/Auth/VendorProtectedRoute";

// Public Pages
import Home from "./pages/Home";
import Products from "./pages/Products";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import SearchResults from "./pages/SearchResults";
import CategoryProducts from "./pages/CategoryProducts";
import BrandProducts from "./pages/BrandProducts";
import NotFound from "./pages/NotFound";
import ForgotPasswordPage from "./pages/Forgot-Password";
import ResetPasswordPage from "./pages/Reset-Password";
// Auth Pages
import Login from "./pages/Auth/Login";
import Register from "./pages/Auth/Register";

// User Pages
import Profile from "./pages/Profile";
import Orders from "./pages/Orders";
import OrderDetail from "./pages/OrderDetail";
import Wishlist from "./pages/Wishlist";

// Admin Pages
import AdminLogin from "./pages/Admin/AdminLogin";
import AdminRegister from "./pages/Admin/AdminRegister";
import AdminDashboard from "./pages/Admin/Dashboard";
import AdminProducts from "./pages/Admin/Products";
import AdminOrders from "./pages/Admin/Orders";
import AdminUsers from "./pages/Admin/Users";
import AdminCategories from "./pages/Admin/Categories";
import AdminCoupons from "./pages/Admin/Coupons";
import AdminReviews from "./pages/Admin/Reviews";
import AdminAnalytics from "./pages/Admin/Analytics";
import AdminSettings from "./pages/Admin/Settings";
import AdminStock from "./pages/Admin/Stock";
import AdminSuppliers from "./pages/Admin/Suppliers";
import ChatManagement from "./pages/Admin/ChatManagement";



// Layout wrapper for public pages
const PublicLayout = ({ children }) => (
  <div className="min-h-screen flex flex-col">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
            <div className="App">
              <Routes>
                {/* Public Routes */}
                <Route
                  path="/"
                  element={
                    <PublicLayout>
                      <Home />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/products"
                  element={
                    <PublicLayout>
                      <Products />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/products/:id"
                  element={
                    <PublicLayout>
                      <ProductDetail />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <PublicLayout>
                      <Cart />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/search"
                  element={
                    <PublicLayout>
                      <SearchResults />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/category/:id"
                  element={
                    <PublicLayout>
                      <CategoryProducts />
                    </PublicLayout>
                  }
                />
                <Route
                  path="/brand/:id"
                  element={
                    <PublicLayout>
                      <BrandProducts />
                    </PublicLayout>
                  }
                />

                {/* Auth Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} /> 

                {/* Protected User Routes */}
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <PublicLayout>
                        <Checkout />
                      </PublicLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <PublicLayout>
                        <Profile />
                      </PublicLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <PublicLayout>
                        <Orders />
                      </PublicLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders/:id"
                  element={
                    <ProtectedRoute>
                      <PublicLayout>
                        <OrderDetail />
                      </PublicLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/wishlist"
                  element={
                    <ProtectedRoute>
                      <PublicLayout>
                        <Wishlist />
                      </PublicLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Admin Routes */}
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="/admin/register" element={<AdminRegister />} />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                           <AdminDashboard />
                       </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/products"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      
                      <AdminLayout>
                        <AdminProducts />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/orders"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminOrders />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminUsers />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/categories"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminCategories />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/coupons"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminCoupons />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reviews"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminReviews />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/analytics"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminAnalytics />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminSettings />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/stock"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminStock />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/suppliers"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <AdminSuppliers />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/chat"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <AdminLayout>
                        <ChatManagement />
                      </AdminLayout>
                    </ProtectedRoute>
                  }
                />

                {/* Vendor Routes */}
             

                {/* 404 Route */}
                <Route path="*" element={<NotFound />} />
              </Routes>

              {/* Global Toast Notifications */}
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: {
                    background: "#363636",
                    color: "#fff",
                  },
                  success: {
                    duration: 3000,
                    theme: {
                      primary: "green",
                      secondary: "black",
                    },
                  },
                }}
              />
            </div>
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;