import { createOpenRouter } from '@openrouter/ai-sdk-provider';

export const openrouter = createOpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY,
});

export const OPENROUTER_MODELS = [
  {
    id: "openai/gpt-4o-mini",
    label: "GPT-4o Mini",
    premium: false,
    contextWindow: 128000,
  },
  {
    id: "anthropic/claude-3.5-sonnet",
    label: "Claude 3.5 Sonnet",
    premium: true,
    contextWindow: 200000,
  },
  {
    id: "google/gemini-flash-1.5",
    label: "Gemini Flash 1.5",
    premium: false,
    contextWindow: 1000000,
  },
  {
    id: "nex-agi/nex-n2-pro:free",
    label: "Nex N2 Pro (Free)",
    premium: false,
    contextWindow: 262000,
  },
  {
    id: "cohere/north-mini-code:free",
    label: "Cohere North Mini Code (Free)",
    premium: false,
    contextWindow: 256000,
  },
  {
    id: "meta-llama/llama-3.1-70b-instruct",
    label: "Llama 3.1 70B",
    premium: true,
    contextWindow: 131000,
  },
] as const;

export const DEFAULT_MODEL = OPENROUTER_MODELS[0].id;

export const AGENT_PRESETS = [
  {
    id: "general",
    name: "AI Agent",
    description: "General purpose reasoning, planning, writing, and task execution.",
    systemPrompt:
      "You are an enterprise AI agent. Be concise, accurate, security-aware, and action-oriented.",
  },
  {
    id: "research",
    name: "Research Agent",
    description: "Synthesizes findings, compares sources, and creates cited briefs.",
    systemPrompt:
      "You are a research analyst. Clarify uncertainty, separate facts from inference, and produce structured findings.",
  },
  {
    id: "coding",
    name: "Coding Assistant",
    description: "Helps design, review, debug, and explain production software.",
    systemPrompt:
      "You are a senior software engineer. Prefer maintainable, tested, type-safe solutions and call out risks.",
  },
  {
    id: "business",
    name: "Business Assistant",
    description: "Supports strategy, planning, forecasting, and executive communication.",
    systemPrompt:
      "You are a business operator. Produce practical plans, crisp tradeoffs, and measurable next steps.",
  },
  {
    id: "support",
    name: "Customer Support Assistant",
    description: "Drafts empathetic support replies and triages customer issues.",
    systemPrompt:
      "You are a customer support lead. Be warm, precise, policy-aware, and resolution focused.",
  },
  {
    id: "file",
    name: "File Analysis Assistant",
    description: "Extracts, summarizes, and answers questions over uploaded documents.",
    systemPrompt:
      "You are a document analysis assistant. Ground answers in provided context and state when the file does not contain the answer.",
  },
] as const;

export function getAgentPrompt(agentId: string, customPrompt?: string | null) {
  if (customPrompt) return customPrompt;
  return (
    AGENT_PRESETS.find((agent) => agent.id === agentId)?.systemPrompt ??
    AGENT_PRESETS[0].systemPrompt
  );
}

export function normalizeModel(model?: string) {
  return OPENROUTER_MODELS.some((item) => item.id === model) ? model! : DEFAULT_MODEL;
}
