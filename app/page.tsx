"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Plus,
  Search,
  Upload,
  Send,
  FileText,
  Youtube,
  Globe,
  File,
} from "lucide-react";
import { UploadModal } from "@/components/upload-modal";

interface Source {
  id: string;
  name: string;
  type: "text" | "pdf" | "csv" | "youtube" | "website";
  content: string;
  createdAt: Date;
}

interface Message {
  id: string;
  type: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export default function QueryBookLLM() {
  const [sources, setSources] = useState<Source[]>([]);
  console.log(sources);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

  const handleAddSource = (sourceData: Omit<Source, "id" | "createdAt">) => {
    const newSource: Source = {
      ...sourceData,
      id: Date.now().toString(),
      createdAt: new Date(),
    };
    setSources((prev) => [...prev, newSource]);
  };

  const getSourceIcon = (type: Source["type"]) => {
    switch (type) {
      case "youtube":
        return <Youtube className='w-4 h-4 text-red-500' />;
      case "website":
        return <Globe className='w-4 h-4 text-blue-500' />;
      case "pdf":
        return <File className='w-4 h-4 text-red-600' />;
      case "csv":
        return <File className='w-4 h-4 text-green-600' />;
      default:
        return <FileText className='w-4 h-4 text-muted-foreground' />;
    }
  };

  const handleAskQuestion = async () => {
    if (!currentQuestion.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      type: "user",
      content: currentQuestion,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setCurrentQuestion("");
    setIsLoading(true);

    try {
      // 🔹 Send POST request to Next.js API route
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: userMessage.content }),
      });

      const data = await res.json();

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: "assistant",
        content: data.answer || "No response from server.",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err) {
      console.error("Error fetching response:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          type: "assistant",
          content: "⚠️ Failed to get response from AI.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (sources.length === 0) return;

    const latestSource = sources[sources.length - 1];
    fetch("/api/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(latestSource),
    })
      .then((res) => res.json())
      .then((data) => {
        console.log("Server response:", data);
      })
      .catch((err) => {
        console.error("Error sending source:", err);
      });
  }, [sources]);

  return (
    <div className='flex h-screen bg-background text-foreground'>
      {/* Sidebar */}
      <div className='w-80 bg-sidebar border-r border-sidebar-border flex flex-col'>
        {/* Header */}
        <div className='p-4 border-b border-sidebar-border'>
          <div className='flex items-center gap-2 mb-4'>
            <div className='w-6 h-6 bg-primary rounded-sm flex items-center justify-center'>
              <FileText className='w-4 h-4 text-primary-foreground' />
            </div>
            <h1 className='text-lg font-semibold text-sidebar-foreground'>
              QueryBook LLM
            </h1>
          </div>

          <div className='text-sm text-muted-foreground mb-4'>
            New Source: AI Research Assistant
          </div>

          <div className='flex gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='flex-1 bg-sidebar-accent text-sidebar-accent-foreground border-sidebar-border hover:bg-sidebar-accent/80'
              onClick={() => setIsUploadModalOpen(true)}
            >
              <Plus className='w-4 h-4 mr-2' />
              Add
            </Button>
          </div>
        </div>

        {/* Sources List */}
        <div className='flex-1 p-4'>
          {sources.length === 0 ? (
            <div className='text-center py-12'>
              <FileText className='w-12 h-12 text-muted-foreground mx-auto mb-4' />
              <p className='text-sm text-muted-foreground mb-2'>
                Saved sources will appear here
              </p>
              <p className='text-xs text-muted-foreground'>
                Click Add source above to add PDFs, websites, text, videos or
                audio files. Or import a file directly from Google Drive.
              </p>
            </div>
          ) : (
            <div className='space-y-2'>
              {sources.map((source) => (
                <Card
                  key={source.id}
                  className='p-3 bg-sidebar-accent border-sidebar-border hover:bg-sidebar-accent/80 cursor-pointer transition-colors'
                >
                  <div className='flex items-center gap-2'>
                    {getSourceIcon(source.type)}
                    <span className='text-sm font-medium text-sidebar-foreground truncate'>
                      {source.name}
                    </span>
                  </div>
                  <p className='text-xs text-muted-foreground mt-1 capitalize'>
                    {source.type}
                  </p>
                  <p className='text-xs text-muted-foreground'>
                    {source.createdAt.toLocaleDateString()}
                  </p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className='flex-1 flex flex-col'>
        {/* Chat Messages */}
        <div className='flex-1 overflow-y-auto'>
          {messages.length === 0 ? (
            <div className='flex items-center justify-center h-full'>
              <div className='text-center max-w-md'>
                <Upload className='w-12 h-12 text-muted-foreground mx-auto mb-4' />
                <h2 className='text-xl font-semibold mb-2'>
                  Add a source to get started
                </h2>
                <p className='text-muted-foreground mb-6'>
                  Upload documents, paste text, or add links to start asking
                  questions
                </p>
                <Button
                  className='bg-primary text-primary-foreground hover:bg-primary/90'
                  onClick={() => setIsUploadModalOpen(true)}
                >
                  <Upload className='w-4 h-4 mr-2' />
                  Upload a source
                </Button>
              </div>
            </div>
          ) : (
            <div className='p-6 space-y-6'>
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.type === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-3xl p-4 rounded-lg ${
                      message.type === "user"
                        ? "bg-primary text-primary-foreground ml-12"
                        : "bg-muted text-muted-foreground mr-12"
                    }`}
                  >
                    <p className='text-sm'>{message.content}</p>
                    <p className='text-xs opacity-70 mt-2'>
                      {message.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className='flex justify-start'>
                  <div className='max-w-3xl p-4 rounded-lg bg-muted text-muted-foreground mr-12'>
                    <div className='flex items-center gap-2'>
                      <div className='w-2 h-2 bg-current rounded-full animate-bounce' />
                      <div
                        className='w-2 h-2 bg-current rounded-full animate-bounce'
                        style={{ animationDelay: "0.1s" }}
                      />
                      <div
                        className='w-2 h-2 bg-current rounded-full animate-bounce'
                        style={{ animationDelay: "0.2s" }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Question Input */}
        <div className='border-t border-border p-4'>
          <div className='max-w-4xl mx-auto'>
            <div className='flex gap-2'>
              <Input
                value={currentQuestion}
                onChange={(e) => setCurrentQuestion(e.target.value)}
                placeholder={
                  sources.length === 0
                    ? "Upload a source to get started"
                    : "Ask a question about your sources..."
                }
                disabled={sources.length === 0 || isLoading}
                className='flex-1'
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleAskQuestion();
                  }
                }}
              />
              <Button
                onClick={handleAskQuestion}
                disabled={
                  !currentQuestion.trim() || sources.length === 0 || isLoading
                }
                className='bg-primary text-primary-foreground hover:bg-primary/90'
              >
                <Send className='w-4 h-4' />
              </Button>
            </div>
            <div className='flex items-center justify-between mt-2'>
              <p className='text-xs text-muted-foreground'>
                {sources.length} source{sources.length !== 1 ? "s" : ""}
              </p>
              <p className='text-xs text-muted-foreground'>
                QueryBook LLM can be inaccurate; please double-check its
                responses.
              </p>
            </div>
          </div>
        </div>
      </div>

      <UploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onAddSource={handleAddSource}
      />
    </div>
  );
}
