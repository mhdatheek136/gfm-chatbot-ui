import { CONFIG } from "./config"

const DEMO_USER_ID = CONFIG.DEMO_USER_ID
const BASE_URL = CONFIG.BASE_URL

let isBackendAvailable = true
let mockSessionCounter = 1
let mockMessageCounter = 1
let authToken: string | null = null

if (typeof window !== "undefined") {
  authToken = localStorage.getItem(CONFIG.AUTH_TOKEN_KEY)
}

const getCurrentUserId = (): string => {
  if (typeof window === "undefined") return CONFIG.DEMO_USER_ID

  const userData = localStorage.getItem(CONFIG.USER_DATA_KEY)
  if (userData) {
    try {
      const parsed = JSON.parse(userData)
      return parsed.username || CONFIG.DEMO_USER_ID
    } catch {
      return CONFIG.DEMO_USER_ID
    }
  }
  return CONFIG.DEMO_USER_ID
}

const getAuthHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  }

  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`
  }

  return headers
}

export const isAuthenticated = (): boolean => {
  if (typeof window === "undefined") return false
  return !!localStorage.getItem(CONFIG.AUTH_TOKEN_KEY)
}

export const logout = (): void => {
  if (typeof window !== "undefined") {
    localStorage.removeItem(CONFIG.AUTH_TOKEN_KEY)
    localStorage.removeItem(CONFIG.USER_DATA_KEY)
    authToken = null
    window.location.href = "/auth"
  }
}

export const setAuthToken = (token: string): void => {
  authToken = token
  if (typeof window !== "undefined") {
    localStorage.setItem(CONFIG.AUTH_TOKEN_KEY, token)
  }
}

const mockSessions: ApiSession[] = []
const mockMessages: { [sessionId: string]: ApiMessage[] } = {}

const generateMockResponse = (userMessage: string): string => {
  const responses = [
    "Based on your financial question, I'd recommend diversifying your portfolio across different asset classes to manage risk effectively.",
    "That's a great question about budgeting! I suggest following the 50/30/20 rule: 50% for needs, 30% for wants, and 20% for savings and debt repayment.",
    "For investment planning, consider your risk tolerance and time horizon. Long-term investments can typically handle more volatility for potentially higher returns.",
    "Emergency funds are crucial for financial stability. Aim to save 3-6 months of living expenses in a readily accessible account.",
    "When analyzing market trends, remember that past performance doesn't guarantee future results. Focus on fundamental analysis and diversification.",
  ]
  return responses[Math.floor(Math.random() * responses.length)]
}

const checkBackendAvailability = async (): Promise<boolean> => {
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.HEALTH_CHECK_TIMEOUT)

    const response = await fetch(CONFIG.HEALTH_CHECK_URL, {
      method: "GET",
      signal: controller.signal,
    })

    clearTimeout(timeoutId)
    const isAvailable = response.ok

    if (isAvailable !== isBackendAvailable) {
      console.log(
        `[v0] Backend ${isAvailable ? "connected" : "disconnected"}, ${isAvailable ? "using live mode" : "switching to demo mode"}`,
      )
    }

    return isAvailable
  } catch (error) {
    if (isBackendAvailable) {
      console.log("[v0] Backend not available, switching to demo mode:", error)
    }
    return false
  }
}

const handleApiError = async (response: Response): Promise<void> => {
  const errorData = await response.json()
  console.error("[v0] API Error:", errorData)
}

export interface ApiSession {
  session_id: string
  user_id: string
  title: string
  created_at: string
  last_message_at: string
}

export interface ApiMessage {
  id: number | null
  user_message: string | null
  assistant_message: string
  user_feedback: "LIKE" | "DISLIKE" | "NONE"
  created_at: string
}

export interface ApiChatResponse {
  session_id: string
  messages: ApiMessage[]
  total_messages: number
}

export interface SavedPrompt {
  id: string
  prompt: string
  title: string
}

export interface ApiTemplate {
  template_id: string
  user_id: string
  template_title: string
  query: string
  created_at: string
}

const initializeDemoData = () => {
  if (mockSessions.length === 0) {
    const sampleSessions = [
      {
        session_id: "demo-session-1",
        user_id: DEMO_USER_ID,
        title: "Investment Portfolio Advice",
        created_at: new Date(Date.now() - 86400000).toISOString(),
        last_message_at: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        session_id: "demo-session-2",
        user_id: DEMO_USER_ID,
        title: "Budget Planning Help",
        created_at: new Date(Date.now() - 172800000).toISOString(),
        last_message_at: new Date(Date.now() - 172800000).toISOString(),
      },
      {
        session_id: "demo-session-3",
        user_id: DEMO_USER_ID,
        title: "Emergency Fund Strategy",
        created_at: new Date(Date.now() - 259200000).toISOString(),
        last_message_at: new Date(Date.now() - 259200000).toISOString(),
      },
    ]

    mockMessages["demo-session-1"] = [
      {
        id: 1,
        user_message: "How should I diversify my investment portfolio?",
        assistant_message: "",
        user_feedback: "NONE",
        created_at: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 2,
        user_message: null,
        assistant_message:
          "Great question! For a well-diversified portfolio, I recommend spreading your investments across different asset classes. Consider allocating 60% to stocks (mix of domestic and international), 30% to bonds, and 10% to alternative investments like REITs. This helps reduce risk while maintaining growth potential.",
        user_feedback: "LIKE",
        created_at: new Date(Date.now() - 86400000 + 30000).toISOString(),
      },
      {
        id: 3,
        user_message: "What about my age? I'm 35 years old.",
        assistant_message: "",
        user_feedback: "NONE",
        created_at: new Date(Date.now() - 86400000 + 60000).toISOString(),
      },
      {
        id: 4,
        user_message: null,
        assistant_message:
          "At 35, you have about 30 years until retirement, which means you can take on more risk for higher potential returns. A common rule is to subtract your age from 100 to get your stock allocation percentage. So around 65% stocks would be appropriate, with the remainder in bonds and other assets.",
        user_feedback: "NONE",
        created_at: new Date(Date.now() - 86400000 + 90000).toISOString(),
      },
    ]

    mockMessages["demo-session-2"] = [
      {
        id: 5,
        user_message: "I need help creating a monthly budget. Where do I start?",
        assistant_message: "",
        user_feedback: "NONE",
        created_at: new Date(Date.now() - 172800000).toISOString(),
      },
      {
        id: 6,
        user_message: null,
        assistant_message:
          "I'd recommend starting with the 50/30/20 budgeting rule as a foundation. Allocate 50% of your after-tax income to needs (rent, utilities, groceries), 30% to wants (entertainment, dining out), and 20% to savings and debt repayment. First, track your expenses for a month to see where your money currently goes.",
        user_feedback: "LIKE",
        created_at: new Date(Date.now() - 172800000 + 30000).toISOString(),
      },
    ]

    mockMessages["demo-session-3"] = [
      {
        id: 7,
        user_message: "How much should I save for an emergency fund?",
        assistant_message: "",
        user_feedback: "NONE",
        created_at: new Date(Date.now() - 259200000).toISOString(),
      },
      {
        id: 8,
        user_message: null,
        assistant_message:
          "A good emergency fund should cover 3-6 months of your essential living expenses. If you have stable employment, 3 months might be sufficient. If your income is variable or you're self-employed, aim for 6 months. Keep this money in a high-yield savings account for easy access.",
        user_feedback: "NONE",
        created_at: new Date(Date.now() - 259200000 + 30000).toISOString(),
      },
    ]

    mockSessions.push(...sampleSessions)
    mockSessionCounter = 4
    mockMessageCounter = 9
  }
}

// Added streaming response interface
export interface StreamingChatResponse {
  stream: ReadableStream<string>
  sessionId: string
}

export const api = {
  async createNewSession(): Promise<{ session_id: string; user_id: string; created_at: string }> {
    const backendCheck = await checkBackendAvailability()
    isBackendAvailable = backendCheck

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/create-session`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            user_id: getCurrentUserId(),
          }),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          const data = await response.json()
          return {
            session_id: data?.session_id || `fallback-${Date.now()}`,
            user_id: data?.user_id || getCurrentUserId(),
            created_at: data?.created_at || new Date().toISOString(),
          }
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
          throw new Error("Failed to create session")
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    initializeDemoData()

    const sessionId = `mock-session-${mockSessionCounter++}`
    const session = {
      session_id: sessionId,
      user_id: getCurrentUserId(),
      created_at: new Date().toISOString(),
    }

    const mockSession: ApiSession = {
      ...session,
      title: `New Chat ${mockSessionCounter - 1}`,
      last_message_at: new Date().toISOString(),
    }

    mockSessions.unshift(mockSession)
    mockMessages[sessionId] = []

    return session
  },

  async getAllSessions(): Promise<ApiSession[]> {
    const backendCheck = await checkBackendAvailability()
    isBackendAvailable = backendCheck

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/sessions/${getCurrentUserId()}`, {
          headers: getAuthHeaders(),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          const data = await response.json()
          return Array.isArray(data) ? data.filter((session) => session?.session_id) : []
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    initializeDemoData()
    return [...mockSessions]
  },

  async sendMessage(sessionId: string, message?: string): Promise<ApiChatResponse> {
    const backendCheck = await checkBackendAvailability()
    isBackendAvailable = backendCheck

    if (isBackendAvailable && message) {
      try {
        console.log(`[v0] Sending message to backend: ${CONFIG.BASE_URL}/chat/${sessionId}`)
        const response = await fetch(`${CONFIG.BASE_URL}/chat/${sessionId}`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ message }),
          signal: AbortSignal.timeout(CONFIG.API_TIMEOUT),
        })

        console.log(`[v0] Backend response status: ${response.status}`)

        if (response.ok) {
          const data = await response.json()
          console.log("[v0] Backend response data:", data)

          return {
            session_id: data?.session_id || sessionId,
            messages: Array.isArray(data?.messages) ? data.messages : [],
            total_messages: data?.total_messages || 0,
          }
        } else {
          const errorText = await response.text()
          console.error(`[v0] Backend error ${response.status}:`, errorText)

          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          } else if (response.status === 403) {
            throw new Error(errorText || "Message limit reached")
          } else if (response.status === 404) {
            throw new Error("Session not found")
          } else if (response.status === 422) {
            throw new Error("Invalid message format")
          }

          throw new Error(`Backend error: ${response.status}`)
        }
      } catch (error) {
        console.error("[v0] Message sending failed:", error)

        if (
          error instanceof Error &&
          (error.message.includes("message limit") ||
            error.message.includes("Session not found") ||
            error.message.includes("Invalid message format") ||
            error.message.includes("Authentication required"))
        ) {
          throw error
        }

        if (error instanceof Error && error.name === "AbortError") {
          console.log("[v0] Request timeout, backend may be slow")
          throw new Error("Request timeout - the server is taking too long to respond")
        }

        throw new Error("Failed to connect to the server")
      }
    }

    if (!isBackendAvailable && message) {
      console.log("[v0] Using mock mode for message")
      const userMessage: ApiMessage = {
        id: mockMessageCounter++,
        user_message: message,
        assistant_message: "",
        user_feedback: "NONE",
        created_at: new Date().toISOString(),
      }

      const assistantMessage: ApiMessage = {
        id: mockMessageCounter++,
        user_message: null,
        assistant_message: generateMockResponse(message),
        user_feedback: "NONE",
        created_at: new Date().toISOString(),
      }

      if (!mockMessages[sessionId]) {
        mockMessages[sessionId] = []
      }

      mockMessages[sessionId].push(userMessage, assistantMessage)

      const session = mockSessions.find((s) => s.session_id === sessionId)
      if (session) {
        session.last_message_at = new Date().toISOString()
      }
    }

    return {
      session_id: sessionId,
      messages: mockMessages[sessionId] || [],
      total_messages: mockMessages[sessionId]?.length || 0,
    }
  },

  async sendMessageStream(sessionId: string, message: string): Promise<StreamingChatResponse> {
    const backendCheck = await checkBackendAvailability()
    isBackendAvailable = backendCheck

    if (isBackendAvailable) {
      try {
        console.log(`[v0] Sending streaming message to backend: ${CONFIG.BASE_URL}/chat/${sessionId}`)
        const response = await fetch(`${CONFIG.BASE_URL}/chat/${sessionId}`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({ message }),
          signal: AbortSignal.timeout(CONFIG.API_TIMEOUT),
        })

        console.log(`[v0] Backend streaming response status: ${response.status}`)

        if (response.ok && response.body) {
          const reader = response.body.getReader()
          const decoder = new TextDecoder()

          const stream = new ReadableStream<string>({
            async start(controller) {
              try {
                while (true) {
                  const { done, value } = await reader.read()

                  if (done) {
                    controller.close()
                    break
                  }

                  const chunk = decoder.decode(value, { stream: true })
                  const lines = chunk.split("\n")

                  for (const line of lines) {
                    if (line.startsWith("data: ")) {
                      const data = line.slice(6).trim()

                      if (data === "Halt") {
                        controller.close()
                        return
                      }

                      try {
                        const parsed = JSON.parse(data)
                        controller.enqueue(JSON.stringify(parsed))
                      } catch (e) {
                        console.warn("[v0] Failed to parse streaming data:", data)
                      }
                    }
                  }
                }
              } catch (error) {
                console.error("[v0] Streaming error:", error)
                controller.error(error)
              }
            },
          })

          return {
            stream,
            sessionId,
          }
        } else {
          const errorText = await response.text()
          console.error(`[v0] Backend streaming error ${response.status}:`, errorText)

          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          } else if (response.status === 403) {
            throw new Error(errorText || "Message limit reached")
          } else if (response.status === 404) {
            throw new Error("Session not found")
          } else if (response.status === 422) {
            throw new Error("Invalid message format")
          }

          throw new Error(`Backend error: ${response.status}`)
        }
      } catch (error) {
        console.error("[v0] Streaming message sending failed:", error)

        if (
          error instanceof Error &&
          (error.message.includes("message limit") ||
            error.message.includes("Session not found") ||
            error.message.includes("Invalid message format") ||
            error.message.includes("Authentication required"))
        ) {
          throw error
        }

        if (error instanceof Error && error.name === "AbortError") {
          console.log("[v0] Request timeout, backend may be slow")
          throw new Error("Request timeout - the server is taking too long to respond")
        }

        throw new Error("Failed to connect to the server")
      }
    }

    // Fallback to mock streaming for demo mode
    const mockResponse = generateMockResponse(message)
    const words = mockResponse.split(" ")

    const stream = new ReadableStream<string>({
      async start(controller) {
        // Simulate streaming by sending words one by one
        for (const word of words) {
          const chunk = JSON.stringify({ role: "assistant", content: word + " " })
          controller.enqueue(chunk)
          await new Promise((resolve) => setTimeout(resolve, 50))
        }

        // Send final payload
        const userMessage: ApiMessage = {
          id: mockMessageCounter++,
          user_message: message,
          assistant_message: "",
          user_feedback: "NONE",
          created_at: new Date().toISOString(),
        }

        const assistantMessage: ApiMessage = {
          id: mockMessageCounter++,
          user_message: null,
          assistant_message: mockResponse,
          user_feedback: "NONE",
          created_at: new Date().toISOString(),
        }

        if (!mockMessages[sessionId]) {
          mockMessages[sessionId] = []
        }

        mockMessages[sessionId].push(userMessage, assistantMessage)

        const session = mockSessions.find((s) => s.session_id === sessionId)
        if (session) {
          session.last_message_at = new Date().toISOString()
        }

        const finalPayload = {
          session_id: sessionId,
          messages: mockMessages[sessionId],
          total_messages: mockMessages[sessionId].length,
        }

        controller.enqueue(JSON.stringify(finalPayload))
        controller.close()
      },
    })

    return {
      stream,
      sessionId,
    }
  },

  async getChatHistory(sessionId: string): Promise<ApiChatResponse> {
    const backendCheck = await checkBackendAvailability()
    isBackendAvailable = backendCheck

    if (isBackendAvailable) {
      try {
        console.log(`[v0] Getting chat history from backend: ${CONFIG.BASE_URL}/chat/${sessionId}`)
        const response = await fetch(`${CONFIG.BASE_URL}/chat/${sessionId}`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({}),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          const data = await response.json()
          console.log("[v0] Chat history received:", data)
          return {
            session_id: data?.session_id || sessionId,
            messages: Array.isArray(data?.messages) ? data.messages : [],
            total_messages: data?.total_messages || 0,
          }
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          console.error(`[v0] Failed to get chat history: ${response.status}`)
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    console.log("[v0] Using mock mode for chat history")
    return {
      session_id: sessionId,
      messages: mockMessages[sessionId] || [],
      total_messages: mockMessages[sessionId]?.length || 0,
    }
  },

  async updateMessageFeedback(sessionId: string, messageId: number, feedback: "yes" | "no" | null): Promise<void> {
    if (!sessionId || messageId == null) return

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/chat/${sessionId}/message/${messageId}/feedback`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ feedback }),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          return
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    const messages = mockMessages[sessionId]
    if (messages) {
      const message = messages.find((m) => m.id === messageId)
      if (message) {
        message.user_feedback = feedback === "yes" ? "LIKE" : feedback === "no" ? "DISLIKE" : "NONE"
      }
    }
  },

  async updateSessionTitle(sessionId: string, title: string): Promise<void> {
    if (!sessionId || !title?.trim()) return

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/sessions/${sessionId}/rename`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ new_name: title.trim() }),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          return
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    const session = mockSessions.find((s) => s.session_id === sessionId)
    if (session) {
      session.title = title.trim()
    }
  },

  async deleteSession(sessionId: string): Promise<void> {
    if (!sessionId) return

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/sessions/${sessionId}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          return
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    const sessionIndex = mockSessions.findIndex((s) => s.session_id === sessionId)
    if (sessionIndex !== -1) {
      mockSessions.splice(sessionIndex, 1)
      delete mockMessages[sessionId]
    }
  },

  async getSavedPrompts(): Promise<SavedPrompt[]> {
    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/users/${getCurrentUserId()}/templates`, {
          method: "GET",
          headers: getAuthHeaders(),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          const result = await response.json()
          const templates = result.data || result
          return Array.isArray(templates)
            ? templates
                .filter((template) => template?.template_id && template?.template_title)
                .map((template) => ({
                  id: template.template_id,
                  title: template.template_title,
                  prompt: template.query || "",
                }))
            : []
        } else if (response.status === 404) {
          return []
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    return [
      {
        id: "demo-template-1",
        title: "Portfolio Analysis",
        prompt: "Analyze my investment portfolio and suggest improvements",
      },
      {
        id: "demo-template-2",
        title: "Budget Review",
        prompt: "Help me review and optimize my monthly budget",
      },
    ]
  },

  async createSavedPrompt(prompt: string, title: string): Promise<SavedPrompt> {
    if (!prompt?.trim() || !title?.trim()) {
      throw new Error("Both prompt and title are required")
    }

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/create-templates/${getCurrentUserId()}`, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({
            user_id: getCurrentUserId(),
            template_title: title.trim(),
            query: prompt.trim(),
          }),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          const result = await response.json()
          const templateId = result.data?.template_id || result.template_id || `fallback-${Date.now()}`
          return {
            id: templateId,
            title: title.trim(),
            prompt: prompt.trim(),
          }
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        if (error instanceof Error && error.message.includes("Validation Error")) {
          throw error
        }
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    const mockTemplate: SavedPrompt = {
      id: `mock-template-${Date.now()}`,
      title: title.trim(),
      prompt: prompt.trim(),
    }
    return mockTemplate
  },

  async updateSavedPromptTitle(templateId: string, title: string): Promise<void> {
    if (!templateId || !title) return

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/templates/${templateId}/title`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ new_title: title }),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          return
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }
  },

  async updateSavedPromptQuery(templateId: string, query: string): Promise<void> {
    if (!templateId || !query) return

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/templates/${templateId}/query`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ new_query: query }),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          return
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }
  },

  async getSavedPromptQuery(templateId: string): Promise<string> {
    if (!templateId) return ""

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/templates/${templateId}/query`, {
          method: "GET",
          headers: getAuthHeaders(),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          const result = await response.json()
          return result.data?.query || result.query || ""
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }

    return ""
  },

  async deleteSavedPrompt(templateId: string): Promise<void> {
    if (!templateId) return

    if (isBackendAvailable) {
      try {
        const response = await fetch(`${CONFIG.BASE_URL}/templates/${templateId}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
          signal: AbortSignal.timeout(5000),
        })

        if (response.ok) {
          return
        } else {
          if (response.status === 401) {
            logout()
            throw new Error("Authentication required")
          }
          await handleApiError(response)
        }
      } catch (error) {
        console.log("[v0] Backend request failed, switching to demo mode:", error)
        isBackendAvailable = false
      }
    }
  },

  isDemoMode(): boolean {
    return !isBackendAvailable
  },

  async checkConnection(): Promise<boolean> {
    const available = await checkBackendAvailability()
    isBackendAvailable = available
    return available
  },
}
