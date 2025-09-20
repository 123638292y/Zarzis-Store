// src/pages/SearchResults.jsx
"use client"

import { useState, useEffect } from "react" // Import useEffect
import { useLocation, useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { Search, Grid, List } from "lucide-react"
import { productsAPI, categoriesAPI } from "../services/api" // Ensure categoriesAPI is imported
import ProductCard from "../components/Products/ProductCard"
import LoadingSpinner from "../components/UI/LoadingSpinner"
import AdvancedSearch from "../components/Search/AdvancedSearch"

const SearchResults = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const [viewMode, setViewMode] = useState("grid")
  const [sortBy, setSortBy] = useState("newest")
  const [currentPage, setCurrentPage] = useState(1)
  const [filters, setFilters] = useState({}) // Internal filters state for AdvancedSearch

  // Get search params from URL
  const searchParams = new URLSearchParams(location.search)
  const searchQuery = searchParams.get("q") || ""
  const categoryParam = searchParams.get("category") || "" // Renamed to avoid conflict
  const minPriceParam = searchParams.get("minPrice") || ""
  const maxPriceParam = searchParams.get("maxPrice") || ""
  const minRatingParam = searchParams.get("minRating") || ""
  const brandParam = searchParams.get("brand") || ""
  const inStockParam = searchParams.get("inStock") === "true" // Convert string to boolean
  const sortByParam = searchParams.get("sortBy") || "newest"

  // Build query parameters for product fetching
  // These are derived from the URL and internal state (sortBy, currentPage)
  const productQueryParams = {
    search: searchQuery,
    category: categoryParam,
    minPrice: minPriceParam,
    maxPrice: maxPriceParam,
    minRating: minRatingParam,
    brand: brandParam,
    inStock: inStockParam,
    sortBy: sortBy, // Use internal sortBy state
    page: currentPage,
    limit: 12,
    ...filters, // Apply any additional filters from AdvancedSearch
  }

  // Fetch search results (products)
  const {
    data: productsData,
    isLoading: isProductsLoading,
    error: productsError,
  } = useQuery(["searchResults", productQueryParams], () => productsAPI.getAll(productQueryParams), {
    keepPreviousData: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })

  // Fetch categories
  const {
    data: categoriesData,
    isLoading: isCategoriesLoading,
    error: categoriesError,
  } = useQuery(["categories"], categoriesAPI.getAll, {
    staleTime: 10 * 60 * 1000, // 10 minutes
  })

  const products = productsData?.data?.products || []
  const pagination = productsData?.data?.pagination || {}
  const categories = categoriesData?.data?.categories || []

  // Initialize AdvancedSearch's internal state from URL params on component mount
  // and whenever URL params change.
  useEffect(() => {
    setFilters({
      search: searchQuery,
      category: categoryParam,
      minPrice: minPriceParam,
      maxPrice: maxPriceParam,
      minRating: minRatingParam,
      brand: brandParam,
      inStock: inStockParam,
      sortBy: sortByParam,
    })
    setSortBy(sortByParam) // Keep sortBy in sync
  }, [
    searchQuery,
    categoryParam,
    minPriceParam,
    maxPriceParam,
    minRatingParam,
    brandParam,
    inStockParam,
    sortByParam,
  ])

  // Handle search filter changes from AdvancedSearch
  const handleSearch = (newFilters) => {
    // Update internal filters state for AdvancedSearch
    setFilters(newFilters)
    setCurrentPage(1)
    setSortBy(newFilters.sortBy || "newest") // Ensure sortBy state is updated

    // Update URL with new search params
    const params = new URLSearchParams()
    if (newFilters.search) params.set("q", newFilters.search)
    if (newFilters.category) params.set("category", newFilters.category)
    if (newFilters.minPrice) params.set("minPrice", newFilters.minPrice)
    if (newFilters.maxPrice) params.set("maxPrice", newFilters.maxPrice)
    if (newFilters.minRating) params.set("minRating", newFilters.minRating)
    if (newFilters.brand) params.set("brand", newFilters.brand)
    if (newFilters.inStock) params.set("inStock", "true") // Store boolean as string
    if (newFilters.sortBy && newFilters.sortBy !== "newest") params.set("sortBy", newFilters.sortBy)

    navigate(`/search?${params.toString()}`, { replace: true })
  }

  // Handle sort change (from the main select, if used directly, or from AdvancedSearch)
  const handleSortChange = (newSortBy) => {
    setSortBy(newSortBy)
    setCurrentPage(1)
    // Also update URL to reflect the new sort
    const params = new URLSearchParams(location.search)
    params.set("sortBy", newSortBy)
    navigate(`/search?${params.toString()}`, { replace: true })
  }

  // Handle page change
  const handlePageChange = (page) => {
    setCurrentPage(page)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  if (productsError || categoriesError) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Search Error</h2>
          <p className="text-gray-600">
            Something went wrong while loading data. Please try again.
            {productsError && ` (Products: ${productsError.message})`}
            {categoriesError && ` (Categories: ${categoriesError.message})`}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Search Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          {searchQuery ? `Search Results for "${searchQuery}"` : "Search Products"}
        </h1>
        {!isProductsLoading && <p className="text-gray-600">{pagination.totalProducts || 0} products found</p>}
      </div>

      {/* Advanced Search Component */}
      <AdvancedSearch
        onSearch={handleSearch}
        initialFilters={filters} // Pass the internal filters state
        categories={categories} // Pass fetched categories
        isCategoriesLoading={isCategoriesLoading} // Pass loading state
      />

      {/* Results Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-4">
          {/* View Mode Toggle */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2 rounded-lg ${
                viewMode === "grid" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <Grid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2 rounded-lg ${
                viewMode === "list" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {/* Results Count */}
          {!isProductsLoading && (
            <span className="text-sm text-gray-600">
              Showing {(currentPage - 1) * 12 + 1}-{Math.min(currentPage * 12, pagination.totalProducts || 0)} of{" "}
              {pagination.totalProducts || 0}
            </span>
          )}
        </div>

        {/* Sort Options (This select now also updates the URL) */}
        <div className="flex items-center space-x-2">
          <span className="text-sm text-gray-600">Sort by:</span>
          <select
            value={sortBy} // Use component's sortBy state
            onChange={(e) => handleSortChange(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="popular">Most Popular</option>
          </select>
        </div>
      </div>

      {/* Loading State */}
      {isProductsLoading && (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      )}

      {/* No Results */}
      {!isProductsLoading && products.length === 0 && (
        <div className="text-center py-12">
          <Search className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No products found</h3>
          <p className="text-gray-600 mb-6">Try adjusting your search criteria or browse our categories</p>
          <button
            onClick={() => navigate("/products")}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Browse All Products
          </button>
        </div>
      )}

      {/* Products Grid/List */}
      {!isProductsLoading && products.length > 0 && (
        <>
          <div
            className={
              viewMode === "grid" ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6" : "space-y-4"
            }
          >
            {products.map((product) => (
              <ProductCard key={product._id} product={product} viewMode={viewMode} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex justify-center mt-12">
              <nav className="flex items-center space-x-2">
                {/* Previous Button */}
                <button
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!pagination.hasPrev}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>

                {/* Page Numbers */}
                {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                  // Calculate page number ensuring it stays within bounds
                  let pageNum = currentPage - 2 + i;
                  if (currentPage <= 3) pageNum = i + 1; // If current page is near start
                  if (currentPage > pagination.totalPages - 2) pageNum = pagination.totalPages - 4 + i; // If current page is near end

                  if (pageNum < 1 || pageNum > pagination.totalPages) return null;


                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`px-3 py-2 text-sm font-medium rounded-md ${
                        pageNum === currentPage
                          ? "bg-blue-600 text-white"
                          : "text-gray-700 bg-white border border-gray-300 hover:bg-gray-50"
                      }`}
                    >
                      {pageNum}
                    </button>
                  )
                })}

                {/* Next Button */}
                <button
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!pagination.hasNext}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          )}
        </>
      )}

      {/* Search Suggestions */}
      {!isProductsLoading && products.length === 0 && searchQuery && (
        <div className="mt-8 p-6 bg-gray-50 rounded-lg">
          <h4 className="font-semibold text-gray-900 mb-3">Search Suggestions:</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Check your spelling</li>
            <li>• Try more general keywords</li>
            <li>• Use fewer keywords</li>
            <li>• Browse our categories instead</li>
          </ul>
        </div>
      )}
    </div>
  )
}

export default SearchResults