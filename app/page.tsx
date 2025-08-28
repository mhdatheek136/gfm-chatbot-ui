"use client"

import { useState, useRef, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { ChatMessage } from "@/components/chat-message"
import { SuggestedPrompts } from "@/components/suggested-prompts"
import { api, isAuthenticated, logout, setAuthToken } from "@/lib/api"
import {
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  MessageSquare,
  Menu,
  X,
  ChevronDown,
  ChevronRight,
  Loader2,
  LogOut,
} from "lucide-react"

interface Chat {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  lastMessageAt?: Date
}

interface Message {
  id: string | number
  content: string
  role: "user" | "assistant"
  timestamp: Date
  feedback?: "LIKE" | "DISLIKE" | "NONE"
  apiMessageId?: number
  isTyping?: boolean // Added isTyping property for typing animation
}

interface SavedPrompt {
  id: string
  name: string
  content: string
  createdAt: Date
}

export default function FinanceChatbot() {
  const router = useRouter()
  const [chats, setChats] = useState<Chat[]>([])
  const [currentChatId, setCurrentChatId] = useState<string | null>(null)
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([])
  const [chatSearchQuery, setChatSearchQuery] = useState("")
  const [promptSearchQuery, setPromptSearchQuery] = useState("")
  const [inputMessage, setInputMessage] = useState("")
  const [isAddPromptOpen, setIsAddPromptOpen] = useState(false)
  const [editingPrompt, setEditingPrompt] = useState<SavedPrompt | null>(null)
  const [newPromptName, setNewPromptName] = useState("")
  const [newPromptContent, setNewPromptContent] = useState("")
  const [editingChatId, setEditingChatId] = useState<string | null>(null)
  const [editingChatTitle, setEditingChatTitle] = useState("")
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isChatSectionCollapsed, setIsChatSectionCollapsed] = useState(false)
  const [isPromptSectionCollapsed, setIsPromptSectionCollapsed] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDemoMode, setIsDemoMode] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [isAuthChecking, setIsAuthChecking] = useState(true)

  const currentChat = chats.find((chat) => chat.id === currentChatId)

  const filteredChats = (chats || [])
    .filter((chat) => chat?.title?.toLowerCase().includes(chatSearchQuery.toLowerCase()))
    .sort((a, b) => {
      const aTime = a?.createdAt?.getTime() || 0
      const bTime = b?.createdAt?.getTime() || 0
      return bTime - aTime
    })

  const filteredPrompts = (savedPrompts || [])
    .filter((prompt) => prompt?.name?.toLowerCase().includes(promptSearchQuery.toLowerCase()))
    .sort((a, b) => {
      const aTime = a?.createdAt?.getTime() || 0
      const bTime = b?.createdAt?.getTime() || 0
      return bTime - aTime
    })

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
    }
  }

  useEffect(() => {
    scrollToBottom()
  }, [currentChat?.messages])

  useEffect(() => {
    loadSessions()
    loadSavedPrompts()
  }, [])

  useEffect(() => {
    const checkAuth = () => {
      if (!isAuthenticated()) {
        router.push("/auth")
        return
      }
      setIsAuthChecking(false)
    }

    checkAuth()
  }, [router])

  useEffect(() => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("finance_chatbot_token")
      if (token) {
        setAuthToken(token)
      }
    }
  }, [])

  const loadSessions = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const sessions = await api.getAllSessions()
      setIsDemoMode(api.isDemoMode())

      const chatsFromSessions: Chat[] = sessions.map((session) => ({
        id: session.session_id,
        title: session.title,
        messages: [],
        createdAt: new Date(session.created_at),
        lastMessageAt: new Date(session.last_message_at),
      }))

      setChats(chatsFromSessions)
    } catch (err) {
      setError("Failed to load chat sessions")
      console.error("Error loading sessions:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const loadChatMessages = async (sessionId: string) => {
    try {
      setIsLoading(true)
      setError(null)
      console.log("[v0] Loading chat messages for session:", sessionId)

      const response = await api.getChatHistory(sessionId)
      console.log("[v0] Chat history response:", response)

      const messages: Message[] =
        response.messages?.flatMap((msg) => {
          if (!msg) return []

          const messages: Message[] = []
          const messageId = msg.id ?? Date.now()

          if (msg.user_message) {
            messages.push({
              id: `${messageId}-user`,
              content: msg.user_message,
              role: "user",
              timestamp: new Date(msg.created_at || new Date().toISOString()),
              apiMessageId: msg.id || undefined,
            })
          }

          if (msg.assistant_message) {
            messages.push({
              id: `${messageId}-assistant`,
              content: msg.assistant_message,
              role: "assistant",
              timestamp: new Date(msg.created_at || new Date().toISOString()),
              feedback: msg.user_feedback || "NONE",
              apiMessageId: msg.id || undefined,
            })
          }

          return messages
        }) || []

      console.log("[v0] Processed messages:", messages)
      setChats((prev) => prev.map((chat) => (chat.id === sessionId ? { ...chat, messages } : chat)))
    } catch (err) {
      setError("Failed to load chat messages")
      console.error("Error loading messages:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const generateDefaultChatTitle = () => {
    const existingNumbers =
      chats
        ?.map((chat) => {
          if (!chat?.title) return 0
          const match = chat.title.match(/^New Chat (\d+)$/)
          return match ? Number.parseInt(match[1]) : 0
        })
        .filter((num) => num > 0) || []

    const nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1
    return `New Chat ${nextNumber}`
  }

  const createNewChat = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const response = await api.createNewSession()
      setIsDemoMode(api.isDemoMode())

      const newChat: Chat = {
        id: response.session_id,
        title: generateDefaultChatTitle(),
        messages: [],
        createdAt: new Date(response.created_at),
      }

      setChats((prev) => [newChat, ...prev])
      setCurrentChatId(newChat.id)
      setTimeout(() => scrollToBottom(), 100)
    } catch (err) {
      setError("Failed to create new chat")
      console.error("Error creating chat:", err)
    } finally {
      setIsLoading(false)
    }
  }

  const deleteChat = async (chatId: string) => {
    if (!chatId) return

    try {
      await api.deleteSession(chatId)
    } catch (err) {
      console.error("Error deleting session:", err)
      setError("Failed to delete chat")
    }

    setChats((prev) => (prev || []).filter((chat) => chat?.id !== chatId))
    if (currentChatId === chatId) {
      setCurrentChatId(null)
    }
  }

  const renameChat = async (chatId: string, newTitle: string) => {
    if (!chatId || !newTitle?.trim()) return

    try {
      await api.updateSessionTitle(chatId, newTitle.trim())
    } catch (err) {
      console.error("Error renaming session:", err)
      setError("Failed to rename chat")
    }

    setChats((prev) => (prev || []).map((chat) => (chat?.id === chatId ? { ...chat, title: newTitle } : chat)))
  }

  const startEditingChat = (chatId: string, currentTitle: string) => {
    setEditingChatId(chatId)
    setEditingChatTitle(currentTitle)
  }

  const saveEditingChat = () => {
    if (editingChatId && editingChatTitle.trim()) {
      renameChat(editingChatId, editingChatTitle.trim())
    }
    setEditingChatId(null)
    setEditingChatTitle("")
  }

  const cancelEditingChat = () => {
    setEditingChatId(null)
    setEditingChatTitle("")
  }

  const sendMessage = async (content: string) => {
    if (!content?.trim() || isSending) return

    let chatId = currentChatId
    if (!chatId) {
      try {
        setIsLoading(true)
        const response = await api.createNewSession()

        const newChat: Chat = {
          id: response.session_id,
          title: content.slice(0, 50) + (content.length > 50 ? "..." : ""),
          messages: [],
          createdAt: new Date(response.created_at || new Date().toISOString()),
        }

        setChats((prev) => [newChat, ...(prev || [])])
        chatId = newChat.id
        setCurrentChatId(chatId)
      } catch (err) {
        setError("Failed to create new chat")
        console.error("Error creating chat:", err)
        return
      } finally {
        setIsLoading(false)
      }
    }

    try {
      setIsSending(true)
      setError(null)
      setInputMessage("")

      const userMessage: Message = {
        id: `temp-user-${Date.now()}`,
        content: content,
        role: "user",
        timestamp: new Date(),
      }

      setChats((prev) =>
        (prev || []).map((chat) =>
          chat.id === chatId ? { ...chat, messages: [...(chat.messages || []), userMessage] } : chat,
        ),
      )

      const typingMessage: Message = {
        id: `temp-typing-${Date.now()}`,
        content: "",
        role: "assistant",
        timestamp: new Date(),
        isTyping: true,
      }

      setChats((prev) =>
        (prev || []).map((chat) =>
          chat.id === chatId ? { ...chat, messages: [...(chat.messages || []), typingMessage] } : chat,
        ),
      )

      const response = await api.sendMessage(chatId, content)

      const messages: Message[] =
        response.messages?.flatMap((msg) => {
          if (!msg) return []

          const messages: Message[] = []
          const messageId = msg.id ?? Date.now()

          if (msg.user_message) {
            messages.push({
              id: `${messageId}-user`,
              content: msg.user_message,
              role: "user",
              timestamp: new Date(msg.created_at || new Date().toISOString()),
              apiMessageId: msg.id || undefined,
            })
          }

          if (msg.assistant_message) {
            messages.push({
              id: `${messageId}-assistant`,
              content: msg.assistant_message,
              role: "assistant",
              timestamp: new Date(msg.created_at || new Date().toISOString()),
              feedback: msg.user_feedback || "NONE",
              apiMessageId: msg.id || undefined,
            })
          }

          return messages
        }) || []

      setChats((prev) => (prev || []).map((chat) => (chat.id === chatId ? { ...chat, messages } : chat)))
    } catch (err) {
      setChats((prev) =>
        (prev || []).map((chat) => {
          if (chat.id === chatId) {
            const filteredMessages = (chat.messages || []).filter((msg) => !msg.id.toString().startsWith("temp-"))

            // Add error message in chat
            const errorMessage: Message = {
              id: `error-${Date.now()}`,
              content: "I'm currently not available. Please try again later or check your connection.",
              role: "assistant",
              timestamp: new Date(),
            }

            return { ...chat, messages: [...filteredMessages, errorMessage] }
          }
          return chat
        }),
      )

      setInputMessage(content)
      console.error("Error sending message:", err)
    } finally {
      setIsSending(false)
    }
  }

  const handleSuggestedPrompt = (prompt: string) => {
    setInputMessage(prompt)
  }

  const selectChat = async (chatId: string) => {
    if (editingChatId === chatId || !chatId) return

    console.log("[v0] Selecting chat:", chatId)
    setCurrentChatId(chatId)
    const chat = chats?.find((c) => c?.id === chatId)
    console.log("[v0] Found chat:", chat)

    if (chat && (!chat.messages || chat.messages.length === 0)) {
      console.log("[v0] Loading messages for empty chat")
      await loadChatMessages(chatId)
    } else {
      console.log("[v0] Chat already has messages:", chat?.messages?.length)
    }

    setTimeout(() => scrollToBottom(), 100)
  }

  const updateMessageFeedback = async (messageId: number, feedback: "yes" | "no" | null) => {
    if (!currentChatId || messageId == null) return

    try {
      await api.updateMessageFeedback(currentChatId, messageId, feedback)

      setChats((prev) =>
        (prev || []).map((chat) =>
          chat?.id === currentChatId
            ? {
                ...chat,
                messages: (chat.messages || []).map((msg) =>
                  msg?.apiMessageId === messageId
                    ? { ...msg, feedback: feedback === "yes" ? "LIKE" : feedback === "no" ? "DISLIKE" : "NONE" }
                    : msg,
                ),
              }
            : chat,
        ),
      )
    } catch (err) {
      setError("Failed to update feedback")
      console.error("Error updating feedback:", err)
    }
  }

  const loadSavedPrompts = async () => {
    try {
      const prompts = await api.getSavedPrompts()
      const convertedPrompts: SavedPrompt[] = prompts.map((prompt) => ({
        id: prompt.id,
        name: prompt.title,
        content: prompt.prompt,
        createdAt: new Date(), // API doesn't return created_at, use current date
      }))
      setSavedPrompts(convertedPrompts)
    } catch (err) {
      console.error("Error loading saved prompts:", err)
    }
  }

  const handlePromptClick = (prompt: SavedPrompt) => {
    if (!prompt?.content) return
    setInputMessage(prompt.content)
  }

  const openEditPrompt = (prompt: SavedPrompt) => {
    setEditingPrompt(prompt)
    setNewPromptName(prompt.name)
    setNewPromptContent(prompt.content)
  }

  const addSavedPrompt = async () => {
    if (!newPromptName.trim() || !newPromptContent.trim()) return

    try {
      const createdPrompt = await api.createSavedPrompt(newPromptContent.trim(), newPromptName.trim())

      const newPrompt: SavedPrompt = {
        id: createdPrompt.id,
        name: createdPrompt.title,
        content: createdPrompt.prompt,
        createdAt: new Date(),
      }

      setSavedPrompts((prev) => [newPrompt, ...prev])
      setNewPromptName("")
      setNewPromptContent("")
      setIsAddPromptOpen(false)
    } catch (err) {
      setError("Failed to create saved prompt")
      console.error("Error creating saved prompt:", err)
    }
  }

  const editSavedPrompt = async () => {
    if (!editingPrompt || !newPromptName.trim() || !newPromptContent.trim()) return

    try {
      // Update both title and query via API
      await api.updateSavedPromptTitle(editingPrompt.id, newPromptName.trim())
      await api.updateSavedPromptQuery(editingPrompt.id, newPromptContent.trim())

      setSavedPrompts((prev) =>
        prev.map((prompt) =>
          prompt.id === editingPrompt.id
            ? { ...prompt, name: newPromptName.trim(), content: newPromptContent.trim() }
            : prompt,
        ),
      )
      setEditingPrompt(null)
      setNewPromptName("")
      setNewPromptContent("")
    } catch (err) {
      setError("Failed to update saved prompt")
      console.error("Error updating saved prompt:", err)
    }
  }

  const deleteSavedPrompt = async (promptId: string) => {
    if (!promptId) return

    try {
      await api.deleteSavedPrompt(promptId)
      setSavedPrompts((prev) => (prev || []).filter((prompt) => prompt?.id !== promptId))
    } catch (err) {
      setError("Failed to delete saved prompt")
      console.error("Error deleting saved prompt:", err)
    }
  }

  const handleLogout = () => {
    logout()
  }

  if (isAuthChecking) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="flex h-screen bg-background">
      {error && (
        <div className="fixed top-4 right-4 bg-destructive text-destructive-foreground p-3 rounded-md shadow-lg z-50">
          {error}
          <Button variant="ghost" size="sm" onClick={() => setError(null)} className="ml-2 h-auto p-1">
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}

      <div
        className={`${isSidebarCollapsed ? "w-0" : "w-80"} border-r border-border flex flex-col transition-all duration-300 overflow-hidden`}
      >
        <div
          className={`${isChatSectionCollapsed ? "h-auto" : "h-1/2"} flex flex-col transition-all duration-200 min-h-0`}
        >
          <div className="p-4 border-b border-border flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsChatSectionCollapsed(!isChatSectionCollapsed)}
                className="flex items-center gap-2 p-0 h-auto font-medium"
              >
                {isChatSectionCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                Chat History
              </Button>
            </div>
            {!isChatSectionCollapsed && (
              <Button onClick={createNewChat} className="w-full justify-start gap-2" disabled={isLoading}>
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                New Chat
              </Button>
            )}
          </div>

          {!isChatSectionCollapsed && (
            <>
              <div className="p-4 flex-shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search chats..."
                    value={chatSearchQuery}
                    onChange={(e) => setChatSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto px-4">
                <div className="space-y-2 pb-4">
                  {filteredChats.map((chat) => (
                    <div
                      key={chat.id}
                      className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer hover:bg-accent ${
                        currentChatId === chat.id ? "bg-accent" : ""
                      }`}
                      onClick={() => selectChat(chat.id)}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <MessageSquare className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                        {editingChatId === chat.id ? (
                          <Input
                            value={editingChatTitle}
                            onChange={(e) => setEditingChatTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault()
                                saveEditingChat()
                              } else if (e.key === "Escape") {
                                e.preventDefault()
                                cancelEditingChat()
                              }
                            }}
                            onBlur={saveEditingChat}
                            className="text-sm h-6 px-1"
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                          <span className="truncate text-sm">{chat.title}</span>
                        )}
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              startEditingChat(chat.id, chat.title)
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Rename
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteChat(chat.id)
                            }}
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <Separator />

        <div
          className={`${isPromptSectionCollapsed ? "h-auto" : "h-1/2"} flex flex-col transition-all duration-200 min-h-0`}
        >
          <div className="p-4 border-b border-border flex-shrink-0">
            <div className="flex items-center justify-between mb-3">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsPromptSectionCollapsed(!isPromptSectionCollapsed)}
                className="flex items-center gap-2 p-0 h-auto font-medium"
              >
                {isPromptSectionCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                Saved Prompts
              </Button>
            </div>
            {!isPromptSectionCollapsed && (
              <Dialog
                open={isAddPromptOpen || !!editingPrompt}
                onOpenChange={(open) => {
                  if (!open) {
                    setIsAddPromptOpen(false)
                    setEditingPrompt(null)
                    setNewPromptName("")
                    setNewPromptContent("")
                  }
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    onClick={() => setIsAddPromptOpen(true)}
                    variant="outline"
                    className="w-full justify-start gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add Saved Prompt
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>{editingPrompt ? "Edit Saved Prompt" : "Add Saved Prompt"}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="prompt-name">Template Name</Label>
                      <Input
                        id="prompt-name"
                        value={newPromptName}
                        onChange={(e) => setNewPromptName(e.target.value)}
                        placeholder="Enter template name..."
                      />
                    </div>
                    <div>
                      <Label htmlFor="prompt-content">Template Text</Label>
                      <Textarea
                        id="prompt-content"
                        value={newPromptContent}
                        onChange={(e) => setNewPromptContent(e.target.value)}
                        placeholder="Enter your prompt template..."
                        rows={4}
                      />
                    </div>
                    <Button onClick={editingPrompt ? editSavedPrompt : addSavedPrompt} className="w-full">
                      {editingPrompt ? "Update Prompt" : "Add Prompt"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {!isPromptSectionCollapsed && (
            <>
              <div className="p-4 flex-shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search prompts..."
                    value={promptSearchQuery}
                    onChange={(e) => setPromptSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto px-4">
                <div className="space-y-2 pb-4">
                  {filteredPrompts.map((prompt) => (
                    <div
                      key={prompt.id}
                      className="group flex items-center justify-between p-3 rounded-lg cursor-pointer hover:bg-accent"
                      onClick={() => handlePromptClick(prompt)}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{prompt.name}</div>
                        <div className="text-xs text-muted-foreground truncate">{prompt.content}</div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                          <DropdownMenuItem onClick={() => openEditPrompt(prompt)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => deleteSavedPrompt(prompt.id)} className="text-destructive">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}>
                {isSidebarCollapsed ? <Menu className="h-4 w-4" /> : <X className="h-4 w-4" />}
              </Button>
              <h2 className="font-semibold">{currentChat ? currentChat.title : "Finance Assistant"}</h2>
              {isDemoMode && (
                <span className="text-xs bg-orange-100 text-orange-800 px-2 py-1 rounded-full">Demo Mode</span>
              )}
              {isLoading && <Loader2 className="h-4 w-4 animate-spin ml-2" />}
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout} className="flex items-center gap-2">
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>

        {currentChat && currentChat.messages.length > 0 ? (
          <>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="max-w-4xl mx-auto space-y-4">
                {currentChat.messages.map((message) => (
                  <ChatMessage
                    key={message.id}
                    message={message}
                    onFeedbackUpdate={
                      message.apiMessageId
                        ? (feedback) => updateMessageFeedback(message.apiMessageId!, feedback)
                        : undefined
                    }
                  />
                ))}
                <div ref={messagesEndRef} />
              </div>
            </div>

            <div className="flex-shrink-0 border-t border-border p-4">
              <div className="max-w-4xl mx-auto">
                <div className="flex gap-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask me anything about finance..."
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        sendMessage(inputMessage)
                      }
                    }}
                    className="flex-1"
                    disabled={isSending}
                  />
                  <Button onClick={() => sendMessage(inputMessage)} disabled={isSending}>
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}
                  </Button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col">
            <div className="flex-1 overflow-y-auto flex items-center justify-center p-4">
              <div className="max-w-2xl mx-auto text-center space-y-8">
                <div>
                  <h1 className="text-4xl font-bold mb-4">Mubasher AI Guide</h1>
                  <p className="text-muted-foreground text-lg">
                  Ask me anything about your portfolio, stocks, watchlists, or how to get the most out of the Mubasher Info app.
                  </p>
                </div>

                <SuggestedPrompts onPromptSelect={handleSuggestedPrompt} />
              </div>
            </div>

            <div className="flex-shrink-0 border-t border-border p-4">
              <div className="max-w-4xl mx-auto">
                <div className="flex gap-2">
                  <Input
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask me anything about finance..."
                    onKeyPress={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        sendMessage(inputMessage)
                      }
                    }}
                    className="flex-1"
                    disabled={isSending}
                  />
                  <Button onClick={() => sendMessage(inputMessage)} disabled={isSending}>
                    {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
