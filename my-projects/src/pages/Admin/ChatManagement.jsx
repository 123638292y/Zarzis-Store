"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  MessageSquare,
  Users,
  Clock,
  CheckCircle,
  Search,
  Eye,
  MessageCircle,
  Star,
  TrendingUp,
} from "lucide-react"
import { adminChatAPI } from "../../services/api"
import LoadingSpinner from "../../components/UI/LoadingSpinner"
import toast from "react-hot-toast"

const ChatManagement = () => {
  const [filters, setFilters] = useState({
    status: "all",
    priority: "all",
    category: "all",
    search: "",
  })
  const [currentPage, setCurrentPage] = useState(1)
  const [selectedConversation, setSelectedConversation] = useState(null)

  // Fetch chat stats
  const { data: stats } = useQuery({
    queryKey: ["chat-stats"],
    queryFn: () => adminChatAPI.getChatStats(),
  })

  // Fetch conversations
  const { data: conversationsData, isLoading } = useQuery({
    queryKey: ["chat-conversations", currentPage, filters],
    queryFn: () => adminChatAPI.getChatConversations({
      page: currentPage,
      ...filters,
    }),
  })

  const getStatusColor = (status) => {
    const colors = {
      active: "bg-green-100 text-green-800",
      resolved: "bg-blue-100 text-blue-800",
      transferred: "bg-yellow-100 text-yellow-800",
      closed: "bg-gray-100 text-gray-800",
    }
    return colors[status] || "bg-gray-100 text-gray-800"
  }

  const getPriorityColor = (priority) => {
    const colors = {
      low: "bg-gray-100 text-gray-800",
      medium: "bg-blue-100 text-blue-800",
      high: "bg-orange-100 text-orange-800",
      urgent: "bg-red-100 text-red-800",
    }
    return colors[priority] || "bg-gray-100 text-gray-800"
  }

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (isLoading && !conversationsData) {
    return <LoadingSpinner />
  }

  const conversations = conversationsData?.data?.conversations || []
  const totalPages = conversationsData?.data?.pagination?.pages || 1

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gestion du Chat</h1>
          <p className="text-gray-600">Gérez les conversations et le support client</p>
        </div>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Conversations Actives" 
          value={stats?.data?.activeConversations || 0} 
          icon={<MessageSquare className="h-8 w-8 text-blue-600" />} 
          trend="+12%" 
        />
        <StatCard 
          title="Temps de Réponse Moyen" 
          value={stats?.data?.avgResponseTime || "2m"} 
          icon={<Clock className="h-8 w-8 text-orange-600" />} 
          trend="-15%" 
        />
        <StatCard 
          title="Satisfaction Client" 
          value={`${stats?.data?.satisfaction || "4.8"}/5`} 
          icon={<Star className="h-8 w-8 text-yellow-600" />} 
          trend="+0.2" 
        />
        <StatCard 
          title="Conversations Résolues" 
          value={stats?.data?.resolvedConversations || 0} 
          icon={<CheckCircle className="h-8 w-8 text-green-600" />} 
          trend="+8%" 
        />
      </div>

      {/* Filtres */}
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <FilterInput 
            label="Recherche" 
            icon={<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />} 
            value={filters.search} 
            onChange={(e) => setFilters({ ...filters, search: e.target.value })} 
          />
          <SelectFilter 
            label="Statut" 
            value={filters.status} 
            options={["all", "active", "resolved", "transferred", "closed"]} 
            onChange={(val) => setFilters({ ...filters, status: val })} 
          />
          <SelectFilter 
            label="Priorité" 
            value={filters.priority} 
            options={["all", "low", "medium", "high", "urgent"]} 
            onChange={(val) => setFilters({ ...filters, priority: val })} 
          />
          <SelectFilter 
            label="Catégorie" 
            value={filters.category} 
            options={["all", "general", "product", "order", "payment", "shipping", "technical", "complaint"]} 
            onChange={(val) => setFilters({ ...filters, category: val })} 
          />
        </div>
      </div>

      {/* Liste des conversations */}
      <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Conversations Récentes</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                {["Utilisateur", "Sujet", "Statut", "Priorité", "Dernière Activité", "Actions"].map((col) => (
                  <th key={col} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {conversations.map((conversation) => (
                <tr key={conversation._id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <Users className="h-5 w-5 text-blue-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {conversation.user?.name || "Utilisateur"}
                        </div>
                        <div className="text-sm text-gray-500">{conversation.user?.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{conversation.category}</div>
                    <div className="text-sm text-gray-500">Session: {conversation.sessionId?.slice(0, 8) || 'N/A'}...</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(conversation.status)}`}>
                      {conversation.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getPriorityColor(conversation.priority)}`}>
                      {conversation.priority}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(conversation.lastActivity)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => setSelectedConversation(conversation)}
                      className="text-blue-600 hover:text-blue-900 mr-3"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button className="text-green-600 hover:text-green-900">
                      <MessageCircle className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Page {currentPage} sur {totalPages}
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50"
              >
                Précédent
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-300 rounded text-sm disabled:opacity-50"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Composants internes
const StatCard = ({ title, value, icon, trend }) => (
  <div className="bg-white p-6 rounded-lg shadow-sm border">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">{title}</p>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
      </div>
      {icon}
    </div>
    <div className="mt-2 flex items-center text-sm">
      <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
      <span className="text-green-600">{trend} ce mois</span>
    </div>
  </div>
)

const FilterInput = ({ label, icon, value, onChange }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
    <div className="relative">
      {icon}
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder="Rechercher..."
        className="pl-10 w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  </div>
)

const SelectFilter = ({ label, value, options, onChange }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt === "all" ? `Tous les ${label.toLowerCase()}` : opt.charAt(0).toUpperCase() + opt.slice(1)}
        </option>
      ))}
    </select>
  </div>
)

export default ChatManagement