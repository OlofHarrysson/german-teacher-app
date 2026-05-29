import "@/index.css";

import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLayout, useSendFollowUpMessage } from "skybridge/web";
import { useToolInfo } from "@/helpers.js";
import { useModelVisibleState } from "./use-model-visible-state.js";

type Answer = {
  selectedIndex: number;
  isCorrect: boolean;
  attempts: number;
};

type QuizState = {
  quizKey: string;
  answers: Record<string, Answer>;
  completed: boolean;
};

type Question = {
  id: string;
  prompt: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
};

function cx(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

export default function Quiz() {
  const { theme } = useLayout();
  const { output, isPending } = useToolInfo<"show_quiz">();
  const sendFollowUpMessage = useSendFollowUpMessage();
  const [isSending, setIsSending] = useState(false);
  const [state, setState] = useModelVisibleState<QuizState>({
    quizKey: "",
    answers: {},
    completed: false,
  });

  const questions = useMemo<Question[]>(() => {
    return (output?.questions ?? []).map((question, index) => {
      const choices = question.choices.slice(0, 4);
      const correctIndex =
        question.correctIndex >= 0 && question.correctIndex < choices.length
          ? question.correctIndex
          : 0;

      return {
        ...question,
        id: question.id || `q${index + 1}`,
        choices,
        correctIndex,
      };
    });
  }, [output?.questions]);

  const quizKey = useMemo(() => {
    return `${output?.lessonTitle ?? "quiz"}:${questions
      .map((question) => question.id)
      .join("|")}`;
  }, [output?.lessonTitle, questions]);

  useEffect(() => {
    if (quizKey && state.quizKey !== quizKey) {
      setState({ quizKey, answers: {}, completed: false });
    }
  }, [quizKey, setState, state.quizKey]);

  const correctCount = questions.filter(
    (question) => state.answers[question.id]?.isCorrect,
  ).length;
  const completed = questions.length > 0 && correctCount === questions.length;

  useEffect(() => {
    if (completed !== state.completed && state.quizKey === quizKey) {
      setState((prev) => ({ ...prev, completed }));
    }
  }, [completed, quizKey, setState, state.completed, state.quizKey]);

  const selectAnswer = (question: Question, selectedIndex: number) => {
    setState((prev) => {
      const base =
        prev.quizKey === quizKey
          ? prev
          : { quizKey, answers: {}, completed: false };
      const previousAnswer = base.answers[question.id];
      const nextAnswers = {
        ...base.answers,
        [question.id]: {
          selectedIndex,
          isCorrect: selectedIndex === question.correctIndex,
          attempts: (previousAnswer?.attempts ?? 0) + 1,
        },
      };

      return {
        quizKey,
        answers: nextAnswers,
        completed: questions.every((item) => nextAnswers[item.id]?.isCorrect),
      };
    });
  };

  const resetQuiz = () => {
    setState({ quizKey, answers: {}, completed: false });
  };

  const requestNextLesson = async () => {
    if (!output) {
      return;
    }

    setIsSending(true);
    try {
      await sendFollowUpMessage(
        `I completed the German quiz "${output.lessonTitle}" with ${correctCount}/${questions.length} correct. Use my quiz performance and level ${output.estimatedLevel} to explain any mistakes in one sentence, then call show_lesson with the next compact textbook-style German lesson.`,
      );
    } finally {
      setIsSending(false);
    }
  };

  if (isPending || !output) {
    return (
      <main
        className={`${theme === "dark" ? "dark" : ""} mx-auto w-full max-w-2xl bg-background p-5 text-foreground`}
      >
        <p className="type-text-sm text-muted-foreground">
          Preparing the quiz...
        </p>
      </main>
    );
  }

  return (
    <main
      className={`${theme === "dark" ? "dark" : ""} mx-auto w-full max-w-3xl bg-background text-foreground`}
    >
      <section className="grid gap-5 p-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="type-text-xs font-medium uppercase text-muted-foreground">
              {output.estimatedLevel} lesson quiz
            </p>
            <h1 className="type-display-xs font-mozilla font-semibold">
              {output.lessonTitle}
            </h1>
            <p className="mt-1 type-text-sm text-muted-foreground">
              {output.lessonSummary}
            </p>
          </div>
          <div className="rounded-md bg-muted px-3 py-2 text-sm font-medium">
            {correctCount}/{questions.length}
          </div>
        </header>

        <div className="grid">
          {questions.map((question, index) => {
            const answer = state.answers[question.id];
            return (
              <article
                key={question.id}
                className="grid gap-3 border-t border-border/70 py-4 first:border-t-0 first:pt-0"
              >
                <div className="flex gap-3">
                  <div className="grid size-7 shrink-0 place-items-center rounded-md bg-primary/10 text-xs font-semibold text-primary">
                    {index + 1}
                  </div>
                  <p className="type-text-sm font-medium">{question.prompt}</p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {question.choices.map((choice, choiceIndex) => {
                    const selected = answer?.selectedIndex === choiceIndex;
                    const selectedCorrect = selected && answer?.isCorrect;
                    const selectedWrong = selected && answer && !answer.isCorrect;

                    return (
                      <button
                        key={`${question.id}-${choiceIndex}`}
                        type="button"
                        disabled={answer?.isCorrect}
                        onClick={() => selectAnswer(question, choiceIndex)}
                        className={cx(
                          "min-h-11 rounded-md px-3 py-2 text-left text-sm transition disabled:cursor-default",
                          selectedCorrect &&
                            "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-100",
                          selectedWrong &&
                            "bg-rose-50 text-rose-950 ring-1 ring-rose-500 dark:bg-rose-950/40 dark:text-rose-100",
                          !selected && "bg-muted hover:bg-muted/70",
                        )}
                      >
                        {choice}
                      </button>
                    );
                  })}
                </div>

                {answer ? (
                  <div
                    className={cx(
                      "flex items-start gap-2 rounded-md px-3 py-2 text-sm",
                      answer.isCorrect
                        ? "bg-emerald-50 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100"
                        : "bg-rose-50 text-rose-950 dark:bg-rose-950/30 dark:text-rose-100",
                    )}
                  >
                    {answer.isCorrect ? (
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                    ) : (
                      <XCircle className="mt-0.5 size-4 shrink-0" />
                    )}
                    <p>{question.explanation}</p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={resetQuiz}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-muted px-3 text-sm font-medium transition hover:bg-muted/70"
          >
            <RotateCcw className="size-4" />
            Reset
          </button>

          <button
            type="button"
            onClick={requestNextLesson}
            disabled={!completed || isSending}
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ArrowRight className="size-4" />
            {isSending ? "Sending..." : "Next lesson"}
          </button>
        </footer>
      </section>
    </main>
  );
}
