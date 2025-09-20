const stripe = require("stripe")(process.env.STRIPE_SECRET_KEY)
const PaymentMethod = require("../models/PaymentMethod")
const Order = require("../models/Order")

class PaymentController {
  // Create payment intent
  async createPaymentIntent(req, res) {
    try {
      const { amount, currency = "usd", paymentMethodId, saveCard = false } = req.body

      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        customer: req.user.stripeCustomerId,
        payment_method: paymentMethodId,
        confirmation_method: "manual",
        confirm: true,
        return_url: `${process.env.CLIENT_URL}/orders`,
      })

      // Save payment method if requested
      if (saveCard && paymentMethodId) {
        await this.savePaymentMethod(req.user.userId, paymentMethodId)
      }

      res.json({
        success: true,
        paymentIntent: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          client_secret: paymentIntent.client_secret,
        },
      })
    } catch (error) {
      console.error("Create payment intent error:", error)
      res.status(500).json({
        success: false,
        message: error.message || "Payment failed",
      })
    }
  }

  // Get saved payment methods
  async getPaymentMethods(req, res) {
    try {
      const paymentMethods = await PaymentMethod.find({
        user: req.user.userId,
        isActive: true,
      }).sort({ isDefault: -1, createdAt: -1 })

      res.json({
        success: true,
        paymentMethods,
      })
    } catch (error) {
      console.error("Get payment methods error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Save payment method
  async savePaymentMethod(userId, stripePaymentMethodId) {
    try {
      const stripePaymentMethod = await stripe.paymentMethods.retrieve(stripePaymentMethodId)

      const paymentMethod = new PaymentMethod({
        user: userId,
        type: "card",
        provider: "stripe",
        providerPaymentMethodId: stripePaymentMethodId,
        cardDetails: {
          last4: stripePaymentMethod.card.last4,
          brand: stripePaymentMethod.card.brand,
          expiryMonth: stripePaymentMethod.card.exp_month,
          expiryYear: stripePaymentMethod.card.exp_year,
        },
      })

      await paymentMethod.save()
      return paymentMethod
    } catch (error) {
      console.error("Save payment method error:", error)
      throw error
    }
  }

  // Delete payment method
  async deletePaymentMethod(req, res) {
    try {
      const { paymentMethodId } = req.params

      const paymentMethod = await PaymentMethod.findOne({
        _id: paymentMethodId,
        user: req.user.userId,
      })

      if (!paymentMethod) {
        return res.status(404).json({
          success: false,
          message: "Payment method not found",
        })
      }

      // Delete from Stripe
      await stripe.paymentMethods.detach(paymentMethod.providerPaymentMethodId)

      // Delete from database
      await PaymentMethod.findByIdAndDelete(paymentMethodId)

      res.json({
        success: true,
        message: "Payment method deleted successfully",
      })
    } catch (error) {
      console.error("Delete payment method error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Set default payment method
  async setDefaultPaymentMethod(req, res) {
    try {
      const { paymentMethodId } = req.params

      // Remove default from all payment methods
      await PaymentMethod.updateMany({ user: req.user.userId }, { isDefault: false })

      // Set new default
      await PaymentMethod.findOneAndUpdate({ _id: paymentMethodId, user: req.user.userId }, { isDefault: true })

      res.json({
        success: true,
        message: "Default payment method updated",
      })
    } catch (error) {
      console.error("Set default payment method error:", error)
      res.status(500).json({
        success: false,
        message: "Server error",
      })
    }
  }

  // Process refund
  async processRefund(req, res) {
    try {
      const { orderId, amount, reason } = req.body

      const order = await Order.findById(orderId)
      if (!order) {
        return res.status(404).json({
          success: false,
          message: "Order not found",
        })
      }

      const refund = await stripe.refunds.create({
        payment_intent: order.paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
        reason: reason || "requested_by_customer",
      })

      // Update order status
      order.status = amount ? "partially_refunded" : "refunded"
      order.refunds.push({
        refundId: refund.id,
        amount: refund.amount / 100,
        reason: refund.reason,
        status: refund.status,
      })
      await order.save()

      res.json({
        success: true,
        refund: {
          id: refund.id,
          amount: refund.amount / 100,
          status: refund.status,
        },
      })
    } catch (error) {
      console.error("Process refund error:", error)
      res.status(500).json({
        success: false,
        message: "Refund failed",
      })
    }
  }
}

module.exports = new PaymentController()
