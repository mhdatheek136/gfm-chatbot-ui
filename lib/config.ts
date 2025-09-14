export const CONFIG = {
  // API URLs
  BASE_URL: "http://localhost:8000/api",
// AUTH_BASE_URL: "https://api.tadawulydev.gfm.support/api/v1/auth/tadawuly",
  AUTH_BASE_URL: "https://api.tadawuly.gfm.support/api/v1/auth/tadawuly",
  HEALTH_CHECK_URL: "http://localhost:8000/health",

  // Demo user credentials
  DEMO_USER_ID: "demo-user-01",

  // Default login credentials
  // DEFAULT_EMAIL: "y.zainab@globalfinancialmedia.com",
  // DEFAULT_PASSWORD: "123456789",
  DEFAULT_EMAIL: "sheeraz@gmail.com",
  DEFAULT_PASSWORD: "123456",


  // Timeouts (in milliseconds)
  API_TIMEOUT: 60000,
  HEALTH_CHECK_TIMEOUT: 3000,
  AUTH_TIMEOUT: 10000,

  // Local storage keys
  AUTH_TOKEN_KEY: "finance_chatbot_token",
  USER_DATA_KEY: "finance_chatbot_user",

  // Function to get current user ID from stored user data
  getCurrentUserId: (): string => {
    if (typeof window === "undefined") return "demo-user-01"

    const userData = localStorage.getItem("finance_chatbot_user")
    if (userData) {
      try {
        const parsed = JSON.parse(userData)
        return parsed.username || "demo-user-01"
      } catch {
        return "demo-user-01"
      }
    }
    return "demo-user-01"
  },
}
