"use client"
import { Card } from "@/components/ui/card"
import { LineChart, ListChecks, Wallet, HelpCircle } from "lucide-react"

interface SuggestedPromptsProps {
  onPromptSelect: (prompt: string) => void
}

const suggestedPrompts = [
  {
    icon: LineChart,
    title: "Stock Insights",
    prompt: "Show me the latest performance of Apple and Tesla stocks.",
  },
  {
    icon: Wallet,
    title: "My Portfolio",
    prompt: "How is my portfolio performing this week?",
  },
  {
    icon: ListChecks,
    title: "Watchlist Setup",
    prompt: "How do I add companies to my watchlist in the Mubasher app?",
  },
  {
    icon: HelpCircle,
    title: "Using Mubasher",
    prompt: "What features does Mubasher Info offer for market analysis?",
  },
]


export function SuggestedPrompts({ onPromptSelect }: SuggestedPromptsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
      {suggestedPrompts.map((item, index) => (
        <Card
          key={index}
          className="p-4 cursor-pointer hover:bg-accent transition-colors"
          onClick={() => onPromptSelect(item.prompt)}
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <item.icon className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium mb-1">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.prompt}</p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
