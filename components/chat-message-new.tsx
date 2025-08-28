"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Copy,
  Share,
  User,
  Bot,
  Loader2,
  X,
  Check,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface Message {
  id: string | number
  content: string
  role: "user" | "assistant"
  timestamp: Date
  feedback?: "LIKE" | "DISLIKE" | "NONE"
  apiMessageId?: number
  isStreaming?: boolean
}

interface ChatMessageProps {
  message: Message
  onFeedbackUpdate?: (feedback: "yes" | "no" | null) => void
}

const imageCache = new Map<
  string,
  {
    loaded: boolean
    error: boolean
  }
>()

export function ChatMessage({ message, onFeedbackUpdate }: ChatMessageProps) {
  const [liked, setLiked] = useState<boolean | null>(null)
  const [modalImage, setModalImage] = useState<{ src: string; alt: string } | null>(null)
  const [copied, setCopied] = useState(false)
  const { toast } = useToast()
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (message.feedback === "LIKE") {
      setLiked(true)
    } else if (message.feedback === "DISLIKE") {
      setLiked(false)
    } else {
      setLiked(null)
    }
  }, [message.feedback])

  // Scroll to bottom when new content arrives in streaming
  useEffect(() => {
    if (message.isStreaming && contentRef.current) {
      contentRef.current.scrollIntoView({ behavior: "smooth", block: "end" })
    }
  }, [message.content, message.isStreaming])

  const handleLike = () => {
    const newLiked = liked === true ? null : true
    setLiked(newLiked)
    onFeedbackUpdate?.(newLiked === true ? "yes" : null)
    toast({ description: newLiked === true ? "Thanks for your feedback!" : "Feedback removed" })
  }

  const handleDislike = () => {
    const newLiked = liked === false ? null : false
    setLiked(newLiked)
    onFeedbackUpdate?.(newLiked === false ? "no" : null)
    toast({ description: newLiked === false ? "Thanks for your feedback!" : "Feedback removed" })
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content)
    setCopied(true)
    toast({ description: "Message copied to clipboard" })
    setTimeout(() => setCopied(false), 2000)
  }

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({ title: "Finance Chat Message", text: message.content })
    } else {
      handleCopy()
    }
  }

  const handleRegenerate = () => {
    toast({ description: "Regenerating response..." })
    // trigger API call in real app
  }

  const TypingAnimation = () => (
    <div className="flex items-center gap-1">
      <div className="flex gap-1">
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
      </div>
    </div>
  )

    function ImageWithModal({ src, alt }: { src: string | Blob; alt: string }) {
    const [imageSrc, setImageSrc] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<boolean>(false);
    const [showLoader, setShowLoader] = useState<boolean>(false);
    const mountedRef = useRef(true);
    const loaderTimerRef = useRef<number | null>(null);

    useEffect(() => {
        // Convert Blob to data URL if needed
        if (src instanceof Blob) {
        const reader = new FileReader();
        reader.onload = () => {
            if (mountedRef.current) {
            setImageSrc(reader.result as string);
            }
        };
        reader.onerror = () => {
            if (mountedRef.current) {
            setError(true);
            setLoading(false);
            }
        };
        reader.readAsDataURL(src);
        } else {
        setImageSrc(src);
        }
    }, [src]);

    useEffect(() => {
        if (!imageSrc) return;

        mountedRef.current = true;
        const cached = imageCache.get(imageSrc);
        if (cached) {
        setLoading(!cached.loaded);
        setError(cached.error);
        setShowLoader(!cached.loaded && !cached.error);
        } else {
        setLoading(true);
        setError(false);
        setShowLoader(false);
        loaderTimerRef.current = window.setTimeout(() => {
            if (mountedRef.current) setShowLoader(true);
        }, 120);
        }

        return () => {
        mountedRef.current = false;
        if (loaderTimerRef.current) {
            clearTimeout(loaderTimerRef.current);
            loaderTimerRef.current = null;
        }
        };
    }, [imageSrc]);

    const handleImageLoad = () => {
        imageCache.set(imageSrc, { loaded: true, error: false });
        if (!mountedRef.current) return;
        setLoading(false);
        setError(false);
        setShowLoader(false);
        if (loaderTimerRef.current) {
        clearTimeout(loaderTimerRef.current);
        loaderTimerRef.current = null;
        }
    };

    const handleImageError = () => {
        imageCache.set(imageSrc, { loaded: false, error: true });
        if (!mountedRef.current) return;
        setLoading(false);
        setError(true);
        setShowLoader(false);
        if (loaderTimerRef.current) {
        clearTimeout(loaderTimerRef.current);
        loaderTimerRef.current = null;
        }
    };

    const handleImageClick = () => {
        if (!error) setModalImage({ src: imageSrc, alt });
    };

    const cached = imageCache.get(imageSrc);
    const shouldHideImage = loading && !(cached && cached.loaded);

    return (
        <span className="my-3 w-full flex justify-center">
        <span className="w-[90%] relative block">
            {showLoader && (
            <span className="absolute inset-0 flex items-center justify-center bg-muted/50 rounded-lg backdrop-blur-sm z-10">
                <span className="flex flex-col items-center gap-2">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Loading image...</span>
                </span>
            </span>
            )}

            {error ? (
            <span className="w-full h-32 bg-muted rounded-lg flex items-center justify-center border-2 border-dashed border-muted-foreground/30">
                <span className="text-sm text-muted-foreground">Failed to load image</span>
            </span>
            ) : (
            <img
                src={imageSrc || "/placeholder.svg"}
                alt={alt}
                onLoad={handleImageLoad}
                onError={handleImageError}
                onClick={handleImageClick}
                className="w-full h-auto rounded-lg cursor-pointer hover:opacity-90 transition-opacity shadow-sm block"
                style={{ display: shouldHideImage ? "none" : "block", aspectRatio: "auto" }}
            />
            )}

            {alt && (
            <span className="block text-xs text-muted-foreground mt-2 text-center px-2 py-1 bg-muted/30 rounded">
                {alt}
            </span>
            )}
        </span>
        </span>
    );
    }

  const renderContent = () => {
    if (message.role === "assistant") {
      return (
        <div className="prose prose-sm max-w-none" ref={contentRef}>
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              img: (props) => (
                <ImageWithModal src={props.src || ""} alt={props.alt || ""} />
              ),
              code: (props: any) => {
                const { inline, className, children, ...rest } = props;
                const match = /language-(\w+)/.exec(className || '');
                
                return !inline ? (
                  <div className="bg-muted p-3 rounded-lg my-2 overflow-x-auto">
                    <code className={className} {...rest}>
                      {children}
                    </code>
                  </div>
                ) : (
                  <code className="bg-muted px-1.5 py-0.5 rounded text-sm" {...rest}>
                    {children}
                  </code>
                );
              },
              h1: ({ children }) => <h1 className="text-2xl font-bold mt-4 mb-2">{children}</h1>,
              h2: ({ children }) => <h2 className="text-xl font-semibold mt-4 mb-2">{children}</h2>,
              h3: ({ children }) => <h3 className="text-lg font-semibold mt-4 mb-2">{children}</h3>,
              ul: ({ children }) => <ul className="my-2 ml-6 list-disc">{children}</ul>,
              ol: ({ children }) => <ol className="my-2 ml-6 list-decimal">{children}</ol>,
              li: ({ children }) => <li className="my-1">{children}</li>,
              p: ({ children }) => <p className="my-2">{children}</p>,
              blockquote: ({ children }) => (
                <blockquote className="border-l-4 border-primary pl-4 italic my-2">{children}</blockquote>
              ),
              table: ({ children }) => (
                <div className="overflow-x-auto my-3">
                  <table className="min-w-full divide-y divide-border">{children}</table>
                </div>
              ),
              th: ({ children }) => (
                <th className="px-4 py-2 bg-muted/50 text-left font-medium">{children}</th>
              ),
              td: ({ children }) => (
                <td className="px-4 py-2 border-t border-border">{children}</td>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>
          {message.isStreaming && <TypingAnimation />}
        </div>
      )
    }

    return <div className="whitespace-pre-wrap" ref={contentRef}>{message.content}</div>
  }

  return (
    <>
      <div className={`flex gap-4 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
        {message.role === "assistant" && (
          <Avatar className="h-8 w-8 mt-1">
            <AvatarFallback className="bg-primary text-primary-foreground">
              <Bot className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
        )}

        <div className={`max-w-[80%] ${message.role === "user" ? "order-first" : ""}`}>
          <Card className={`p-4 ${message.role === "user" ? "bg-primary text-primary-foreground ml-auto" : "bg-card"}`}>
            {renderContent()}
          </Card>

          {message.role === "assistant" && !message.isStreaming && (
            <div className="flex items-center gap-1 mt-2">
              <Button variant="ghost" size="sm" onClick={handleLike} className={`h-8 w-8 p-0 ${liked === true ? "text-green-600" : ""}`}>
                <ThumbsUp className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleDislike} className={`h-8 w-8 p-0 ${liked === false ? "text-red-600" : ""}`}>
                <ThumbsDown className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleRegenerate} className="h-8 w-8 p-0">
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={handleCopy} 
                className={`h-8 w-8 p-0 ${copied ? "text-green-600" : ""}`}
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" size="sm" onClick={handleShare} className="h-8 w-8 p-0">
                <Share className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="text-xs text-muted-foreground mt-1">{message.timestamp.toLocaleTimeString()}</div>
        </div>

        {message.role === "user" && (
          <Avatar className="h-8 w-8 mt-1">
            <AvatarFallback className="bg-secondary">
              <User className="h-4 w-4" />
            </AvatarFallback>
          </Avatar>
        )}
      </div>

      {modalImage && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="relative max-w-[90vw] max-h-[90vh]">
            <Button
              variant="ghost"
              size="sm"
              className="absolute -top-12 right-0 text-white hover:bg-white/20"
              onClick={() => setModalImage(null)}
            >
              <X className="h-4 w-4" />
            </Button>

            <img src={modalImage.src || "/placeholder.svg"} alt={modalImage.alt} className="max-w-full max-h-full object-contain rounded" />
            {modalImage.alt && <div className="absolute -bottom-8 left-0 right-0 text-center text-white text-sm">{modalImage.alt}</div>}
          </div>
        </div>
      )}
    </>
  )
}