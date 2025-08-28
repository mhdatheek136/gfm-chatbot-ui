"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CONFIG } from "@/lib/config"

export default function AuthPage() {
  const [email, setEmail] = useState(CONFIG.DEFAULT_EMAIL)
  const [password, setPassword] = useState(CONFIG.DEFAULT_PASSWORD)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      const response = await fetch(`${CONFIG.AUTH_BASE_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
        }),
        signal: AbortSignal.timeout(CONFIG.AUTH_TIMEOUT),
      })

      if (response.ok) {
        const data = await response.json()
        const token = data.data?.token || data.token || data.access_token || data.auth_token
        const username = data.data?.username || data.username
        const fullName = data.data?.fullName || data.fullName
        const emailFromResponse = data.data?.email || data.email

        if (token) {
          // Store token and user data
          localStorage.setItem(CONFIG.AUTH_TOKEN_KEY, token)
          localStorage.setItem(
            CONFIG.USER_DATA_KEY,
            JSON.stringify({
              username: username || emailFromResponse.trim(),
              fullName: fullName || "",
              email: emailFromResponse.trim(),
              loginTime: new Date().toISOString(),
            }),
          )

          // Redirect to main app
          router.push("/")
        } else {
          setError("Login successful but no token received")
        }
      } else {
        const errorData = await response.json()
        setError(errorData.message || errorData.detail || "Login failed")
      }
    } catch (error) {
      console.error("Login error:", error)
      if (error instanceof Error && error.name === "AbortError") {
        setError("Login timeout - please try again")
      } else {
        setError("Failed to connect to authentication server")
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold">Finance Chatbot</CardTitle>
          <CardDescription>Sign in to access your financial assistant</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={isLoading}
                placeholder="Enter your email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={isLoading}
                placeholder="Enter your password"
              />
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
