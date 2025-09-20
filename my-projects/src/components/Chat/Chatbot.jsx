
import { useState, useEffect } from "react"
import { MessageCircle, X, Send, Bot, User, Star, Minimize2, Maximize2 } from "lucide-react"
import { useAuth } from "../../contexts/AuthContext"
import { chatAPI } from "../../services/api"
import toast from "react-hot-toast"

const Chatbot = () => {
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [isMinimized, setIsMinimized] = useState(false)
  const [messages, setMessages] = useState([])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [currentConversation, setCurrentConversation] = useState(null)
  const [showRating, setShowRating] = useState(false)
  const [rating, setRating] = useState(0)
  const [feedback, setFeedback] = useState("") 
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Auto-scroll vers le bas
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Focus sur l'input quand le chat s'ouvre
  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus()
    }
  }, [isOpen, isMinimized])

  // Démarrer une nouvelle conversation
  const startConversation = async (message) => {
    try {
      setIsLoading(true)
      const response = await chatAPI.startConversation({
        message,
        metadata: {
          language: "fr",
          referrer: window.location.href,
        },
      })

      if (response.data.success) {
        setCurrentConversation(response.data.data.conversation)
        setMessages(response.data.data.messages)
      }
    } catch (error) {
      console.error("Erreur démarrage conversation:", error)
      toast.error("Erreur lors du démarrage de la conversation")
    } finally {
      setIsLoading(false)
    }
  }

  // Envoyer un message
  const sendMessage = async (message) => {
    if (!message.trim()) return

    try {
      setIsLoading(true)

      // Ajouter le message utilisateur immédiatement
      const userMessage = {
        _id: Date.now(),
        message,
        senderType: "user",
        createdAt: new Date(),
        sender: user,
      }

      setMessages((prev) => [...prev, userMessage])
      setInputMessage("")

      let response
      if (currentConversation) {
        response = await chatAPI.sendMessage(currentConversation._id, { message })
      } else {
        response = await startConversation(message)
        return
      }

      if (response.data.success) {
        const newMessages = []
        if (response.data.data.userMessage) {
          // Remplacer le message temporaire par le vrai
          setMessages((prev) => prev.map((msg) => (msg._id === userMessage._id ? response.data.data.userMessage : msg)))
        }

        if (response.data.data.botMessage) {
          setMessages((prev) => [...prev, response.data.data.botMessage])
        }
      }
    } catch (error) {
      console.error("Erreur envoi message:", error)
      toast.error("Erreur lors de l'envoi du message")
      // Retirer le message temporaire en cas d'erreur
      setMessages((prev) => prev.filter((msg) => msg._id !== userMessage._id))
    } finally {
      setIsLoading(false)
    }
  }

  // Gérer l'envoi du formulaire
  const handleSubmit = (e) => {
    e.preventDefault()
    if (inputMessage.trim() && !isLoading) {
      sendMessage(inputMessage)
    }
  }

  // Utiliser une réponse rapide
  const handleQuickReply = (reply) => {
    sendMessage(reply)
  }

  // Évaluer la conversation
  const submitRating = async () => {
    try {
      await chatAPI.rateConversation(currentConversation._id, {
        rating,
        feedback,
      })
      toast.success("Merci pour votre évaluation !")
      setShowRating(false)
      setRating(0)
      setFeedback("")
    } catch (error) {
      console.error("Erreur évaluation:", error)
      toast.error("Erreur lors de l'évaluation")
    }
  }

  // Fermer la conversation
  const closeConversation = async () => {
    if (currentConversation) {
      try {
        await chatAPI.closeConversation(currentConversation._id)
        setShowRating(true)
      } catch (error) {
        console.error("Erreur fermeture:", error)
      }
    }
    setIsOpen(false)
    setMessages([])
    setCurrentConversation(null)
  }

  // Formater l'heure
  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (!user) return null

  return (
    <>
      {/* Bouton flottant */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-all duration-300 hover:scale-110 z-50"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}

      {/* Fenêtre de chat */}
      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 bg-white rounded-lg shadow-2xl border z-50 transition-all duration-300 ${
            isMinimized ? "w-80 h-16" : "w-96 h-[500px]"
          }`}
        >
          {/* Header */}
          <div className="bg-blue-600 text-white p-4 rounded-t-lg flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="h-5 w-5" />
              <div>
                <h3 className="font-semibold">Assistant virtuel</h3>
                {!isMinimized && (
                  <p className="text-xs text-blue-100">En ligne • Répond généralement en quelques secondes</p>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="text-white hover:text-blue-200 transition-colors"
              >
                {isMinimized ? <Maximize2 className="h-4 w-4" /> : <Minimize2 className="h-4 w-4" />}
              </button>
              <button onClick={closeConversation} className="text-white hover:text-blue-200 transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Messages */}
              <div className="flex-1 p-4 h-80 overflow-y-auto bg-gray-50">
                {messages.length === 0 && (
                  <div className="text-center text-gray-500 mt-8">
                    <Bot className="h-12 w-12 mx-auto mb-4 text-blue-600" />
                    <p className="text-sm">Bonjour ! Comment puis-je vous aider aujourd'hui ?</p>
                  </div>
                )}

                {messages.map((message, index) => (
                  <div
                    key={message._id || index}
                    className={`mb-4 flex ${message.senderType === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.senderType === "user" ? "bg-blue-600 text-white" : "bg-white text-gray-800 border"
                      }`}
                    >
                      <div className="flex items-start space-x-2">
                        {message.senderType !== "user" && <Bot className="h-4 w-4 mt-1 text-blue-600 flex-shrink-0" />}
                        <div className="flex-1">
                          <p className="text-sm">{message.message}</p>
                          <p
                            className={`text-xs mt-1 ${
                              message.senderType === "user" ? "text-blue-100" : "text-gray-500"
                            }`}
                          >
                            {formatTime(message.createdAt)}
                          </p>
                        </div>
                        {message.senderType === "user" && <User className="h-4 w-4 mt-1 text-blue-100 flex-shrink-0" />}
                      </div>

                      {/* Réponses rapides */}
                      {message.metadata?.quickReplies && (
                        <div className="mt-2 space-y-1">
                          {message.metadata.quickReplies.map((reply, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleQuickReply(reply)}
                              className="block w-full text-left text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 px-2 py-1 rounded border transition-colors"
                            >
                              {reply}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Suggestions de produits */}
                      {message.metadata?.suggestions && (
                        <div className="mt-2 space-y-2">
                          {message.metadata.suggestions.map((product, idx) => (
                            <div key={idx} className="bg-gray-50 p-2 rounded border text-xs">
                              <div className="flex items-center space-x-2">
                                {product.image && (
                                  <img
                                    src={product.image || "/placeholder.svg"}
                                    alt={product.name}
                                    className="w-8 h-8 object-cover rounded"
                                  />
                                )}
                                <div>
                                  <p className="font-medium text-gray-800">{product.name}</p>
                                  <p className="text-blue-600">{product.price}€</p>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start mb-4">
                    <div className="bg-white border rounded-lg px-4 py-2 max-w-xs">
                      <div className="flex items-center space-x-2">
                        <Bot className="h-4 w-4 text-blue-600" />
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div
                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                            style={{ animationDelay: "0.1s" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-4 border-t bg-white rounded-b-lg">
                <form onSubmit={handleSubmit} className="flex space-x-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Tapez votre message..."
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={isLoading}
                  />
                  <button
                    type="submit"
                    disabled={!inputMessage.trim() || isLoading}
                    className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white p-2 rounded-lg transition-colors"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      )}

      {/* Modal d'évaluation */}
      {showRating && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold mb-4">Évaluez notre service</h3>

            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">Comment évaluez-vous cette conversation ?</p>
              <div className="flex space-x-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    className={`p-1 ${rating >= star ? "text-yellow-400" : "text-gray-300"}`}
                  >
                    <Star className="h-6 w-6 fill-current" />
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm text-gray-600 mb-2">Commentaire (optionnel)</label>
              <textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                rows="3"
                placeholder="Partagez votre expérience..."
              />
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowRating(false)}
                className="flex-1 border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Passer
              </button>
              <button
                onClick={submitRating}
                disabled={rating === 0}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 text-white py-2 px-4 rounded-lg transition-colors"
              >
                Envoyer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Chatbot
