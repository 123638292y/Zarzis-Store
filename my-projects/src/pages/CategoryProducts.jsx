"use client"

import { useState, useEffect } from "react"
import { useParams, useSearchParams, Link } from "react-router-dom"
import { ChevronDown, Grid, List, Filter, Star, Heart, ShoppingCart, Eye, Tag } from "lucide-react"
import { toast } from "react-hot-toast"
import { useCart } from "../contexts/CartContext"
import { useWishlist } from "../contexts/WishlistContext"
import LoadingSpinner from "../components/UI/LoadingSpinner"

const CategoryProducts = () => {
  const { id: categoryId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { addToCart } = useCart()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()

  // State
  const [category, setCategory] = useState(null)
  const [products, setProducts] = useState([])
  const [subcategories, setSubcategories] = useState([])
  const [brands, setBrands] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [viewMode, setViewMode] = useState("grid")

  // Filters from URL params
  const currentPage = Number.parseInt(searchParams.get("page")) || 1
  const sortBy = searchParams.get("sort") || "newest"
  const selectedSubcategory = searchParams.get("subcategory") || ""
  const selectedBrand = searchParams.get("brand") || ""
  const minPrice = searchParams.get("minPrice") || ""
  const maxPrice = searchParams.get("maxPrice") || ""
  const minRating = searchParams.get("rating") || ""
  const inStock = searchParams.get("inStock") === "true"

  // Pagination
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalProducts: 0,
    hasNext: false,
    hasPrev: false,
  })

  // Fetch category and products
  useEffect(() => {
    fetchCategoryProducts()
  }, [categoryId, searchParams])

  // Fetch subcategories and brands for filters
  useEffect(() => {
    fetchFiltersData()
  }, [categoryId])

  const fetchCategoryProducts = async () => {
    try {
      setLoading(true)

      // Build query string
      const params = new URLSearchParams({
        page: currentPage.toString(),
        sort: sortBy,
        ...(selectedSubcategory && { subcategory: selectedSubcategory }),
        ...(selectedBrand && { brand: selectedBrand }),
        ...(minPrice && { minPrice }),
        ...(maxPrice && { maxPrice }),
        ...(minRating && { rating: minRating }),
        ...(inStock && { inStock: "true" }),
      })

      const response = await fetch(`/api/categories/${categoryId}/products?${params}`)
      const data = await response.json()

      if (data.success) {
        setCategory(data.category)
        setProducts(data.products)
        setPagination(data.pagination)
      } else {
        setError(data.message)
      }
    } catch (err) {
      setError("Failed to fetch products")
      console.error("Fetch error:", err)
    } finally {
      setLoading(false)
    }
  }

  const fetchFiltersData = async () => {
    try {
      const [subcategoriesRes, brandsRes] = await Promise.all([
        fetch(`/api/categories/${categoryId}/subcategories`),
        fetch(`/api/categories/${categoryId}/brands`),
      ])

      const [subcategoriesData, brandsData] = await Promise.all([subcategoriesRes.json(), brandsRes.json()])

      if (subcategoriesData.success) {
        setSubcategories(subcategoriesData.subcategories)
      }
      if (brandsData.success) {
        setBrands(brandsData.brands)
      }
    } catch (err) {
      console.error("Failed to fetch filters data:", err)
    }
  }

  // Update URL params
  const updateFilters = (newFilters) => {
    const params = new URLSearchParams(searchParams)

    Object.entries(newFilters).forEach(([key, value]) => {
      if (value) {
        params.set(key, value)
      } else {
        params.delete(key)
      }
    })

    // Reset to page 1 when filters change
    if (!newFilters.page) {
      params.set("page", "1")
    }

    setSearchParams(params)
  }

  const handleSortChange = (newSort) => {
    updateFilters({ sort: newSort })
  }

  const handleSubcategoryFilter = (subcategoryId) => {
    updateFilters({ subcategory: subcategoryId === selectedSubcategory ? "" : subcategoryId })
  }

  const handleBrandFilter = (brandId) => {
    updateFilters({ brand: brandId === selectedBrand ? "" : brandId })
  }

  const handlePriceFilter = (min, max) => {
    updateFilters({ minPrice: min, maxPrice: max })
  }

  const handleRatingFilter = (rating) => {
    updateFilters({ rating: rating === minRating ? "" : rating })
  }

  const handleStockFilter = (stockFilter) => {
    updateFilters({ inStock: stockFilter ? "true" : "" })
  }

  const handleAddToCart = async (product) => {
    try {
      await addToCart(product._id, 1)
      toast.success(`${product.name} added to cart!`)
    } catch (error) {
      toast.error("Failed to add to cart")
    }
  }

  const handleWishlistToggle = async (product) => {
    try {
      if (isInWishlist(product._id)) {
        await removeFromWishlist(product._id)
        toast.success("Removed from wishlist")
      } else {
        await addToWishlist(product._id)
        toast.success("Added to wishlist")
      }
    } catch (error) {
      toast.error("Failed to update wishlist")
    }
  }

  const clearFilters = () => {
    setSearchParams({ page: "1" })
  }

  if (loading) {
    return <LoadingSpinner type="page" />
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Category Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Breadcrumb */}
          <nav className="flex mb-4" aria-label="Breadcrumb">
            <ol className="flex items-center space-x-4">
              <li>
                <Link to="/" className="text-gray-400 hover:text-gray-500">
                  Home
                </Link>
              </li>
              <li>
                <span className="text-gray-400">/</span>
              </li>
              <li>
                <Link to="/categories" className="text-gray-400 hover:text-gray-500">
                  Categories
                </Link>
              </li>
              <li>
                <span className="text-gray-400">/</span>
              </li>
              <li>
                <span className="text-gray-900">{category?.name}</span>
              </li>
            </ol>
          </nav>

          <div className="flex items-center space-x-4">
            {category?.image && (
              <img
                src={category.image || "/placeholder.svg"}
                alt={category.name}
                className="w-16 h-16 object-cover rounded-lg"
              />
            )}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{category?.name}</h1>
              <p className="text-gray-600 mt-1">{category?.description}</p>
              <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                <span>{pagination.totalProducts} products</span>
                <span>{subcategories.length} subcategories</span>
                <span>{brands.length} brands</span>
              </div>
            </div>
          </div>

          {/* Subcategories Quick Links */}
          {subcategories.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-medium text-gray-900 mb-3">Shop by Subcategory</h3>
              <div className="flex flex-wrap gap-2">
                {subcategories.slice(0, 8).map((subcategory) => (
                  <button
                    key={subcategory._id}
                    onClick={() => handleSubcategoryFilter(subcategory._id)}
                    className={`px-3 py-1 rounded-full text-sm border transition-colors ${
                      selectedSubcategory === subcategory._id
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-white text-gray-700 border-gray-300 hover:border-blue-600 hover:text-blue-600"
                    }`}
                  >
                    {subcategory.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <div className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-lg shadow-sm p-6 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Filters</h3>
                <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-700">
                  Clear All
                </button>
              </div>

              {/* Subcategories */}
              {subcategories.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Subcategories</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {subcategories.map((subcategory) => (
                      <label key={subcategory._id} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedSubcategory === subcategory._id}
                          onChange={() => handleSubcategoryFilter(subcategory._id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">{subcategory.name}</span>
                        <span className="ml-auto text-xs text-gray-500">({subcategory.productCount})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Brands */}
              {brands.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">Brands</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {brands.map((brand) => (
                      <label key={brand._id} className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedBrand === brand._id}
                          onChange={() => handleBrandFilter(brand._id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">{brand.name}</span>
                        <span className="ml-auto text-xs text-gray-500">({brand.productCount})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Price Range */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Price Range</h4>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => handlePriceFilter(e.target.value, maxPrice)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => handlePriceFilter(minPrice, e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                  />
                </div>
              </div>

              {/* Rating */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Rating</h4>
                <div className="space-y-2">
                  {[4, 3, 2, 1].map((rating) => (
                    <label key={rating} className="flex items-center">
                      <input
                        type="radio"
                        name="rating"
                        checked={minRating === rating.toString()}
                        onChange={() => handleRatingFilter(rating.toString())}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <div className="ml-2 flex items-center">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < rating ? "text-yellow-400 fill-current" : "text-gray-300"}`}
                          />
                        ))}
                        <span className="ml-1 text-sm text-gray-600">& up</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-900 mb-3">Availability</h4>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => handleStockFilter(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">In Stock Only</span>
                </label>
              </div>
            </div>
          </div>

          {/* Products Section */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600">
                    Showing {products.length} of {pagination.totalProducts} products
                  </span>
                  {(selectedSubcategory || selectedBrand || minPrice || maxPrice || minRating || inStock) && (
                    <div className="flex items-center space-x-2">
                      <Tag className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-500">Filters applied</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-4">
                  {/* Sort Dropdown */}
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => handleSortChange(e.target.value)}
                      className="appearance-none bg-white border border-gray-300 rounded-md px-4 py-2 pr-8 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="newest">Newest</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="rating">Highest Rated</option>
                      <option value="popular">Most Popular</option>
                      <option value="name">Name A-Z</option>
                    </select>
                    <ChevronDown className="absolute right-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  </div>

                  {/* View Mode Toggle */}
                  <div className="flex border border-gray-300 rounded-md">
                    <button
                      onClick={() => setViewMode("grid")}
                      className={`p-2 ${
                        viewMode === "grid" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      <Grid className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setViewMode("list")}
                      className={`p-2 ${
                        viewMode === "list" ? "bg-blue-600 text-white" : "bg-white text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Products Grid/List */}
            {products.length === 0 ? (
              <div className="bg-white rounded-lg shadow-sm p-12 text-center">
                <div className="text-gray-400 mb-4">
                  <Filter className="w-12 h-12 mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
                <p className="text-gray-600 mb-4">Try adjusting your filters or search criteria</p>
                <button
                  onClick={clearFilters}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                    : "space-y-4"
                }
              >
                {products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    viewMode={viewMode}
                    onAddToCart={() => handleAddToCart(product)}
                    onWishlistToggle={() => handleWishlistToggle(product)}
                    isInWishlist={isInWishlist(product._id)}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-8 flex justify-center">
                <nav className="flex items-center space-x-2">
                  <button
                    onClick={() => updateFilters({ page: currentPage - 1 })}
                    disabled={!pagination.hasPrev}
                    className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>

                  {[...Array(pagination.totalPages)].map((_, i) => {
                    const page = i + 1
                    if (
                      page === 1 ||
                      page === pagination.totalPages ||
                      (page >= currentPage - 2 && page <= currentPage + 2)
                    ) {
                      return (
                        <button
                          key={page}
                          onClick={() => updateFilters({ page })}
                          className={`px-3 py-2 text-sm font-medium rounded-md ${
                            page === currentPage
                              ? "bg-blue-600 text-white"
                              : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                          }`}
                        >
                          {page}
                        </button>
                      )
                    } else if (page === currentPage - 3 || page === currentPage + 3) {
                      return (
                        <span key={page} className="px-2 text-gray-500">
                          ...
                        </span>
                      )
                    }
                    return null
                  })}

                  <button
                    onClick={() => updateFilters({ page: currentPage + 1 })}
                    disabled={!pagination.hasNext}
                    className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </nav>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Product Card Component (same as BrandProducts)
const ProductCard = ({ product, viewMode, onAddToCart, onWishlistToggle, isInWishlist }) => {
  if (viewMode === "list") {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 flex items-center space-x-6">
        <div className="flex-shrink-0">
          <img
            src={product.images?.[0] || "/placeholder.svg?height=120&width=120"}
            alt={product.name}
            className="w-24 h-24 object-cover rounded-md"
          />
        </div>

        <div className="flex-1 min-w-0">
          <Link
            to={`/product/${product._id}`}
            className="text-lg font-semibold text-gray-900 hover:text-blue-600 line-clamp-1"
          >
            {product.name}
          </Link>
          <p className="text-gray-600 text-sm mt-1 line-clamp-2">{product.description}</p>

          <div className="flex items-center mt-2 space-x-4">
            <div className="flex items-center">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${
                    i < Math.floor(product.averageRating || 0) ? "text-yellow-400 fill-current" : "text-gray-300"
                  }`}
                />
              ))}
              <span className="ml-1 text-sm text-gray-600">({product.reviewCount || 0})</span>
            </div>

            <span className="text-sm text-gray-500">
              {product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}
            </span>
          </div>
        </div>

        <div className="flex-shrink-0 text-right">
          <div className="text-2xl font-bold text-gray-900">${product.price}</div>
          {product.originalPrice && product.originalPrice > product.price && (
            <div className="text-sm text-gray-500 line-through">${product.originalPrice}</div>
          )}

          <div className="flex items-center space-x-2 mt-4">
            <button
              onClick={onWishlistToggle}
              className={`p-2 rounded-full border ${
                isInWishlist
                  ? "bg-red-50 border-red-200 text-red-600"
                  : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
              }`}
            >
              <Heart className={`w-4 h-4 ${isInWishlist ? "fill-current" : ""}`} />
            </button>

            <Link
              to={`/product/${product._id}`}
              className="p-2 rounded-full bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100"
            >
              <Eye className="w-4 h-4" />
            </Link>

            <button
              onClick={onAddToCart}
              disabled={product.stock === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Add to Cart</span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Grid view
  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden group hover:shadow-md transition-shadow">
      <div className="relative">
        <img
          src={product.images?.[0] || "/placeholder.svg?height=200&width=200"}
          alt={product.name}
          className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
        />

        {product.originalPrice && product.originalPrice > product.price && (
          <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-medium">
            {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
          </div>
        )}

        <button
          onClick={onWishlistToggle}
          className={`absolute top-2 right-2 p-2 rounded-full ${
            isInWishlist ? "bg-red-500 text-white" : "bg-white text-gray-600 hover:bg-gray-100"
          } shadow-sm`}
        >
          <Heart className={`w-4 h-4 ${isInWishlist ? "fill-current" : ""}`} />
        </button>
      </div>

      <div className="p-4">
        <Link
          to={`/product/${product._id}`}
          className="text-lg font-semibold text-gray-900 hover:text-blue-600 line-clamp-2"
        >
          {product.name}
        </Link>

        <div className="flex items-center mt-2">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${
                i < Math.floor(product.averageRating || 0) ? "text-yellow-400 fill-current" : "text-gray-300"
              }`}
            />
          ))}
          <span className="ml-1 text-sm text-gray-600">({product.reviewCount || 0})</span>
        </div>

        <div className="flex items-center justify-between mt-4">
          <div>
            <span className="text-xl font-bold text-gray-900">${product.price}</span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="ml-2 text-sm text-gray-500 line-through">${product.originalPrice}</span>
            )}
          </div>

          <span
            className={`text-xs px-2 py-1 rounded-full ${
              product.stock > 0 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
            }`}
          >
            {product.stock > 0 ? "In Stock" : "Out of Stock"}
          </span>
        </div>

        <button
          onClick={onAddToCart}
          disabled={product.stock === 0}
          className="w-full mt-4 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Add to Cart</span>
        </button>
      </div>
    </div>
  )
}

export default CategoryProducts
