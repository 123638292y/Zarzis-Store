// components/Layout/AdminLayout.jsx
import AdminSidebar from "./AdminSidebar";
import Footer from "./AdminFooter";
export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="flex flex-1">
        {/* Sidebar */}
        <AdminSidebar/>
        {/* Contenu principal */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
          {children}
        </main>
      </div>
      {/* Footer */}
      <Footer />
    </div>
  );
}