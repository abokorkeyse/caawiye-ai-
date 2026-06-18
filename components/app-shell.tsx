"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  BarChart3,
  Bot,
  Brain,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Code2,
  Copy,
  Download,
  Edit2,
  FileText,
  LifeBuoy,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  Shield,
  Sparkles,
  Square,
  Sun,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { AGENT_PRESETS, OPENROUTER_MODELS } from "@/lib/ai";
import { exportConversation } from "@/lib/export-client";

type ChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

type Conversation = {
  id: string;
  title: string;
  model: string;
  agentId: string;
  messages: ChatMessage[];
  updatedAt: string;
};

const STARTER_PROMPTS: Record<string, string[]> = {
  general: [
    "Design a 3-day travel itinerary for Tokyo",
    "Explain quantum computing in simple terms",
    "Write a professional email requesting a project extension",
    "Brainstorm 5 brand names for a specialty coffee shop",
  ],
  research: [
    "Summarize key trends in renewable energy technologies",
    "Compare SQL and NoSQL databases: when to use which",
    "Provide a concise history of artificial intelligence milestones",
    "What are the main causes of inflation?",
  ],
  coding: [
    "Write a TypeScript function to check if a string is a palindrome",
    "Explain how React's useEffect hook works with dependencies",
    "Debug a CSS flexbox layout where elements refuse to center",
    "Explain JWT authentication vs Session cookies with pros and cons",
  ],
  business: [
    "Draft a pitch deck structure for a seed-stage B2B SaaS startup",
    "What are the key metrics to track in a product-led growth model?",
    "Explain the concept of LTV:CAC ratio and how to optimize it",
    "Outline the framework for conducting a competitive market analysis",
  ],
  support: [
    "Draft an empathetic email reply to a customer requesting a refund",
    "How should support handle a customer reporting a security bug?",
    "Create an email template for confirming a user account password reset",
    "Write an FAQ page answer explaining standard shipping delays",
  ],
  file: [
    "What file formats are supported for document ingestion?",
    "Explain how retrieval-augmented generation (RAG) uses file chunks",
    "Draft an outline of sections typically found in a software NDA",
    "Show how to convert raw CSV data into a clean JSON structure",
  ],
};

const agentIcons: Record<string, typeof Bot> = {
  general: Sparkles,
  research: Search,
  coding: Code2,
  business: BriefcaseBusiness,
  support: LifeBuoy,
  file: FileText,
};

const agentColors: Record<string, string> = {
  general: "from-purple-500 to-indigo-500",
  research: "from-blue-500 to-cyan-500",
  coding: "from-emerald-500 to-teal-500",
  business: "from-amber-500 to-orange-500",
  support: "from-rose-500 to-pink-500",
  file: "from-teal-500 to-cyan-500",
};

// --- Copy Button Component ---
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text", err);
    }
  };

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1 rounded bg-zinc-800/80 px-2.5 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          Copied
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5 text-zinc-400" />
          Copy code
        </>
      )}
    </button>
  );
}

// --- Text Formatter Component (for bold and inline code) ---
function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs border border-border text-primary font-medium"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

// --- Custom Markdown Content Renderer ---
function MarkdownContent({ content }: { content: string }) {
  if (!content) return null;

  const blocks = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-4">
      {blocks.map((block, idx) => {
        if (block.startsWith("```") && block.endsWith("```")) {
          const lines = block.split("\n");
          const firstLine = lines[0].slice(3).trim();
          const language = firstLine || "code";
          const code = lines.slice(1, -1).join("\n");

          return (
            <div
              key={idx}
              className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 font-mono my-3 shadow-lg"
            >
              <div className="flex items-center justify-between bg-zinc-900 px-4 py-2 text-xs text-zinc-400 select-none border-b border-zinc-800/60">
                <span className="font-semibold uppercase text-zinc-500 tracking-wider text-[10px]">
                  {language}
                </span>
                <CopyButton text={code} />
              </div>
              <div className="overflow-x-auto p-4 text-sm text-zinc-200 leading-relaxed max-h-[450px]">
                <pre className="whitespace-pre overflow-x-auto">
                  <code>{code}</code>
                </pre>
              </div>
            </div>
          );
        }

        const lines = block.split("\n");
        let listItems: React.ReactNode[] = [];
        let inList = false;
        let listType: "ul" | "ol" | null = null;
        const renderedElements: React.ReactNode[] = [];

        const pushList = () => {
          if (listItems.length > 0) {
            const listKey = `list-${renderedElements.length}`;
            if (listType === "ul") {
              renderedElements.push(
                <ul
                  key={listKey}
                  className="list-disc pl-6 my-3 space-y-2 text-foreground/90 leading-relaxed"
                >
                  {listItems}
                </ul>
              );
            } else if (listType === "ol") {
              renderedElements.push(
                <ol
                  key={listKey}
                  className="list-decimal pl-6 my-3 space-y-2 text-foreground/90 leading-relaxed"
                >
                  {listItems}
                </ol>
              );
            }
            listItems = [];
            inList = false;
            listType = null;
          }
        };

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const trimmed = line.trim();

          if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
            if (!inList || listType !== "ul") {
              pushList();
              inList = true;
              listType = "ul";
            }
            const itemContent = line.replace(/^\s*[-*]\s+/, "");
            listItems.push(
              <li key={i} className="leading-relaxed">
                {renderFormattedText(itemContent)}
              </li>
            );
          } else if (/^\d+\.\s+/.test(trimmed)) {
            if (!inList || listType !== "ol") {
              pushList();
              inList = true;
              listType = "ol";
            }
            const itemContent = line.replace(/^\s*\d+\.\s+/, "");
            listItems.push(
              <li key={i} className="leading-relaxed">
                {renderFormattedText(itemContent)}
              </li>
            );
          } else if (trimmed === "") {
            pushList();
          } else if (trimmed.startsWith("#")) {
            pushList();
            const level = trimmed.match(/^#+/)?.[0].length ?? 1;
            const headingText = trimmed.replace(/^#+\s+/, "");
            const headingClass =
              level === 1
                ? "text-2xl font-bold text-foreground mt-5 mb-3"
                : level === 2
                ? "text-xl font-bold text-foreground mt-4 mb-2.5"
                : "text-lg font-bold text-foreground mt-3.5 mb-2";
            const HeadingTag = `h${Math.min(level, 6)}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6";
            renderedElements.push(
              <HeadingTag key={i} className={headingClass}>
                {renderFormattedText(headingText)}
              </HeadingTag>
            );
          } else {
            pushList();
            renderedElements.push(
              <p key={i} className="leading-7 text-foreground/95 my-2.5 break-words">
                {renderFormattedText(line)}
              </p>
            );
          }
        }
        pushList();

        return (
          <div key={idx} className="text-foreground/95">
            {renderedElements}
          </div>
        );
      })}
    </div>
  );
}

// --- Admin Metrics ---
const metrics = [
  { label: "Users", value: "12,840", icon: UserRound, trend: "+18%" },
  { label: "Conversations", value: "94,210", icon: Activity, trend: "+31%" },
  { label: "Tokens", value: "128.4M", icon: Brain, trend: "-9% cost" },
  { label: "Revenue", value: "$48.2K", icon: BarChart3, trend: "+22%" },
];

export function AppShell({ user }: { user: { id: string; email: string; name: string; role: string; plan: string } }) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [rightSidebarOpen, setRightSidebarOpen] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [input, setInput] = useState("");
  const [model, setModel] = useState<string>(OPENROUTER_MODELS[0].id);
  const [agentId, setAgentId] = useState<string>("general");
  const [temperature, setTemperature] = useState(0.4);
  const [maxTokens, setMaxTokens] = useState(1200);
  const [isGenerating, setIsGenerating] = useState(false);

  // Knowledge Base RAG state
  const [documents, setDocuments] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // Renaming state
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editTitleValue, setEditTitleValue] = useState("");

  // Custom agents state
  const [customAgents, setCustomAgents] = useState<any[]>([]);
  const [showCreateAgentModal, setShowCreateAgentModal] = useState(false);
  const [newAgentName, setNewAgentName] = useState("");
  const [newAgentDesc, setNewAgentDesc] = useState("");
  const [newAgentPrompt, setNewAgentPrompt] = useState("");
  const [isCreatingAgent, setIsCreatingAgent] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Sync initial settings from activeConversation when it changes
  const activeConversation = useMemo(() => {
    return (
      conversations.find((item) => item.id === activeId) ||
      conversations[0] || {
        id: activeId || "temp-chat",
        title: "New conversation",
        model: OPENROUTER_MODELS[0].id,
        agentId: "general",
        messages: [],
        updatedAt: new Date().toISOString(),
      }
    );
  }, [conversations, activeId]);

  const allAgents = useMemo(() => {
    const presets = AGENT_PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      systemPrompt: p.systemPrompt,
      userId: null,
      slug: p.id,
    }));
    return [...presets, ...customAgents];
  }, [customAgents]);

  const selectedAgent = useMemo(() => {
    return allAgents.find((agent) => agent.id === agentId) || allAgents[0];
  }, [allAgents, agentId]);

  async function fetchDocuments() {
    try {
      const res = await fetch("/api/documents");
      if (res.ok) {
        const data = await res.json();
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error("Failed to fetch documents:", err);
    }
  }

  async function uploadFile(file: File) {
    if (isUploading) return;
    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/documents", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        await fetchDocuments();
        alert(`Successfully indexed document: ${file.name}`);
      } else {
        const data = await res.json();
        alert(`Failed to upload file: ${data.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload file due to a network error.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void uploadFile(file);
    }
  };

  async function deleteDocument(id: string) {
    if (!confirm("Are you sure you want to delete this document from the knowledge base?")) return;
    try {
      const res = await fetch(`/api/documents?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDocuments((items) => items.filter((item) => item.id !== id));
      } else {
        const data = await res.json();
        alert(`Failed to delete document: ${data.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Deletion error:", err);
      alert("Failed to delete document due to a network error.");
    }
  }

  async function fetchCustomAgents() {
    try {
      const res = await fetch("/api/agents");
      if (res.ok) {
        const data = await res.json();
        setCustomAgents(data.agents || []);
      }
    } catch (err) {
      console.error("Failed to fetch custom agents:", err);
    }
  }

  async function handleCreateAgent() {
    if (!newAgentName.trim() || !newAgentPrompt.trim()) return;
    setIsCreatingAgent(true);

    try {
      const res = await fetch("/api/agents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAgentName.trim(),
          description: newAgentDesc.trim(),
          systemPrompt: newAgentPrompt.trim(),
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setCustomAgents((prev) => [data.agent, ...prev]);
        setAgentId(data.agent.id);
        setShowCreateAgentModal(false);
        setNewAgentName("");
        setNewAgentDesc("");
        setNewAgentPrompt("");
      } else {
        const data = await res.json();
        const errDetail = typeof data.error === "object"
          ? JSON.stringify(data.error)
          : data.error;
        alert(`Failed to create agent: ${errDetail || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Failed to create agent:", err);
      alert("Failed to create agent due to a network error.");
    } finally {
      setIsCreatingAgent(false);
    }
  }

  async function handleDeleteAgent(id: string) {
    if (!confirm("Are you sure you want to delete this custom agent?")) return;

    try {
      const res = await fetch(`/api/agents?id=${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setCustomAgents((prev) => prev.filter((a) => a.id !== id));
        setAgentId("general");
        alert("Custom agent deleted successfully.");
      } else {
        const data = await res.json();
        alert(`Failed to delete agent: ${data.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Failed to delete agent:", err);
      alert("Failed to delete agent due to a network error.");
    }
  }

  const userInitials = (user.name || user.email || "US")
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  async function handleLogout() {
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (res.ok) {
        window.location.href = "/login";
      }
    } catch (err) {
      console.error("Logout failed:", err);
    }
  }

  async function clearAllConversations() {
    if (!confirm("Are you sure you want to delete all conversations? This action cannot be undone.")) return;
    try {
      const res = await fetch("/api/conversations?clearAll=true", { method: "DELETE" });
      if (res.ok) {
        const nextId = crypto.randomUUID();
        const newChat: Conversation = {
          id: nextId,
          title: "New conversation",
          model,
          agentId,
          messages: [],
          updatedAt: new Date().toISOString(),
        };
        setConversations([newChat]);
        setActiveId(nextId);
        alert("All conversations have been cleared.");
      } else {
        const data = await res.json();
        alert(`Failed to clear conversations: ${data.error || "Unknown error"}`);
      }
    } catch (err) {
      console.error("Failed to clear conversations:", err);
      alert("Failed to clear conversations due to a network error.");
    }
  }

  // Load conversations and documents from DB on mount
  useEffect(() => {
    let initialModel: string = OPENROUTER_MODELS[0].id;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("caawiye_default_model");
      if (saved && OPENROUTER_MODELS.some((m) => m.id === saved)) {
        initialModel = saved;
        setModel(saved);
      }
    }

    async function loadConversations() {
      try {
        const res = await fetch("/api/conversations");
        if (res.ok) {
          const data = await res.json();
          const nextId = crypto.randomUUID();
          const newChat: Conversation = {
            id: nextId,
            title: "New conversation",
            model: initialModel,
            agentId,
            messages: [],
            updatedAt: new Date().toISOString(),
          };
          if (data.conversations && data.conversations.length > 0) {
            setConversations([newChat, ...data.conversations]);
            setActiveId(nextId);
          } else {
            setConversations([newChat]);
            setActiveId(nextId);
          }
        } else {
          // Inline custom initialization using initialModel
          const nextId = crypto.randomUUID();
          const newChat: Conversation = {
            id: nextId,
            title: "New conversation",
            model: initialModel,
            agentId,
            messages: [],
            updatedAt: new Date().toISOString(),
          };
          setConversations([newChat]);
          setActiveId(nextId);
        }
      } catch (err) {
        console.error("Failed to load conversations:", err);
        // Inline custom initialization using initialModel
        const nextId = crypto.randomUUID();
        const newChat: Conversation = {
          id: nextId,
          title: "New conversation",
          model: initialModel,
          agentId,
          messages: [],
          updatedAt: new Date().toISOString(),
        };
        setConversations([newChat]);
        setActiveId(nextId);
      } finally {
        setIsLoading(false);
      }
    }
    loadConversations();
    void fetchDocuments();
    void fetchCustomAgents();
  }, []);

  // Update local model/agent when active conversation changes
  useEffect(() => {
    if (activeConversation) {
      if (activeConversation.model) setModel(activeConversation.model);
      if (activeConversation.agentId) setAgentId(activeConversation.agentId);
    }
  }, [activeId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation.messages.length, activeConversation.messages[activeConversation.messages.length - 1]?.content]);

  function createLocalEmptyChat() {
    const saved = typeof window !== "undefined" ? localStorage.getItem("caawiye_default_model") : null;
    const activeModel = (saved && OPENROUTER_MODELS.some(m => m.id === saved)) ? saved : model;

    const nextId = crypto.randomUUID();
    const newChat: Conversation = {
      id: nextId,
      title: "New conversation",
      model: activeModel,
      agentId,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    setConversations([newChat]);
    setActiveId(nextId);
  }

  function createConversation() {
    // If the active conversation is already empty, do not create another one
    if (activeConversation && activeConversation.messages.length === 0) {
      if (window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
      return;
    }

    const saved = typeof window !== "undefined" ? localStorage.getItem("caawiye_default_model") : null;
    const activeModel = (saved && OPENROUTER_MODELS.some(m => m.id === saved)) ? saved : model;

    const nextId = crypto.randomUUID();
    const nextChat: Conversation = {
      id: nextId,
      title: "New conversation",
      model: activeModel,
      agentId,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    setConversations((items) => [nextChat, ...items]);
    setActiveId(nextId);
    // On small screens, close the sidebar after creating a chat
    if (window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
  }

  function updateActive(updater: (conversation: Conversation) => Conversation) {
    setConversations((items) =>
      items.map((item) => (item.id === activeId ? updater(item) : item)),
    );
  }

  async function renameConversation(id: string, newTitle: string) {
    if (!newTitle.trim()) return;
    setConversations((items) =>
      items.map((item) => (item.id === id ? { ...item, title: newTitle.trim() } : item)),
    );
    setEditingTitleId(null);
    try {
      await fetch("/api/conversations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, title: newTitle.trim() }),
      });
    } catch (err) {
      console.error("Failed to rename conversation in DB:", err);
    }
  }

  async function deleteConversation(id: string) {
    setConversations((items) => {
      const next = items.filter((item) => item.id !== id);
      if (id === activeId) {
        if (next.length > 0) {
          setActiveId(next[0].id);
        } else {
          const newId = crypto.randomUUID();
          const newChat: Conversation = {
            id: newId,
            title: "New conversation",
            model,
            agentId,
            messages: [],
            updatedAt: new Date().toISOString(),
          };
          setActiveId(newId);
          return [newChat];
        }
      }
      return next;
    });

    try {
      await fetch(`/api/conversations?id=${id}`, { method: "DELETE" });
    } catch (err) {
      console.error("Failed to delete conversation from DB:", err);
    }
  }

  const filteredConversations = useMemo(
    () =>
      conversations.filter((conversation) =>
        conversation.title.toLowerCase().includes(query.toLowerCase()),
      ),
    [conversations, query],
  );

  const sidebarConversations = useMemo(
    () =>
      filteredConversations.filter(
        (c) => c.messages.length > 0 || c.id === activeId
      ),
    [filteredConversations, activeId],
  );

  async function submitMessage(prompt = input) {
    if (!prompt.trim() || isGenerating) return;

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: prompt.trim(),
      createdAt: new Date().toISOString(),
    };
    const assistantMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      createdAt: new Date().toISOString(),
    };

    setInput("");

    const isFirstMessage = activeConversation.messages.length === 0;
    const generatedTitle = isFirstMessage ? prompt.trim().slice(0, 48) : activeConversation.title;

    updateActive((conversation) => ({
      ...conversation,
      title: generatedTitle,
      model,
      agentId,
      updatedAt: new Date().toISOString(),
      messages: [...conversation.messages, userMessage, assistantMessage],
    }));

    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          conversationId: activeId,
          model,
          agentId,
          temperature,
          maxTokens,
          messages: [...activeConversation.messages, userMessage].map(
            ({ role, content }) => ({ role, content }),
          ),
        }),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error(await response.text());
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        updateActive((conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === assistantMessage.id
              ? { ...message, content: message.content + chunk }
              : message,
          ),
          model,
          agentId,
        }));
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") {
        updateActive((conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === assistantMessage.id
              ? {
                  ...message,
                  content:
                    "I could not complete that request. Check server logs, OpenRouter credentials, and rate limits.",
                }
              : message,
          ),
        }));
      }
    } finally {
      setIsGenerating(false);
      abortRef.current = null;
    }
  }

  function regenerateLast() {
    const lastUserMessage = [...activeConversation.messages]
      .reverse()
      .find((message) => message.role === "user");
    if (!lastUserMessage) return;
    updateActive((conversation) => ({
      ...conversation,
      messages: conversation.messages.filter((message) => message.role !== "assistant"),
    }));
    void submitMessage(lastUserMessage.content);
  }

  // Pre-load prompt template click handler
  const handleStarterPromptClick = (prompt: string) => {
    void submitMessage(prompt);
  };

  return (
    <div className={cn(theme, "min-h-screen bg-background text-foreground flex overflow-hidden font-sans")}>
      <div className="flex h-screen w-full overflow-hidden bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.08),transparent_35%),linear-gradient(135deg,#f8fafc,#f1f5f9_45%,#f8fafc)] dark:bg-[radial-gradient(circle_at_top_left,rgba(20,184,166,0.08),transparent_35%),linear-gradient(135deg,#0c0c0e,#121216_50%,#09090b)]">
        
        {/* --- LEFT SIDEBAR BACKDROP (Mobile) --- */}
        <AnimatePresence>
          {sidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}
        </AnimatePresence>
        
        {/* --- LEFT SIDEBAR (ChatGPT Style) --- */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="fixed inset-y-0 left-0 lg:relative flex h-full flex-col border-r border-border/80 bg-zinc-950 text-zinc-100 flex-shrink-0 z-50 overflow-hidden"
            >
              <div className="w-[320px] flex-shrink-0 flex flex-col h-full">
                {/* Sidebar Header */}
                <div className="flex h-16 items-center justify-between px-4 border-b border-zinc-900">
                  <div className="flex items-center gap-3 select-none">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg overflow-hidden bg-teal-600/20 border border-teal-500/30">
                      <img src="/caawiye_ai_logo.png" alt="Caawiye AI Logo" className="h-full w-full object-cover" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold tracking-wide text-zinc-200">Caawiye AI</h2>
                      <span className="text-[10px] uppercase font-bold tracking-wider text-teal-400/90">Caawiye Hub</span>
                    </div>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 flex"
                    onClick={() => setSidebarOpen(false)}
                  >
                    <PanelLeftClose className="h-5 w-5" />
                  </Button>
                </div>

                {/* Sidebar Controls */}
                <div className="p-3.5 space-y-3">
                  <Button
                    onClick={createConversation}
                    className="w-full justify-start gap-2.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 hover:text-white rounded-lg shadow-sm cursor-pointer"
                    variant="ghost"
                  >
                    <Plus className="h-4.5 w-4.5" />
                    New chat
                  </Button>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                    <Input
                      className="pl-9 h-9 bg-zinc-900/60 border-zinc-800 text-zinc-300 placeholder-zinc-500 text-xs rounded-lg focus-visible:ring-teal-500 focus-visible:border-teal-500"
                      placeholder="Search chats..."
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                    />
                  </div>
                </div>

                {/* Sidebar Chat History */}
                <div className="flex-1 overflow-y-auto px-2 pb-4 space-y-1">
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12 text-zinc-500 text-xs gap-2">
                      <span className="h-1.5 w-1.5 animate-ping rounded-full bg-teal-500" />
                      Loading chats...
                    </div>
                  ) : sidebarConversations.length === 0 ? (
                    <div className="text-center py-12 text-zinc-600 text-xs">No chats found</div>
                  ) : (
                    sidebarConversations.map((conversation) => {
                      const isSelected = conversation.id === activeId;
                      const isEditing = editingTitleId === conversation.id;
                      return (
                        <div
                          key={conversation.id}
                          className={cn(
                            "group relative flex items-center justify-between rounded-lg py-2.5 px-3 text-left text-xs transition duration-150 cursor-pointer select-none",
                            isSelected
                              ? "bg-zinc-900 text-zinc-100 font-medium"
                              : "text-zinc-400 hover:bg-zinc-900/40 hover:text-zinc-200",
                          )}
                          onClick={() => {
                            if (!isEditing) {
                              setActiveId(conversation.id);
                              if (window.innerWidth < 1024) {
                                setSidebarOpen(false);
                              }
                            }
                          }}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-6">
                            <Bot className="h-4 w-4 text-zinc-500 flex-shrink-0" />
                            {isEditing ? (
                              <input
                                className="w-full bg-zinc-950 border border-teal-500 px-1 py-0.5 rounded text-zinc-200 outline-none text-xs focus:ring-1 focus:ring-teal-500"
                                value={editTitleValue}
                                onChange={(e) => setEditTitleValue(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") renameConversation(conversation.id, editTitleValue);
                                  if (e.key === "Escape") setEditingTitleId(null);
                                }}
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                              />
                            ) : (
                              <span className="truncate pr-1 text-zinc-300 group-hover:text-zinc-100">
                                {conversation.title || "New conversation"}
                              </span>
                            )}
                          </div>

                          {/* Actions (Delete, Edit) */}
                          <div className="absolute right-2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {!isEditing && (
                              <>
                                <button
                                  className="p-1 hover:text-zinc-200 text-zinc-500 transition rounded hover:bg-zinc-800 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingTitleId(conversation.id);
                                    setEditTitleValue(conversation.title || "");
                                  }}
                                >
                                  <Edit2 className="h-3 w-3" />
                                </button>
                                <button
                                  className="p-1 hover:text-rose-400 text-zinc-500 transition rounded hover:bg-zinc-800 cursor-pointer"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteConversation(conversation.id);
                                  }}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Sidebar Footer User Details */}
                <div className="border-t border-zinc-900 p-3 bg-zinc-950/40">
                  <div className="flex items-center justify-between rounded-xl bg-zinc-900/60 border border-zinc-900 px-3 py-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 flex-shrink-0 font-bold text-xs select-none">
                        {userInitials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-zinc-200 truncate">{user.name}</p>
                        <p className="text-[10px] text-zinc-500 truncate">{user.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-zinc-500 hover:text-rose-400 hover:bg-zinc-800/50 rounded-lg cursor-pointer flex-shrink-0"
                      onClick={handleLogout}
                      title="Sign out"
                    >
                      <LogOut className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* --- MAIN CHAT AREA --- */}
        <main className="flex min-w-0 flex-1 flex-col h-full relative">
          
          {/* Header */}
          <header className="flex h-16 items-center justify-between border-b border-border/60 bg-background/80 px-4 backdrop-blur-xl z-20">
            <div className="flex items-center gap-3">
              {!sidebarOpen && (
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => setSidebarOpen(true)}
                >
                  <PanelLeftOpen className="h-5 w-5" />
                </Button>
              )}
              
              <div className="flex items-center gap-2">
                <select
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                  className="font-semibold text-sm bg-transparent border-none focus:outline-none focus:ring-0 cursor-pointer pr-7 text-foreground/90 hover:text-foreground select-none"
                >
                  {allAgents.map((agent) => (
                    <option key={agent.id} value={agent.id} className="bg-card text-foreground">
                      {agent.name}
                    </option>
                  ))}
                </select>
                
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 rounded-md hover:bg-zinc-900 text-zinc-400 hover:text-zinc-100 cursor-pointer"
                  onClick={() => setShowCreateAgentModal(true)}
                  title="Create Custom Agent"
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
                
                {!AGENT_PRESETS.some((p) => p.id === agentId) && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-6 w-6 rounded-md hover:bg-zinc-900 text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
                    onClick={() => void handleDeleteAgent(agentId)}
                    title="Delete Custom Agent"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}

                <div className="h-3 w-px bg-border/80 mx-1" />
                <select
                  value={model}
                  onChange={(e) => {
                    const newModel = e.target.value;
                    setModel(newModel);
                    if (typeof window !== "undefined") {
                      localStorage.setItem("caawiye_default_model", newModel);
                    }
                    updateActive((c) => ({ ...c, model: newModel }));
                  }}
                  className="text-xs bg-transparent border-none focus:outline-none focus:ring-0 text-muted-foreground cursor-pointer pr-7 hover:text-foreground select-none"
                >
                  {OPENROUTER_MODELS.map((item) => (
                    <option key={item.id} value={item.id} className="bg-card text-foreground">
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                size="icon"
                variant="ghost"
                className="text-muted-foreground hover:text-foreground cursor-pointer"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              >
                {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="text-muted-foreground hover:text-foreground cursor-pointer"
                onClick={() => exportConversation(activeConversation, "markdown")}
                title="Export chat as Markdown"
              >
                <Download className="h-4.5 w-4.5" />
              </Button>

              <Button
                size="icon"
                variant="ghost"
                className={cn(
                  "text-muted-foreground hover:text-foreground cursor-pointer",
                  rightSidebarOpen && "text-primary bg-primary/10"
                )}
                onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
                title="Agent & Config Panel"
              >
                <Settings className="h-5 w-5" />
              </Button>
            </div>
          </header>

          {/* Messages or Dashboard */}
          <div className="flex-1 overflow-y-auto px-4 py-8 relative">
            <div className="mx-auto max-w-3xl w-full h-full flex flex-col">
              
              {activeConversation.messages.length === 0 ? (
                // --- CHATGPT LANDING PAGE (DASHBOARD) ---
                <div className="flex-1 flex flex-col items-center justify-center text-center space-y-8 select-none py-12">
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-teal-500 to-indigo-500 p-0.5 shadow-xl shadow-teal-500/10 overflow-hidden">
                    <div className="flex h-full w-full items-center justify-center rounded-[14px] overflow-hidden bg-background">
                      <img src="/caawiye_ai_logo.png" alt="Caawiye AI Logo" className="h-full w-full object-cover animate-pulse" />
                    </div>
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-teal-500"></span>
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-teal-500 via-emerald-400 to-indigo-500 bg-clip-text text-transparent sm:text-4xl">
                      How can I help you today?
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Choose an agent preset and model above. Start with templates below or type a message.
                    </p>
                  </div>

                  {/* Starter Prompts Grid */}
                  <div className="grid grid-cols-1 gap-3 w-full sm:grid-cols-2 mt-6">
                    {STARTER_PROMPTS[agentId]?.map((prompt) => (
                      <Card
                        key={prompt}
                        className="p-4 text-left border border-border/80 bg-card/40 hover:bg-card/90 transition duration-200 cursor-pointer shadow-sm group relative overflow-hidden"
                        onClick={() => handleStarterPromptClick(prompt)}
                      >
                        <p className="text-xs font-semibold text-foreground/80 group-hover:text-foreground">
                          {prompt}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-1 select-none">
                          Click to ask {selectedAgent.name}
                        </p>
                        <div className="absolute right-3 bottom-3 text-teal-500 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Send className="h-3 w-3" />
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              ) : (
                // --- MESSAGE FLOW ---
                <div className="space-y-6 flex-1">
                  <AnimatePresence initial={false}>
                    {activeConversation.messages.map((message) => {
                      const isUser = message.role === "user";
                      return (
                        <motion.div
                          key={message.id}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.15 }}
                          className={cn("flex w-full gap-4", isUser ? "justify-end" : "justify-start")}
                        >
                          {!isUser && (
                            <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-teal-500/10 border border-teal-500/25 text-teal-400 flex-shrink-0 text-xs">
                              {(() => {
                                const Icon = agentIcons[agentId] ?? Bot;
                                return <Icon className="h-4.5 w-4.5" />;
                              })()}
                            </div>
                          )}

                          <div
                            className={cn(
                              "max-w-[85%] text-sm px-4 py-3 leading-7 shadow-sm rounded-2xl",
                              isUser
                                ? "bg-primary text-primary-foreground font-medium rounded-tr-none"
                                : "border border-border/80 bg-card/65 dark:bg-card/45 backdrop-blur-md text-foreground rounded-tl-none"
                            )}
                          >
                            {isUser ? (
                              <p className="whitespace-pre-wrap">{message.content}</p>
                            ) : message.content ? (
                              <MarkdownContent content={message.content} />
                            ) : (
                              <div className="inline-flex items-center gap-2.5 text-muted-foreground text-xs py-1 select-none">
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                                </span>
                                Agent thinking...
                              </div>
                            )}
                          </div>

                          {isUser && (
                            <div className="h-8 w-8 rounded-lg flex items-center justify-center bg-primary/10 border border-primary/20 text-primary flex-shrink-0 font-bold text-xs select-none">
                              U
                            </div>
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>
          </div>

          {/* ChatGPT-style Bottom Input Area */}
          <div className="p-4 bg-gradient-to-t from-background via-background/90 to-transparent pt-8 select-none">
            <div className="mx-auto max-w-3xl w-full space-y-3">
              
              {/* Message inputs box */}
              <div className="relative flex items-end w-full border border-border bg-card/60 dark:bg-card/30 rounded-2xl p-2.5 pr-12 shadow-sm focus-within:ring-2 focus-within:ring-teal-500/20 focus-within:border-teal-500 transition">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept=".txt,.csv,.pdf,.docx"
                  onChange={handleFileChange}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-xl text-muted-foreground hover:text-foreground cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <RefreshCw className="h-4.5 w-4.5 animate-spin text-teal-500" />
                  ) : (
                    <Paperclip className="h-4.5 w-4.5" />
                  )}
                </Button>
                
                <Textarea
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      void submitMessage();
                    }
                  }}
                  rows={1}
                  className="flex-1 min-h-[36px] max-h-[160px] py-2 px-3 border-none bg-transparent resize-none focus-visible:ring-0 focus-visible:ring-offset-0 text-sm placeholder:text-muted-foreground/70"
                  placeholder={`Message ${selectedAgent.name}...`}
                />

                <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
                  {isGenerating ? (
                    <Button
                      variant="destructive"
                      size="icon"
                      className="h-8 w-8 rounded-xl cursor-pointer"
                      onClick={() => abortRef.current?.abort()}
                    >
                      <Square className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      size="icon"
                      className={cn(
                        "h-8 w-8 rounded-xl transition duration-200 cursor-pointer",
                        input.trim()
                          ? "bg-teal-500 hover:bg-teal-600 text-zinc-950 font-bold"
                          : "bg-muted text-muted-foreground hover:bg-muted"
                      )}
                      disabled={!input.trim()}
                      onClick={() => void submitMessage()}
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Disclaimer */}
              <p className="text-[10px] text-center text-muted-foreground/60 select-none">
                Caawiye AI can make mistakes. Consider checking important information.
              </p>
            </div>
          </div>
        </main>

        {/* --- RIGHT SIDEBAR BACKDROP (Mobile) --- */}
        <AnimatePresence>
          {rightSidebarOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setRightSidebarOpen(false)}
            />
          )}
        </AnimatePresence>

        {/* --- COLLAPSIBLE RIGHT DRAWER (Settings & Profile) --- */}
        <AnimatePresence>
          {rightSidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 360, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="fixed inset-y-0 right-0 lg:relative h-full border-l border-border/80 bg-card/95 dark:bg-card/85 backdrop-blur-md flex-shrink-0 z-50 overflow-y-auto overflow-x-hidden"
            >
              <div className="w-[360px] flex-shrink-0 flex flex-col min-h-full">
                <div className="p-4 border-b border-border/85 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Settings className="h-5 w-5 text-primary" />
                    <h2 className="text-sm font-bold tracking-tight">Settings & Profile</h2>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
                    onClick={() => setRightSidebarOpen(false)}
                  >
                    <PanelRightClose className="h-5 w-5" />
                  </Button>
                </div>

                <div className="p-4 space-y-5">
                  
                  {/* User Profile Details Card */}
                  <Card className="p-4 border border-border/90 bg-background/50 flex flex-col items-center text-center space-y-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-500/10 border border-teal-500/20 text-teal-400 font-bold text-sm select-none animate-pulse">
                      {userInitials}
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-foreground truncate max-w-[280px]">{user.name}</h3>
                      <p className="text-xs text-muted-foreground truncate max-w-[280px]">{user.email}</p>
                    </div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-0.5 rounded-full select-none">
                      {user.plan} PLAN
                    </span>
                  </Card>

                  {/* General settings (Theme toggle, Clear history) */}
                  <Card className="p-4 space-y-4 border border-border/90 bg-background/50">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">Theme</span>
                      <div className="flex bg-muted rounded-lg p-0.5 border border-border">
                        <button
                          className={cn(
                            "px-2.5 py-1 text-[11px] font-semibold rounded-md transition duration-150 cursor-pointer select-none flex items-center gap-1",
                            theme === "light"
                              ? "bg-card text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                          onClick={() => setTheme("light")}
                        >
                          <Sun className="h-3.5 w-3.5" />
                          Light
                        </button>
                        <button
                          className={cn(
                            "px-2.5 py-1 text-[11px] font-semibold rounded-md transition duration-150 cursor-pointer select-none flex items-center gap-1",
                            theme === "dark"
                              ? "bg-card text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                          onClick={() => setTheme("dark")}
                        >
                          <Moon className="h-3.5 w-3.5" />
                          Dark
                        </button>
                      </div>
                    </div>

                    <div className="h-px bg-border/60" />

                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">History</span>
                      <Button
                        variant="destructive"
                        className="h-8 rounded-lg text-xs font-semibold px-3 cursor-pointer shadow-sm"
                        onClick={clearAllConversations}
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Clear all chats
                      </Button>
                    </div>
                  </Card>

                  {/* Selected Agent Card */}
                  <Card className="p-4 border border-border/90 bg-background/50">
                    <div className="mb-2.5 flex items-center gap-2.5">
                      <div className={cn("h-7 w-7 rounded-lg bg-gradient-to-tr p-0.5 text-white flex items-center justify-center flex-shrink-0 shadow-sm", agentColors[selectedAgent.id] ?? "from-teal-500 to-indigo-500")}>
                        {(() => {
                          const Icon = agentIcons[selectedAgent.id] ?? Bot;
                          return <Icon className="h-4.5 w-4.5 text-white" />;
                        })()}
                      </div>
                      <h3 className="text-sm font-bold text-foreground">{selectedAgent.name}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {selectedAgent.description}
                    </p>
                  </Card>

                  {/* Knowledge Base */}
                  <Card className="p-4 border border-border/90 bg-background/50">
                    <div className="flex items-center gap-2 border-b border-border/60 pb-2 mb-3">
                      <FileText className="h-4.5 w-4.5 text-primary" />
                      <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Knowledge base</h3>
                    </div>
                    {documents.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border bg-card/40 p-4 text-center text-xs text-muted-foreground leading-relaxed select-none">
                        No documents uploaded yet. Click the paperclip icon in the input area to upload and index documents.
                      </div>
                    ) : (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                        {documents.map((doc) => {
                          const sizeKb = doc.metadata?.size ? Math.round((doc.metadata as any).size / 1024) : 0;
                          return (
                            <div
                              key={doc.id}
                              className="group flex items-center justify-between rounded-lg border border-border/60 bg-card/30 p-2.5 hover:bg-card/60 transition duration-150"
                            >
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <FileText className="h-4 w-4 text-teal-500 flex-shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-medium text-foreground truncate" title={doc.title}>
                                    {doc.title}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground mt-0.5">
                                    {sizeKb} KB • {new Date(doc.createdAt).toLocaleDateString()}
                                  </p>
                                </div>
                              </div>
                              <button
                                className="p-1 hover:text-rose-400 text-muted-foreground transition rounded hover:bg-zinc-800/50 cursor-pointer flex-shrink-0"
                                onClick={() => deleteDocument(doc.id)}
                                title="Delete document"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>

                  {/* Collapsible Advanced Parameters */}
                  <Card className="p-4 space-y-3 border border-border/90 bg-background/50">
                    <button
                      type="button"
                      className="w-full flex items-center justify-between text-xs font-bold text-foreground uppercase tracking-wider cursor-pointer"
                      onClick={() => setAdvancedOpen(!advancedOpen)}
                    >
                      <div className="flex items-center gap-2">
                        <Brain className="h-4.5 w-4.5 text-primary" />
                        <span>Advanced Parameters</span>
                      </div>
                      <ChevronDown className={cn("h-4 w-4 text-muted-foreground transition-transform duration-200", advancedOpen && "rotate-180")} />
                    </button>

                    {advancedOpen && (
                      <div className="space-y-4 pt-3 border-t border-border/60">
                        {/* Temperature Range Slider */}
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground mb-2">
                            <span>Temperature</span>
                            <span className="text-foreground bg-muted px-1.5 py-0.5 rounded font-mono font-bold">{temperature.toFixed(1)}</span>
                          </div>
                          <input
                            className="w-full accent-primary h-1 bg-muted rounded-lg appearance-none cursor-pointer"
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={temperature}
                            onChange={(event) => setTemperature(Number(event.target.value))}
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground/60 mt-1 select-none font-mono">
                            <span>Precise (0.0)</span>
                            <span>Creative (1.0)</span>
                          </div>
                        </div>

                        {/* Max Tokens Range */}
                        <div>
                          <label className="block text-[11px] font-semibold text-muted-foreground mb-2">
                            Max Tokens
                          </label>
                          <Input
                            className="h-8 bg-background border-border text-xs rounded-lg font-mono focus-visible:ring-primary focus-visible:border-primary"
                            type="number"
                            value={maxTokens}
                            onChange={(event) => setMaxTokens(Number(event.target.value))}
                          />
                        </div>
                      </div>
                    )}
                  </Card>

                  {/* Admin Metrics Snapshot (Visible to ADMIN and OWNER roles only) */}
                  {(user.role === "ADMIN" || user.role === "OWNER") && (
                    <Card className="p-4 border border-border/90 bg-background/50">
                      <div className="flex items-center gap-2 border-b border-border/60 pb-2 mb-3.5">
                        <Shield className="h-4.5 w-4.5 text-primary" />
                        <h3 className="text-xs font-bold text-foreground uppercase tracking-wider">Admin snapshot</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-3 select-none">
                        {metrics.map((metric) => (
                          <div key={metric.label} className="rounded-xl border border-border bg-card/60 p-3 flex flex-col justify-between">
                            <metric.icon className="h-4 w-4 text-muted-foreground" />
                            <div className="mt-2">
                              <p className="text-base font-bold text-foreground font-mono">{metric.value}</p>
                              <p className="text-[10px] text-muted-foreground font-medium">{metric.label}</p>
                            </div>
                            <span className="text-[10px] text-emerald-500 font-bold mt-1 bg-emerald-500/10 px-1.5 py-0.5 rounded-md w-fit">
                              {metric.trend}
                            </span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  )}

                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* --- CUSTOM AGENT CREATION MODAL --- */}
        {showCreateAgentModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-zinc-900">
                <h3 className="text-lg font-bold text-zinc-100">Abuur Caawiye Cusub</h3>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 rounded-lg cursor-pointer"
                  onClick={() => setShowCreateAgentModal(false)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">Magaca Caawiyaha (Name)</label>
                  <input
                    type="text"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 outline-none placeholder:text-zinc-600 transition"
                    placeholder="e.g. Tarjumaan, Baraha Xisaabta..."
                    value={newAgentName}
                    onChange={(e) => setNewAgentName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">Faahfaahin Kooban (Description)</label>
                  <input
                    type="text"
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 outline-none placeholder:text-zinc-600 transition"
                    placeholder="e.g. Caawiyaha u tarjumaya wixii Ingiriis ah Soomaali..."
                    value={newAgentDesc}
                    onChange={(e) => setNewAgentDesc(e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-400 uppercase tracking-wider mb-1.5">System Prompt (Awaamiirta Caawiyaha)</label>
                  <textarea
                    rows={5}
                    className="w-full bg-zinc-900 border border-zinc-800 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 outline-none placeholder:text-zinc-600 transition resize-none"
                    placeholder="e.g. Waxaad tahay tarjumaan heer sare ah. Shaqadaadu waa inaad wixii qoraal ah ee laguu soo diro u tarjunto Af-Soomaali nadiif ah..."
                    value={newAgentPrompt}
                    onChange={(e) => setNewAgentPrompt(e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-zinc-900">
                <Button
                  variant="ghost"
                  className="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 cursor-pointer"
                  onClick={() => setShowCreateAgentModal(false)}
                >
                  Ka laabo (Cancel)
                </Button>
                <Button
                  className="bg-teal-500 hover:bg-teal-600 text-zinc-950 font-bold px-4 py-2 text-sm rounded-xl transition cursor-pointer"
                  disabled={!newAgentName.trim() || !newAgentPrompt.trim() || isCreatingAgent}
                  onClick={() => void handleCreateAgent()}
                >
                  {isCreatingAgent ? "La abuurayaa..." : "Abuur Caawiye"}
                </Button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
