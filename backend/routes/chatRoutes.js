const express = require("express")
const router = express.Router()
const chatController = require("../controllers/ChatController")
const { auth } = require("../middleware/auth")

// Routes protégées (utilisateur connecté)
router.use(auth)

// Démarrer une conversation
router.post("/conversations", chatController.startConversation)

// Envoyer un message
router.post("/conversations/:conversationId/messages", chatController.sendMessage)

// Récupérer les conversations de l'utilisateur
router.get("/conversations", chatController.getUserConversations)

// Récupérer les messages d'une conversation
router.get("/conversations/:conversationId/messages", chatController.getConversationMessages)

// Évaluer une conversation
router.post("/conversations/:conversationId/rate", chatController.rateConversation)

// Fermer une conversation
router.patch("/conversations/:conversationId/close", chatController.closeConversation)

module.exports = router
