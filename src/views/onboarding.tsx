import "@/index.css";

import { ArrowRight, GraduationCap, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useLayout, useSendFollowUpMessage } from "skybridge/web";
import { useToolInfo } from "@/helpers.js";
import { useModelVisibleState } from "./use-model-visible-state.js";

type Level = "unknown" | "A1" | "A2" | "B1" | "B2";

type OnboardingState = {
  name: string;
  estimatedLevel: Level;
  sample: string;
  started: boolean;
};

const LEVELS: Array<{ label: string; value: Level; hint: string }> = [
  { label: "Place me", value: "unknown", hint: "Quick check" },
  { label: "A1", value: "A1", hint: "Basics" },
  { label: "A2", value: "A2", hint: "Simple chats" },
  { label: "B1", value: "B1", hint: "Everyday topics" },
  { label: "B2", value: "B2", hint: "Confident" },
];

export default function Onboarding() {
  const { theme } = useLayout();
  const { output } = useToolInfo<"start">();
  const sendFollowUpMessage = useSendFollowUpMessage();
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [state, setState] = useModelVisibleState<OnboardingState>({
    name: "",
    estimatedLevel: "unknown",
    sample: "",
    started: false,
  });

  useEffect(() => {
    if (output?.name && !state.name) {
      setState((prev) => ({ ...prev, name: output.name ?? "" }));
    }
  }, [output?.name, setState, state.name]);

  const update = <K extends keyof OnboardingState>(
    key: K,
    value: OnboardingState[K],
  ) => {
    setState((prev) => ({ ...prev, [key]: value }));
  };

  const beginLesson = async () => {
    setIsSending(true);
    setSent(false);
    setState((prev) => ({ ...prev, started: true }));

    const learner = state.name.trim() || "the learner";
    const level =
      state.estimatedLevel === "unknown"
        ? "unknown, so run a very short placement check first"
        : state.estimatedLevel;
    const sample = state.sample.trim()
      ? `Their German sample is: "${state.sample.trim()}".`
      : "They did not provide a German sample.";

    try {
      await sendFollowUpMessage(
        `Start a short German lesson for ${learner}. Their selected level is ${level}. ${sample} Keep this demo concise. If the level is unknown, ask one short placement question and wait. Otherwise, call show_lesson with a compact textbook-style lesson. After I rate the lesson Easy, Medium, or Hard, use that feedback to call show_quiz with exactly 2 multiple-choice questions.`,
      );
      setSent(true);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main
      className={`${theme === "dark" ? "dark" : ""} mx-auto w-full max-w-2xl bg-background text-foreground`}
    >
      <section className="grid gap-6 p-5">
        <header className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
            <GraduationCap className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="type-text-xs font-medium uppercase text-muted-foreground">
              German coach
            </p>
            <h1 className="type-display-xs font-mozilla font-semibold">
              Start a short lesson
            </h1>
          </div>
        </header>

        <label className="grid gap-1.5">
          <span className="type-text-sm font-medium">Name</span>
          <input
            value={state.name}
            onChange={(event) => update("name", event.target.value)}
            placeholder="Olof"
            className="h-10 rounded-md bg-muted px-3 text-sm outline-none transition focus:bg-background focus:ring-2 focus:ring-ring/40"
          />
        </label>

        <div className="grid gap-2">
          <p className="type-text-sm font-medium">Starting point</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {LEVELS.map((level) => {
              const selected = state.estimatedLevel === level.value;
              return (
                <button
                  key={level.value}
                  type="button"
                  onClick={() => update("estimatedLevel", level.value)}
                  className={`min-h-16 rounded-md px-3 py-2 text-left transition ${
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted hover:bg-muted/70"
                  }`}
                >
                  <span className="block text-sm font-semibold">
                    {level.label}
                  </span>
                  <span
                    className={`block text-xs ${
                      selected
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground"
                    }`}
                  >
                    {level.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <label className="grid gap-1.5">
          <span className="type-text-sm font-medium">German sample</span>
          <input
            value={state.sample}
            onChange={(event) => update("sample", event.target.value)}
            placeholder="Ich lerne Deutsch."
            className="h-10 rounded-md bg-muted px-3 text-sm outline-none transition focus:bg-background focus:ring-2 focus:ring-ring/40"
          />
        </label>

        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="type-text-xs text-muted-foreground">
            {sent
              ? "Request sent. Watch the chat for your lesson."
              : "The teacher will adapt the lesson in chat."}
          </p>
          <button
            type="button"
            onClick={beginLesson}
            disabled={isSending}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSending ? (
              <Send className="size-4 animate-pulse" />
            ) : (
              <ArrowRight className="size-4" />
            )}
            Begin
          </button>
        </div>
      </section>
    </main>
  );
}
