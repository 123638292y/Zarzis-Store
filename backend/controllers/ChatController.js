const ChatConversation = require("../models/ChatConversation")
const ChatMessage = require("../models/ChatMessage")
const Product = require("../models/Product")
const Order = require("../models/Order")
const User = require("../models/User")
const { v4: uuidv4 } = require("uuid")

// Système de réponses automatiques
const botResponses = {
  greeting: [
    "Bonjour ! 👋 Comment puis-je vous aider aujourd'hui ?",
    "Salut ! Je suis votre assistant virtuel. En quoi puis-je vous être utile ?",
    "Bienvenue ! Je suis là pour répondre à vos questions. Que puis-je faire pour vous ?",
  ],

  product_inquiry: [
    "Je peux vous aider à trouver des produits ! Quel type de produit recherchez-vous ?",
    "Parfait ! Dites-moi ce que vous cherchez et je vous aiderai à le trouver.",
    "Je vais vous aider à trouver le produit parfait. Pouvez-vous me donner plus de détails ?",
  ],

  order_status: [
    "Je peux vérifier le statut de votre commande. Pouvez-vous me donner votre numéro de commande ?",
    "Pour consulter votre commande, j'aurai besoin de votre numéro de commande ou email.",
    "Bien sûr ! Donnez-moi votre numéro de commande et je vérifierai son statut.",
  ],

  payment_help: [
    "Je peux vous aider avec les questions de paiement. Quel est votre problème ?",
    "Concernant les paiements, que puis-je clarifier pour vous ?",
    "Je suis là pour vous aider avec les questions de facturation et paiement.",
  ],

  shipping_info: [
    "Pour les informations de livraison, que souhaitez-vous savoir ?",
    "Je peux vous renseigner sur nos options de livraison. Que voulez-vous savoir ?",
    "Concernant la livraison, comment puis-je vous aider ?",
  ],

  default: [
    "Je ne suis pas sûr de comprendre. Pouvez-vous reformuler votre question ?",
    "Hmm, je n'ai pas bien saisi. Pouvez-vous être plus précis ?",
    "Désolé, je ne comprends pas bien. Pouvez-vous m'expliquer différemment ?",
  ],

  human_transfer: [
    "Je vais vous mettre en contact avec un de nos agents. Veuillez patienter...",
    "Un agent va prendre en charge votre demande. Merci de patienter.",
    "Je transfère votre conversation à un agent humain qui pourra mieux vous aider.",
  ],
}

// Détection d'intention simple
const detectIntent = (message) => {
  const text = message.toLowerCase()

  if (text.includes("bonjour") || text.includes("salut") || text.includes("hello")) {
    return "greeting"
  }

  if (text.includes("produit") || text.includes("article") || text.includes("cherche") || text.includes("trouve")) {
    return "product_inquiry"
  }

  if (text.includes("commande") || text.includes("order") || text.includes("statut") || text.includes("suivi")) {
    return "order_status"
  }

  if (text.includes("paiement") || text.includes("payment") || text.includes("carte") || text.includes("facture")) {
    return "payment_help"
  }

  if (text.includes("livraison") || text.includes("shipping") || text.includes("délai") || text.includes("transport")) {
    return "shipping_info"
  }

  if (text.includes("agent") || text.includes("humain") || text.includes("personne") || text.includes("aide")) {
    return "human_transfer"
  }

  return "default"
}

// Générer une réponse automatique
const generateBotResponse = async (message, conversation) => {
  const intent = detectIntent(message)
  const responses = botResponses[intent] || botResponses.default
  const response = responses[Math.floor(Math.random() * responses.length)]

  // Réponses spéciales basées sur l'intention
  if (intent === "product_inquiry") {
    const products = await Product.find({ isActive: true }).limit(3)
    if (products.length > 0) {
      return {
        message: response,
        quickReplies: products.map((p) => p.name),
        suggestions: products.map((p) => ({
          id: p._id,
          name: p.name,
          price: p.price,
          image: p.images[0]?.url,
        })),
      }
    }
  }

  if (intent === "order_status") {
    return {
      message: response,
      quickReplies: ["Vérifier ma commande", "Problème de livraison", "Modifier ma commande"],
    }
  }

  if (intent === "human_transfer") {
    // Marquer pour transfert vers agent
    await ChatConversation.findByIdAndUpdate(conversation._id, {
      status: "transferred",
      priority: "high",
    })
  }

  return { message: response }
}

const chatController = {
  // Démarrer une nouvelle conversation
  startConversation: async (req, res) => {
    try {
      const { message, metadata } = req.body
      const userId = req.user?.id

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: "Utilisateur non authentifié",
        })
      }

      const sessionId = uuidv4()

      // Créer la conversation
      const conversation = new ChatConversation({
        user: userId,
        sessionId,
        metadata: {
          userAgent: req.headers["user-agent"],
          ipAddress: req.ip,
          ...metadata,
        },
      })

      await conversation.save()

      // Créer le premier message utilisateur
      const userMessage = new ChatMessage({
        conversation: conversation._id,
        sender: userId,
        senderType: "user",
        message,
      })

      await userMessage.save()

      // Générer réponse automatique
      const botResponseData = await generateBotResponse(message, conversation)

      const botMessage = new ChatMessage({
        conversation: conversation._id,
        senderType: "bot",
        message: botResponseData.message,
        metadata: {
          intent: detectIntent(message),
          quickReplies: botResponseData.quickReplies,
          suggestions: botResponseData.suggestions,
        },
      })

      await botMessage.save()

      res.json({
        success: true,
        data: {
          conversation,
          messages: [userMessage, botMessage],
        },
      })
    } catch (error) {
      console.error("Erreur démarrage conversation:", error)
      res.status(500).json({
        success: false,
        message: "Erreur lors du démarrage de la conversation",
      })
    }
  },

  // Envoyer un message
  sendMessage: async (req, res) => {
    try {
      const { conversationId } = req.params
      const { message, messageType = "text" } = req.body
      const userId = req.user?.id

      const conversation = await ChatConversation.findById(conversationId)
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation non trouvée",
        })
      }

      // Vérifier que l'utilisateur est propriétaire de la conversation
      if (conversation.user.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: "Accès non autorisé",
        })
      }

      // Créer le message utilisateur
      const userMessage = new ChatMessage({
        conversation: conversationId,
        sender: userId,
        senderType: "user",
        message,
        messageType,
      })

      await userMessage.save()

      // Mettre à jour l'activité de la conversation
      conversation.lastActivity = new Date()
      await conversation.save()

      // Générer réponse automatique si pas d'agent assigné
      let botMessage = null
      if (!conversation.assignedAgent && conversation.status === "active") {
        const botResponseData = await generateBotResponse(message, conversation)

        botMessage = new ChatMessage({
          conversation: conversationId,
          senderType: "bot",
          message: botResponseData.message,
          metadata: {
            intent: detectIntent(message),
            quickReplies: botResponseData.quickReplies,
            suggestions: botResponseData.suggestions,
          },
        })

        await botMessage.save()
      }

      const response = {
        success: true,
        data: {
          userMessage,
          ...(botMessage && { botMessage }),
        },
      }

      res.json(response)
    } catch (error) {
      console.error("Erreur envoi message:", error)
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'envoi du message",
      })
    }
  },

  // Récupérer les conversations de l'utilisateur
  getUserConversations: async (req, res) => {
    try {
      const userId = req.user?.id
      const { page = 1, limit = 10 } = req.query

      const conversations = await ChatConversation.find({ user: userId })
        .populate("assignedAgent", "name email")
        .sort({ lastActivity: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)

      const total = await ChatConversation.countDocuments({ user: userId })

      res.json({
        success: true,
        data: {
          conversations,
          pagination: {
            page: Number.parseInt(page),
            limit: Number.parseInt(limit),
            total,
            pages: Math.ceil(total / limit),
          },
        },
      })
    } catch (error) {
      console.error("Erreur récupération conversations:", error)
      res.status(500).json({
        success: false,
        message: "Erreur lors de la récupération des conversations",
      })
    }
  },

  // Récupérer les messages d'une conversation
  getConversationMessages: async (req, res) => {
    try {
      const { conversationId } = req.params
      const { page = 1, limit = 50 } = req.query
      const userId = req.user?.id

      const conversation = await ChatConversation.findById(conversationId)
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation non trouvée",
        })
      }

      // Vérifier l'accès
      if (conversation.user.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: "Accès non autorisé",
        })
      }

      const messages = await ChatMessage.find({
        conversation: conversationId,
        deletedAt: { $exists: false },
      })
        .populate("sender", "name email avatar")
        .sort({ createdAt: 1 })
        .limit(limit * 1)
        .skip((page - 1) * limit)

      // Marquer les messages comme lus
      await ChatMessage.updateMany(
        {
          conversation: conversationId,
          senderType: { $ne: "user" },
          isRead: false,
        },
        {
          isRead: true,
          readAt: new Date(),
        },
      )

      res.json({
        success: true,
        data: {
          conversation,
          messages,
        },
      })
    } catch (error) {
      console.error("Erreur récupération messages:", error)
      res.status(500).json({
        success: false,
        message: "Erreur lors de la récupération des messages",
      })
    }
  },

  // Évaluer la conversation
  rateConversation: async (req, res) => {
    try {
      const { conversationId } = req.params
      const { rating, feedback } = req.body
      const userId = req.user?.id

      const conversation = await ChatConversation.findById(conversationId)
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation non trouvée",
        })
      }

      if (conversation.user.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: "Accès non autorisé",
        })
      }

      conversation.satisfaction = {
        rating,
        feedback,
        ratedAt: new Date(),
      }

      await conversation.save()

      res.json({
        success: true,
        message: "Évaluation enregistrée avec succès",
      })
    } catch (error) {
      console.error("Erreur évaluation conversation:", error)
      res.status(500).json({
        success: false,
        message: "Erreur lors de l'évaluation",
      })
    }
  },

  // Fermer une conversation
  closeConversation: async (req, res) => {
    try {
      const { conversationId } = req.params
      const userId = req.user?.id

      const conversation = await ChatConversation.findById(conversationId)
      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation non trouvée",
        })
      }

      if (conversation.user.toString() !== userId) {
        return res.status(403).json({
          success: false,
          message: "Accès non autorisé",
        })
      }

      conversation.status = "closed"
      await conversation.save()

      res.json({
        success: true,
        message: "Conversation fermée avec succès",
      })
    } catch (error) {
      console.error("Erreur fermeture conversation:", error)
      res.status(500).json({
        success: false,
        message: "Erreur lors de la fermeture",
      })
    }
  },
}

module.exports = chatController
