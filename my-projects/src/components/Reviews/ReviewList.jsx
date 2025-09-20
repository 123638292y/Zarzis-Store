import { useState } from "react";
import {
  Star,
  ThumbsUp,
  ThumbsDown,
  Flag,
  Edit,
  Trash2,
  Filter,
  SortAsc,
  User,
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { reviewsAPI } from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import LoadingSpinner from "../UI/LoadingSpinner";
import Modal from "../UI/Modal";
import ReviewForm from "./ReviewForm";

const ReviewList = ({ productId }) => {
  const { user } = useAuth(); // 👈 C'est ici que vient l'ID problématique
  const queryClient = useQueryClient();

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [viewMode, setViewMode] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [filterRating, setFilterRating] = useState("all");

  // 🔍 DEBUG: Log du user à chaque rendu
  if (process.env.NODE_ENV === "development") {
    console.group("🔍 ReviewList - Debug User & Review IDs");
    console.log("✅ Current user object:", user);
    if (user) {
      console.log("   └─ user._id:", user._id);
      console.log("   └─ user.id:", user.id);
      console.log("   └─ user.uid:", user.uid);
      console.log("   └─ user.providerData:", user.providerData?.[0]);
      console.log("   └─ user.email:", user.email);
    }
    console.groupEnd();
  }

  const queryKey =
    viewMode === "my-reviews"
      ? ["reviews", "user", user?._id, sortBy, filterRating]
      : ["reviews", productId, sortBy, filterRating];

  const fetchFn =
    viewMode === "my-reviews"
      ? () =>
          user
            ? reviewsAPI.getByUser(user._id, { sortBy, rating: filterRating })
            : Promise.resolve({ data: { reviews: [], pagination: {} } })
      : () => reviewsAPI.getByProduct(productId, { sortBy, rating: filterRating });

  const { data, isLoading, error } = useQuery(
    queryKey,
    fetchFn,
    {
      staleTime: 5 * 60 * 1000,
      enabled: viewMode === "all" || (viewMode === "my-reviews" && !!user),
    }
  );

  const reviews = data?.data?.reviews || [];
  const reviewStats = data?.data?.ratingStats || {};

  // 🔍 DEBUG: Log des reviews reçues
  if (process.env.NODE_ENV === "development" && reviews.length > 0) {
    console.group("📊 First review for debugging:");
    console.log("   └─ review._id:", reviews[0]._id);
    console.log("   └─ review.user._id:", reviews[0].user?._id);
    console.log("   └─ review.user.name:", reviews[0].user?.name);
    console.log("   └─ review.user.socialId:", reviews[0].user?.socialId); // si vous l'avez stocké
    console.groupEnd();
  }

  // Like/Unlike mutation (inchangé)
  const likeMutation = useMutation((reviewId) => reviewsAPI.markHelpful(reviewId), {
    onMutate: async (reviewId) => {
      await queryClient.cancelQueries(queryKey);
      const previousReviewsData = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(queryKey, (oldData) => {
        if (!oldData || !oldData.data || !oldData.data.reviews) return oldData;
        const updatedReviews = oldData.data.reviews.map((review) => {
          if (review._id === reviewId) {
            const newIsLikedByUser = !review.isLikedByUser;
            const newLikesCount = newIsLikedByUser
              ? review.likesCount + 1
              : Math.max(0, review.likesCount - 1);
            return {
              ...review,
              isLikedByUser: newIsLikedByUser,
              likesCount: newLikesCount,
            };
          }
          return review;
        });
        return {
          ...oldData,
          data: {
            ...oldData.data,
            reviews: updatedReviews,
          },
        };
      });
      return { previousReviewsData };
    },
    onError: (err, reviewId, context) => {
      toast.error(err.response?.data?.message || "Failed to update helpful status");
      if (context?.previousReviewsData) {
        queryClient.setQueryData(queryKey, context.previousReviewsData);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries(queryKey);
    },
  });

  // Delete mutation (inchangé)
  const deleteMutation = useMutation((reviewId) => reviewsAPI.delete(reviewId), {
    onSuccess: () => {
      queryClient.invalidateQueries(queryKey);
      if (viewMode === "all") {
        queryClient.invalidateQueries(["product", productId]);
      }
      toast.success("Review deleted successfully");
      setShowDeleteModal(false);
      setReviewToDelete(null);
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete review");
    },
  });

  // Report mutation (inchangé)
  const reportMutation = useMutation(({ reviewId, reason }) => reviewsAPI.reportReview(reviewId, reason), {
    onSuccess: () => {
      toast.success("Review reported successfully");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to report review");
    },
  });

  // Update mutation (inchangé)
  const updateMutation = useMutation(
    (updatedData) => reviewsAPI.update(updatedData.reviewId, updatedData.data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries(queryKey);
        if (viewMode === "all") {
          queryClient.invalidateQueries(["product", productId]);
        }
        toast.success("Review updated successfully");
        setShowReviewForm(false);
        setEditingReview(null);
      },
      onError: (error) => {
        toast.error(error.response?.data?.message || "Failed to update review");
      },
    }
  );

  const handleLike = (reviewId) => {
    if (!user) {
      toast.error("Please log in to mark reviews as helpful");
      return;
    }
    likeMutation.mutate(reviewId);
  };

  const handleDelete = (review) => {
    setReviewToDelete(review);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    if (reviewToDelete) {
      deleteMutation.mutate(reviewToDelete._id);
    }
  };

  const handleReport = (reviewId) => {
    if (!user) {
      toast.error("Please log in to report reviews");
      return;
    }
    const reason = prompt("Please provide a reason for reporting this review:");
    if (reason && reason.trim()) {
      reportMutation.mutate({ reviewId, reason: reason.trim() });
    }
  };

  const renderStars = (rating, size = "sm") => {
    const sizeClasses = {
      sm: "h-4 w-4",
      md: "h-5 w-5",
      lg: "h-6 w-6",
    };
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`${sizeClasses[size]} ${
          index < rating ? "text-yellow-400 fill-current" : "text-gray-300"
        }`}
      />
    ));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getVerifiedBadge = (review) => {
    if (review.isVerifiedPurchase) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          ✓ Verified Purchase
        </span>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-center py-8">
          <LoadingSpinner size="lg" text="Loading reviews..." />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">Failed to load reviews. Please try again.</p>
      </div>
    );
  }

  // 🔍 DEBUG: Affiche un badge visuel dans l'interface pour voir les IDs en temps réel
  const DebugInfo = () => {
    if (process.env.NODE_ENV !== "development") return null;

    return (
      <div className="bg-yellow-100 border-l-4 border-yellow-500 p-4 text-sm rounded mb-6">
        <strong>🛠️ DEBUG INFO:</strong>
        <ul className="mt-2 space-y-1">
          <li><strong>User ID (from auth):</strong> {user ? JSON.stringify(user._id || user.id || user.uid) : 'null'}</li>
          <li><strong>First review owner ID:</strong> {reviews[0]?.user?._id || 'none'}</li>
          <li><strong>Match?</strong> {user && reviews[0]?.user?._id 
            ? (user._id === reviews[0].user._id ? "✅ YES" : "❌ NO — THIS IS THE PROBLEM!")
            : "N/A"}
          </li>
          <li><strong>View Mode:</strong> {viewMode}</li>
          <li><strong>Reviews count:</strong> {reviews.length}</li>
        </ul>
        <p className="mt-3 text-yellow-800">
          💡 If "Match?" is ❌, your backend isn't returning the correct MongoDB _id for Facebook users.
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      

      {/* Review Summary */}
      {viewMode === "all" && reviewStats.totalReviews > 0 && (
        <div className="bg-gray-50 rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="text-center">
              <div className="text-4xl font-bold text-gray-900 mb-2">
                {reviewStats.averageRating?.toFixed(1) || "0.0"}
              </div>
              <div className="flex justify-center mb-2">
                {renderStars(Math.round(reviewStats.averageRating || 0), "md")}
              </div>
              <p className="text-gray-600">
                Based on {reviewStats.totalReviews} review{reviewStats.totalReviews !== 1 ? "s" : ""}
              </p>
            </div>

            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = reviewStats.ratingBreakdown?.[rating] || 0;
                const percentage =
                  reviewStats.totalReviews > 0
                    ? (count / reviewStats.totalReviews) * 100
                    : 0;

                return (
                  <div key={rating} className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600 w-8">{rating}★</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-yellow-400 h-2 rounded-full"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-600 w-8">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Filters, Sort & View Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div className="flex flex-wrap items-center gap-4">
          {user && (
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode("all")}
                className={`px-4 py-1 rounded text-sm font-medium transition-colors ${
                  viewMode === "all"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                All Reviews
              </button>
              <button
                onClick={() => setViewMode("my-reviews")}
                className={`px-4 py-1 rounded text-sm font-medium transition-colors flex items-center gap-1 ${
                  viewMode === "my-reviews"
                    ? "bg-white text-gray-900 shadow-sm"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                <User className="h-4 w-4" />
                My Reviews
              </button>
            </div>
          )}

          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-gray-500" />
            <select
              value={filterRating}
              onChange={(e) => setFilterRating(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <SortAsc className="h-4 w-4 text-gray-500" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
              <option value="helpful">Most Helpful</option>
            </select>
          </div>
        </div>

        {user && (
          <button
            onClick={() => setShowReviewForm(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Write a Review
          </button>
        )}
      </div>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Star className="h-16 w-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {viewMode === "my-reviews"
              ? "You haven't written any reviews yet"
              : "No reviews yet"}
          </h3>
          <p className="text-gray-600 mb-4">
            {viewMode === "my-reviews"
              ? "Write your first review to share your experience!"
              : "Be the first to review this product!"}
          </p>
          {user && (
            <button
              onClick={() => setShowReviewForm(true)}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {viewMode === "my-reviews" ? "Write Your First Review" : "Write the First Review"}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => {
            const isOwner = user && review.user && user._id === review.user._id;

            if (process.env.NODE_ENV === "development") {
              console.log(`📝 Review ${review._id}: Owner?`, isOwner, "| User ID:", user?._id, "| Review User ID:", review.user?._id);
            }

            return (
              <div key={review._id} className="border-b border-gray-200 pb-6 last:border-b-0">
                {/* Review Header */}
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="h-10 w-10 rounded-full overflow-hidden bg-gray-300 flex items-center justify-center">
                      {review.user?.avatar ? (
                        <img
                          src={review.user.avatar}
                          alt={review.user.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium text-gray-700">
                          {review.user?.name?.charAt(0)?.toUpperCase() || "U"}
                        </span>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium text-gray-900">
                          {review.user?.name || "Anonymous"}
                        </h4>
                        {getVerifiedBadge(review)}
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <div className="flex">{renderStars(review.rating)}</div>
                        <span className="text-sm text-gray-500">
                          {formatDate(review.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Review Actions */}
                  <div className="flex items-center space-x-2">
                    {/* 🚨 CRITICAL: Only show if user._id === review.user._id */}
                    {user && review.user && isOwner && (
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => {
                            setEditingReview(review);
                            setShowReviewForm(true);
                          }}
                          className="p-1 text-gray-400 hover:text-blue-600"
                          title="Edit review"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(review)}
                          className="p-1 text-gray-400 hover:text-red-600"
                          title="Delete review"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}

                    {/* Report button for others */}
                    {user && review.user && !isOwner && (
                      <button
                        onClick={() => handleReport(review._id)}
                        className="p-1 text-gray-400 hover:text-red-600"
                        title="Report review"
                      >
                        <Flag className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Review Content */}
                <div className="space-y-3">
                  {review.title && <h5 className="font-medium text-gray-900">{review.title}</h5>}
                  <p className="text-gray-700 leading-relaxed">{review.comment}</p>

                  {(review.pros || review.cons) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      {review.pros && (
                        <div className="bg-green-50 p-3 rounded-lg">
                          <h6 className="font-medium text-green-800 mb-1">Pros:</h6>
                          <p className="text-green-700 text-sm">{review.pros}</p>
                        </div>
                      )}
                      {review.cons && (
                        <div className="bg-red-50 p-3 rounded-lg">
                          <h6 className="font-medium text-red-800 mb-1">Cons:</h6>
                          <p className="text-red-700 text-sm">{review.cons}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {review.wouldRecommend !== undefined && (
                    <div className="flex items-center space-x-2">
                      {review.wouldRecommend ? (
                        <ThumbsUp className="h-4 w-4 text-green-600" />
                      ) : (
                        <ThumbsDown className="h-4 w-4 text-red-600" />
                      )}
                      <span className="text-sm text-gray-600">
                        {review.wouldRecommend
                          ? "Recommends this product"
                          : "Does not recommend this product"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Helpfulness */}
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center space-x-4">
                    <button
                      onClick={() => handleLike(review._id)}
                      disabled={!user || likeMutation.isLoading}
                      className={`flex items-center space-x-1 text-sm transition-colors ${
                        review.isLikedByUser ? "text-blue-600" : "text-gray-500 hover:text-blue-600"
                      } disabled:opacity-50`}
                      title={user ? "Mark as helpful" : "Log in to mark as helpful"}
                    >
                      <ThumbsUp
                        className={`h-4 w-4 ${
                          review.isLikedByUser ? "text-blue-600 fill-current" : ""
                        }`}
                      />
                      <span>Helpful ({review.likesCount || 0})</span>
                    </button>
                  </div>

                  {review.adminResponse && (
                    <span className="text-xs text-blue-600 font-medium">Seller Responded</span>
                  )}
                </div>

                {/* Admin Response */}
                {review.adminResponse && (
                  <div className="mt-4 bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-sm font-medium text-blue-800">Response from Seller:</span>
                      <span className="text-xs text-blue-600">
                        {formatDate(review.adminResponse.createdAt)}
                      </span>
                    </div>
                    <p className="text-blue-700 text-sm">{review.adminResponse.message}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Review Form Modal */}
      {showReviewForm && (
        <Modal
          isOpen={showReviewForm}
          onClose={() => {
            setShowReviewForm(false);
            setEditingReview(null);
          }}
          size="lg"
        >
          <ReviewForm
            productId={productId}
            existingReview={editingReview}
            onCancel={() => {
              setShowReviewForm(false);
              setEditingReview(null);
            }}
            onUpdate={updateMutation.mutate}
            isUpdating={updateMutation.isLoading}
          />
        </Modal>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <Modal
          isOpen={showDeleteModal}
          onClose={() => {
            setShowDeleteModal(false);
            setReviewToDelete(null);
          }}
          variant="confirm"
          title="Delete Review"
          message="Are you sure you want to delete this review? This action cannot be undone."
          onConfirm={confirmDelete}
          confirmText="Delete"
          confirmVariant="danger"
          isLoading={deleteMutation.isLoading}
        />
      )}
    </div>
  );
};

export default ReviewList;