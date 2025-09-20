

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "react-query"
import { paymentAPI } from "../../services/api"
import { CreditCard, Plus, Trash2, Check } from "lucide-react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, CardElement, useStripe, useElements } from "@stripe/react-stripe-js"
import toast from "react-hot-toast"

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY)

const AddPaymentMethodForm = ({ onSuccess, onCancel }) => {
  const stripe = useStripe()
  const elements = useElements()
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setIsLoading(true)
    try {
      const cardElement = elements.getElement(CardElement)
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: cardElement,
      })

      if (error) {
        toast.error(error.message)
        return
      }

      // Save payment method to backend
      await paymentAPI.savePaymentMethod(paymentMethod.id)

      toast.success("Payment method added successfully!")
      onSuccess()
    } catch (error) {
      toast.error("Failed to add payment method")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-4 border border-gray-300 rounded-lg">
        <CardElement
          options={{
            style: {
              base: {
                fontSize: "16px",
                color: "#424770",
                "::placeholder": {
                  color: "#aab7c4",
                },
              },
            },
          }}
        />
      </div>
      <div className="flex space-x-4">
        <button
          type="submit"
          disabled={!stripe || isLoading}
          className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? "Adding..." : "Add Payment Method"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

const PaymentMethods = () => {
  const [showAddForm, setShowAddForm] = useState(false)
  const queryClient = useQueryClient()

  const { data: paymentMethods, isLoading } = useQuery("paymentMethods", paymentAPI.getPaymentMethods)

  const deletePaymentMethodMutation = useMutation(paymentAPI.deletePaymentMethod, {
    onSuccess: () => {
      queryClient.invalidateQueries("paymentMethods")
      toast.success("Payment method deleted")
    },
    onError: () => {
      toast.error("Failed to delete payment method")
    },
  })

  const setDefaultMutation = useMutation(paymentAPI.setDefaultPaymentMethod, {
    onSuccess: () => {
      queryClient.invalidateQueries("paymentMethods")
      toast.success("Default payment method updated")
    },
    onError: () => {
      toast.error("Failed to update default payment method")
    },
  })

  const handleAddSuccess = () => {
    setShowAddForm(false)
    queryClient.invalidateQueries("paymentMethods")
  }

  if (isLoading) {
    return <div className="animate-pulse">Loading payment methods...</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Payment Methods</h3>
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Add Payment Method</span>
          </button>
        )}
      </div>

      {showAddForm && (
        <div className="bg-gray-50 p-6 rounded-lg">
          <h4 className="text-md font-medium text-gray-900 mb-4">Add New Payment Method</h4>
          <Elements stripe={stripePromise}>
            <AddPaymentMethodForm onSuccess={handleAddSuccess} onCancel={() => setShowAddForm(false)} />
          </Elements>
        </div>
      )}

      <div className="space-y-4">
        {paymentMethods?.data?.paymentMethods?.map((method) => (
          <div
            key={method._id}
            className={`p-4 border rounded-lg ${method.isDefault ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <CreditCard className="h-6 w-6 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">**** **** **** {method.cardDetails.last4}</p>
                  <p className="text-sm text-gray-600">
                    {method.cardDetails.brand.toUpperCase()} • Expires {method.cardDetails.expiryMonth}/
                    {method.cardDetails.expiryYear}
                  </p>
                </div>
                {method.isDefault && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    <Check className="h-3 w-3 mr-1" />
                    Default
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2">
                {!method.isDefault && (
                  <button
                    onClick={() => setDefaultMutation.mutate(method._id)}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    Set as Default
                  </button>
                )}
                <button
                  onClick={() => deletePaymentMethodMutation.mutate(method._id)}
                  className="p-2 text-red-600 hover:text-red-800"
                  title="Delete payment method"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}

        {paymentMethods?.data?.paymentMethods?.length === 0 && !showAddForm && (
          <div className="text-center py-8">
            <CreditCard className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <p className="text-gray-600">No payment methods saved</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default PaymentMethods
