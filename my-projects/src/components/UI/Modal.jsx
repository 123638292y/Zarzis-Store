

import { useEffect } from "react"
import { X, AlertTriangle, CheckCircle, Info, AlertCircle } from "lucide-react"
import LoadingSpinner from "./LoadingSpinner"

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  size = "md",
  variant = "default",
  message,
  onConfirm,
  onCancel,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmVariant = "primary",
  isLoading = false,
  showCloseButton = true,
  closeOnOverlayClick = true,
  className = "",
}) => {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener("keydown", handleEscape)
      document.body.style.overflow = "hidden"
    }

    return () => {
      document.removeEventListener("keydown", handleEscape)
      document.body.style.overflow = "unset"
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
    full: "max-w-full mx-4",
  }

  const variantIcons = {
    success: <CheckCircle className="h-6 w-6 text-green-600" />,
    warning: <AlertTriangle className="h-6 w-6 text-yellow-600" />,
    error: <AlertCircle className="h-6 w-6 text-red-600" />,
    info: <Info className="h-6 w-6 text-blue-600" />,
  }

  const confirmVariantClasses = {
    primary: "bg-blue-600 hover:bg-blue-700 text-white",
    danger: "bg-red-600 hover:bg-red-700 text-white",
    success: "bg-green-600 hover:bg-green-700 text-white",
    warning: "bg-yellow-600 hover:bg-yellow-700 text-white",
  }

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget && closeOnOverlayClick) {
      onClose()
    }
  }

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm()
    }
  }

  const handleCancel = () => {
    if (onCancel) {
      onCancel()
    } else {
      onClose()
    }
  }

  // Render confirmation modal
  if (variant === "confirm" || variant === "alert") {
    return (
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div
          className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0"
          onClick={handleOverlayClick}
        >
          <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" />

          <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg">
            <div className="flex items-center space-x-3 mb-4">
              {variantIcons[variant === "confirm" ? "warning" : "info"]}
              <h3 className="text-lg font-medium text-gray-900">{title}</h3>
            </div>

            {message && <p className="text-sm text-gray-600 mb-6">{message}</p>}

            <div className="flex justify-end space-x-3">
              <button
                onClick={handleCancel}
                disabled={isLoading}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50"
              >
                {cancelText}
              </button>
              {variant === "confirm" && (
                <button
                  onClick={handleConfirm}
                  disabled={isLoading}
                  className={`px-4 py-2 text-sm font-medium border border-transparent rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 flex items-center space-x-2 ${confirmVariantClasses[confirmVariant]}`}
                >
                  {isLoading && <LoadingSpinner size="sm" color="white" />}
                  <span>{confirmText}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // Render default modal
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:block sm:p-0"
        onClick={handleOverlayClick}
      >
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" />

        <div
          className={`inline-block w-full ${sizeClasses[size]} my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-lg ${className}`}
        >
          {/* Header */}
          {(title || showCloseButton) && (
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                {variant !== "default" && variantIcons[variant]}
                {title && <h3 className="text-lg font-medium text-gray-900">{title}</h3>}
              </div>
              {showCloseButton && (
                <button
                  onClick={onClose}
                  className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          )}

          {/* Content */}
          <div className={title || showCloseButton ? "p-6" : "p-6"}>{children}</div>
        </div>
      </div>
    </div>
  )
}

// Specialized modal components
export const ConfirmModal = ({ isOpen, onClose, onConfirm, title, message, ...props }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    onConfirm={onConfirm}
    title={title}
    message={message}
    variant="confirm"
    {...props}
  />
)

export const AlertModal = ({ isOpen, onClose, title, message, ...props }) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} message={message} variant="alert" {...props} />
)

export default Modal
