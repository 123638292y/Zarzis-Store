import { Link } from "react-router-dom"
import { Facebook, Twitter, Instagram, Mail, Phone, MapPin } from "lucide-react"

const Footer = () => {
  return (
    <footer className="bg-gray-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">E</span>
              </div>
              <span className="text-xl font-bold">ECommerce</span>
            </div>
            <p className="text-gray-400 mb-4">
              Your trusted online shopping destination for quality products at great prices.
            </p>
            <div className="flex space-x-4">
              <button
                type="button"
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Facebook"
                onClick={() => window.open("https://facebook.com", "_blank", "noopener")}
              >
                <Facebook className="h-5 w-5" />
              </button>
              <button
                type="button"
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Twitter"
                onClick={() => window.open("https://twitter.com", "_blank", "noopener")}
              >
                <Twitter className="h-5 w-5" />
              </button>
              <button
                type="button"
                className="text-gray-400 hover:text-white transition-colors"
                aria-label="Instagram"
                onClick={() => window.open("https://instagram.com", "_blank", "noopener")}
              >
                <Instagram className="h-5 w-5" />
              </button>
            </div>
          </div>

         

          
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm">© 2025 ECommerce. All rights reserved.</p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link to="/privacy" className="text-gray-400 hover:text-white text-sm transition-colors">
                Privacy Policy
              </Link>
              <Link to="/terms" className="text-gray-400 hover:text-white text-sm transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
export default Footer
