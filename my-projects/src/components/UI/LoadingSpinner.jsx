import { Loader2 } from "lucide-react"

const LoadingSpinner = ({ size = "md", color = "blue", text = "", className = "", fullScreen = false }) => {
  const sizeClasses = {
    xs: "h-3 w-3",
    sm: "h-4 w-4",
    md: "h-6 w-6",
    lg: "h-8 w-8",
    xl: "h-12 w-12",
  }

  const colorClasses = {
    blue: "text-blue-600",
    gray: "text-gray-600",
    white: "text-white",
    green: "text-green-600",
    red: "text-red-600",
  }

  const spinnerContent = (
    <div className={`flex flex-col items-center justify-center ${className}`}>
      <Loader2 className={`animate-spin ${sizeClasses[size]} ${colorClasses[color]}`} />
      {text && <p className={`mt-2 text-sm ${colorClasses[color]}`}>{text}</p>}
    </div>
  )

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-white bg-opacity-75 flex items-center justify-center z-50">{spinnerContent}</div>
    )
  }

  return spinnerContent
}

// Specialized loading components
export const PageLoader = ({ text = "Loading..." }) => (
  <div className="flex items-center justify-center min-h-[400px]">
    <LoadingSpinner size="lg" text={text} />
  </div>
)

export const ButtonLoader = ({ size = "sm" }) => <LoadingSpinner size={size} color="white" />

export const CardLoader = () => (
  <div className="animate-pulse">
    <div className="bg-gray-200 h-48 rounded-lg mb-4"></div>
    <div className="space-y-2">
      <div className="bg-gray-200 h-4 rounded w-3/4"></div>
      <div className="bg-gray-200 h-4 rounded w-1/2"></div>
    </div>
  </div>
)

export const TableLoader = ({ rows = 5, cols = 4 }) => (
  <div className="animate-pulse space-y-4">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex space-x-4">
        {Array.from({ length: cols }).map((_, j) => (
          <div key={j} className="bg-gray-200 h-4 rounded flex-1"></div>
        ))}
      </div>
    ))}
  </div>
)

export default LoadingSpinner
