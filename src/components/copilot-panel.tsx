"use client";

import { useMemo, useState } from "react";
import { Bot, LoaderCircle, Sparkles } from "lucide-react";
import { Badge, Button, GlassPanel, Input } from "@/components/ui";
import type { AppRole } from "@/lib/api/contracts";
import { streamCandidateAssistant, streamOpsCopilot } from "@/lib/api/assistant";

type CopilotPanelProps = {
  title: string;
  description: string;
  placeholder: string;
  mode: "ops" | "candidate";
  role?: AppRole;
  context?: Record<string, unknown>;
  suggestedPrompts: string[];
};

export function CopilotPanel({
  title,
  description,
  placeholder,
  mode,
  role = "COORDINATOR",
  context = {},
  suggestedPrompts,
}: CopilotPanelProps) {
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [citations, setCitations] = useState<
    Array<{ source: string; chunk_id: string; excerpt: string; score: number }>
  >([]);
  const [suggestedActions, setSuggestedActions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const resolvedContext = useMemo(() => context, [context]);

  async function handleAsk(prompt: string) {
    setMessage(prompt);
    setAnswer("");
    setCitations([]);
    setSuggestedActions([]);
    setLoading(true);

    const onEvent = (event: Record<string, unknown>) => {
      if (event.type === "chunk") {
        setAnswer((current) => current + String(event.delta || ""));
      }
      if (event.type === "done") {
        setCitations((event.citations as typeof citations) || []);
        setSuggestedActions((event.suggested_actions as string[]) || []);
      }
    };

    try {
      if (mode === "ops") {
        await streamOpsCopilot(prompt, role, resolvedContext, onEvent);
      } else {
        await streamCandidateAssistant(prompt, resolvedContext, onEvent);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <GlassPanel className="p-6">
      <div className="flex items-start gap-3">
        <div className="rounded-2xl bg-sky-400/10 p-3">
          <Bot className="size-5 text-sky-300" />
        </div>
        <div>
          <Badge tone="violet">GenAI copilot</Badge>
          <h3 className="mt-4 text-xl font-semibold text-white">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-400">{description}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        <Input
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder={placeholder}
          className="md:flex-1"
        />
        <Button type="button" onClick={() => void handleAsk(message)} disabled={loading || !message.trim()}>
          {loading ? <LoaderCircle className="mr-2 size-4 animate-spin" /> : <Sparkles className="mr-2 size-4" />}
          Ask copilot
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {suggestedPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleAsk(prompt)}
            className="rounded-full border border-white/10 bg-slate-950/40 px-3 py-2 text-xs text-slate-300 transition hover:border-sky-400/30 hover:text-white"
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="mt-6 rounded-3xl border border-white/10 bg-slate-950/35 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-400">Answer</p>
        <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-200">
          {answer || "The copilot response will appear here with grounded citations and suggested actions."}
        </p>
      </div>

      {citations.length > 0 ? (
        <div className="mt-6">
          <p className="text-sm font-medium text-white">Grounding citations</p>
          <div className="mt-3 grid gap-3">
            {citations.map((citation) => (
              <div key={citation.chunk_id} className="rounded-2xl border border-white/10 bg-slate-950/35 p-4">
                <p className="text-xs uppercase tracking-[0.22em] text-sky-300">{citation.source}</p>
                <p className="mt-2 text-sm leading-6 text-slate-300">{citation.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {suggestedActions.length > 0 ? (
        <div className="mt-6">
          <p className="text-sm font-medium text-white">Suggested next actions</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestedActions.map((item) => (
              <Badge key={item} tone="sky">
                {item}
              </Badge>
            ))}
          </div>
        </div>
      ) : null}
    </GlassPanel>
  );
}
