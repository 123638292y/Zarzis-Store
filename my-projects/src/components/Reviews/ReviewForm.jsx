"use client"

import { useState } from "react"
import { Star, Send, X } from "lucide-react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "react-hot-toast"
import { reviewsAPI } from "../../services/api"
import { useAuth } from "../../contexts/AuthContext"
import LoadingSpinner from "../UI/LoadingSpinner"

// ⭐ Added onCancel prop with safe default
const ReviewForm = ({ productId, existingReview = null, onCancel = () => {} }) => {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  const [formData, setFormData] = useState({
    rating: existingReview?.rating || 0,
    title: existingReview?.title || "",
    comment: existingReview?.comment || "",
    pros: existingReview?.pros || "",
    cons: existingReview?.cons || "",
    wouldRecommend: existingReview?.wouldRecommend || true,
  })

  const [hoveredRating, setHoveredRating] = useState(0)
  const [errors, setErrors] = useState({})

  // Create/Update review mutation
  const reviewMutation = useMutation(
    (reviewData) => {
      if (existingReview) {
        return reviewsAPI.update(existingReview._id, reviewData)
      }
      return reviewsAPI.create(productId, reviewData)
    },
    {
      onSuccess: () => {
        queryClient.invalidateQueries(["product", productId])
        queryClient.invalidateQueries(["reviews", productId])
        toast.success(existingReview ? "Review updated successfully!" : "Review submitted successfully!")
        onCancel(); // ⭐ Now safe — always a function
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to submit review")
      },
    },
  )

  const validateForm = () => {
    const newErrors = {}

    if (formData.rating === 0) {
      newErrors.rating = "Please select a rating"
    }

    if (!formData.title.trim()) {
      newErrors.title = "Review title is required"
    }

    if (!formData.comment.trim()) {
      newErrors.comment = "Review comment is required"
    }

    if (formData.comment.length < 10) {
      newErrors.comment = "Review comment must be at least 10 characters"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    reviewMutation.mutate(formData)
  }

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }))
    }
  }

  const renderStars = () => {
    return Array.from({ length: 5 }, (_, index) => {
      const starValue = index + 1
      const isFilled = starValue <= (hoveredRating || formData.rating)

      return (
        <button
          key={index}
          type="button"
          onClick={() => handleInputChange("rating", starValue)}
          onMouseEnter={() => setHoveredRating(starValue)}
          onMouseLeave={() => setHoveredRating(0)}
          className={`p-1 transition-colors ${isFilled ? "text-yellow-400" : "text-gray-300 hover:text-yellow-300"}`}
        >
          <Star className="h-8 w-8 fill-current" />
        </button>
      )
    })
  }

  if (!user) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600 mb-4">Please log in to write a review</p>
        {/* Optional: Add close button if desired */}
        {/* <button onClick={onCancel} className="text-blue-600 text-sm hover:underline">Close</button> */}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto p-6 bg-white rounded-lg shadow-md mb-8">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold text-gray-900">
          {existingReview ? "Edit Your Review" : "Write a Review"}
        </h3>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Rating */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Overall Rating *</label>
          <div className="flex items-center space-x-1">
            {renderStars()}
            <span className="ml-2 text-sm text-gray-600">
              {formData.rating > 0 && `${formData.rating} out of 5 stars`}
            </span>
          </div>
          {errors.rating && <p className="mt-1 text-sm text-red-600">{errors.rating}</p>}
        </div>

        {/* Title */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Review Title *</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => handleInputChange("title", e.target.value)}
            placeholder="Summarize your review in a few words"
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.title ? "border-red-300" : "border-gray-300"
            }`}
            maxLength={100}
          />
          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
        </div>

        {/* Comment */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Your Review *</label>
          <textarea
            value={formData.comment}
            onChange={(e) => handleInputChange("comment", e.target.value)}
            placeholder="Share your experience with this product..."
            rows={4}
            className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              errors.comment ? "border-red-300" : "border-gray-300"
            }`}
            maxLength={1000}
          />
          <div className="flex justify-between mt-1">
            {errors.comment ? (
              <p className="text-sm text-red-600">{errors.comment}</p>
            ) : (
              <p className="text-sm text-gray-500">Minimum 10 characters</p>
            )}
            <p className="text-sm text-gray-500">{formData.comment.length}/1000</p>
          </div>
        </div>

        {/* Pros */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">What did you like? (Optional)</label>
          <textarea
            value={formData.pros}
            onChange={(e) => handleInputChange("pros", e.target.value)}
            placeholder="What were the best features of this product?"
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={500}
          />
        </div>

        {/* Cons */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">What could be improved? (Optional)</label>
          <textarea
            value={formData.cons}
            onChange={(e) => handleInputChange("cons", e.target.value)}
            placeholder="What didn't you like about this product?"
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={500}
          />
        </div>

        {/* Recommendation */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">Would you recommend this product?</label>
          <div className="flex space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="recommend"
                checked={formData.wouldRecommend === true}
                onChange={() => handleInputChange("wouldRecommend", true)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              />
              <span className="ml-2 text-sm text-gray-700">Yes</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="recommend"
                checked={formData.wouldRecommend === false}
                onChange={() => handleInputChange("wouldRecommend", false)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
              />
              <span className="ml-2 text-sm text-gray-700">No</span>
            </label>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end space-x-3 pt-4">
          <button
            type="button"
            onClick={onCancel} // ⭐ Safe to call
            className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={reviewMutation.isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
          >
            {reviewMutation.isLoading ? <LoadingSpinner size="sm" color="white" /> : <Send className="h-4 w-4" />}
            <span>{existingReview ? "Update Review" : "Submit Review"}</span>
          </button>
        </div>
      </form>
    </div>
  )
}

export default ReviewForm