import "@/index.css";

import { ArrowRight, BookOpen, Gauge, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLayout, useSendFollowUpMessage } from "skybridge/web";
import { useToolInfo } from "@/helpers.js";
import { useModelVisibleState } from "./use-model-visible-state.js";

type Difficulty = "easy" | "medium" | "hard" | null;

type LessonState = {
  lessonKey: string;
  difficulty: Difficulty;
  sent: boolean;
};

const DIFFICULTY_OPTIONS: Array<{
  value: Exclude<Difficulty, null>;
  label: string;
  hint: string;
}> = [
  { value: "easy", label: "Easy", hint: "Quiz me harder" },
  { value: "medium", label: "Medium", hint: "Right level" },
  { value: "hard", label: "Hard", hint: "Slow down" },
];

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function Lesson() {
  const { theme } = useLayout();
  const { output, isPending } = useToolInfo<"show_lesson">();
  const sendFollowUpMessage = useSendFollowUpMessage();
  const [isSending, setIsSending] = useState(false);
  const [state, setState] = useModelVisibleState<LessonState>({
    lessonKey: "",
    difficulty: null,
    sent: false,
  });

  const lessonKey = useMemo(() => {
    return `${output?.lessonTitle ?? "lesson"}:${output?.estimatedLevel ?? ""}`;
  }, [output?.estimatedLevel, output?.lessonTitle]);

  useEffect(() => {
    if (lessonKey && state.lessonKey !== lessonKey) {
      setState({ lessonKey, difficulty: null, sent: false });
    }
  }, [lessonKey, setState, state.lessonKey]);

  const chooseDifficulty = async (difficulty: Exclude<Difficulty, null>) => {
    if (!output) {
      return;
    }

    setIsSending(true);
    setState({ lessonKey, difficulty, sent: false });

    try {
      await sendFollowUpMessage(
        `I rated the lesson "${output.lessonTitle}" as ${difficulty}. Use this feedback to tune the next step. If it was hard, briefly simplify or recap first. Then call show_quiz with exactly 2 multiple-choice questions for this lesson.`,
      );
      setState({ lessonKey, difficulty, sent: true });
    } finally {
      setIsSending(false);
    }
  };

  const requestRegenerate = async () => {
    if (!output) {
      return;
    }

    setIsSending(true);
    setState({ lessonKey, difficulty: "hard", sent: false });

    try {
      await sendFollowUpMessage(
        `Regenerate the lesson "${output.lessonTitle}" at a simpler level for ${output.estimatedLevel}. Keep it compact and call show_lesson again with clearer examples.`,
      );
      setState({ lessonKey, difficulty: "hard", sent: true });
    } finally {
      setIsSending(false);
    }
  };

  if (isPending || !output) {
    return (
      <main
        className={`${theme === "dark" ? "dark" : ""} mx-auto w-full max-w-3xl bg-background p-5 text-foreground`}
      >
        <p className="type-text-sm text-muted-foreground">
          Preparing the lesson...
        </p>
      </main>
    );
  }

  return (
    <main
      className={`${theme === "dark" ? "dark" : ""} mx-auto w-full max-w-3xl bg-background text-foreground`}
    >
      <article className="grid gap-6 p-5">
        <header className="grid gap-3">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="size-4" />
            <p className="type-text-xs font-medium uppercase">
              {output.estimatedLevel} lesson
            </p>
          </div>
          <div className="grid gap-1">
            <h1 className="type-display-xs font-mozilla font-semibold">
              {output.lessonTitle}
            </h1>
            {output.lessonSubtitle ? (
              <p className="type-text-sm text-muted-foreground">
                {output.lessonSubtitle}
              </p>
            ) : null}
          </div>
          <p className="max-w-2xl type-text-sm text-foreground">
            {output.objective}
          </p>
        </header>

        <div className="grid gap-5">
          {output.sections.map((section, index) => (
            <section
              key={`${section.heading}-${index}`}
              className="grid gap-2 border-t border-border/70 pt-5 first:border-t-0 first:pt-0"
            >
              <div className="flex items-baseline gap-3">
                <span className="type-text-xs font-semibold text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2 className="type-text-lg font-mozilla font-semibold">
                  {section.heading}
                </h2>
              </div>
              <p className="max-w-2xl type-text-sm leading-6 text-muted-foreground">
                {section.body}
              </p>

              {section.examples?.length ? (
                <div className="grid gap-2 pt-1">
                  {section.examples.map((example, exampleIndex) => (
                    <div
                      key={`${section.heading}-${exampleIndex}`}
                      className="rounded-md bg-muted px-3 py-2"
                    >
                      <p className="type-text-sm font-medium">
                        {example.german}
                      </p>
                      {example.english || example.note ? (
                        <p className="mt-1 type-text-xs text-muted-foreground">
                          {[example.english, example.note]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </section>
          ))}
        </div>

        <section className="grid gap-3 border-t border-border/70 pt-5">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
              <Gauge className="size-4" />
            </div>
            <div className="min-w-0">
              <h2 className="type-text-sm font-semibold">How did this feel?</h2>
              <p className="mt-1 type-text-sm text-muted-foreground">
                {output.recap}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTY_OPTIONS.map((option) => {
              const selected = state.difficulty === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => chooseDifficulty(option.value)}
                  disabled={isSending}
                  className={cx(
                    "min-h-16 rounded-md px-3 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-60",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted hover:bg-muted/70",
                  )}
                >
                  <span className="block text-sm font-semibold">
                    {option.label}
                  </span>
                  <span
                    className={cx(
                      "block text-xs",
                      selected
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={requestRegenerate}
              disabled={isSending}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-muted px-3 text-sm font-medium transition hover:bg-muted/70 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw className="size-4" />
              Simpler version
            </button>
            <p className="type-text-xs text-muted-foreground">
              {state.sent
                ? "Feedback sent. Watch the chat for the next step."
                : "Your rating tunes the quiz."}
            </p>
            {isSending ? (
              <div className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
                <ArrowRight className="size-4 animate-pulse" />
                Sending...
              </div>
            ) : null}
          </footer>
        </section>
      </article>
    </main>
  );
}
