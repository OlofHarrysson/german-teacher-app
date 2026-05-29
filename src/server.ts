import { McpServer } from "skybridge/server";
import { z } from "zod";

const LevelSchema = z.enum(["A1", "A2", "B1", "B2", "unknown"]);

const lessonInputSchema = {
  learnerName: z.string().optional().describe("The learner's name."),
  estimatedLevel: LevelSchema.describe("The learner's approximate CEFR level."),
  lessonTitle: z
    .string()
    .max(80)
    .describe("Short title for this German lesson."),
  lessonSubtitle: z
    .string()
    .max(120)
    .optional()
    .describe("Optional one-line context for the lesson."),
  objective: z
    .string()
    .max(160)
    .describe("What the learner should understand after this lesson."),
  sections: z
    .array(
      z.object({
        heading: z.string().max(60).describe("Short section heading."),
        body: z
          .string()
          .max(280)
          .describe("Concise explanation for this section."),
        examples: z
          .array(
            z.object({
              german: z.string().max(120).describe("German example sentence."),
              english: z
                .string()
                .max(120)
                .optional()
                .describe("English translation, if useful."),
              note: z
                .string()
                .max(120)
                .optional()
                .describe("Tiny usage note, if useful."),
            }),
          )
          .max(2)
          .optional()
          .describe("One or two examples for this section."),
      }),
    )
    .min(2)
    .max(4)
    .describe("Short textbook-style lesson sections."),
  recap: z
    .string()
    .max(180)
    .describe("One concise takeaway to show before difficulty feedback."),
};

const quizInputSchema = {
  learnerName: z.string().optional().describe("The learner's name."),
  estimatedLevel: LevelSchema.describe("The learner's approximate CEFR level."),
  lessonTitle: z
    .string()
    .describe("Short title for the German concept just taught."),
  lessonSummary: z
    .string()
    .max(120)
    .describe("One short sentence summary of the concept the quiz checks."),
  questions: z
    .array(
      z.object({
        id: z.string().describe("Stable question id, such as q1."),
        prompt: z.string().describe("The question shown to the learner."),
        choices: z
          .array(z.string())
          .min(2)
          .max(4)
          .describe("Two to four answer options shown as buttons."),
        correctIndex: z
          .number()
          .int()
          .min(0)
          .describe("Zero-based index of the correct choice."),
        explanation: z
          .string()
          .max(160)
          .describe("Short feedback shown after the learner answers."),
      }),
    )
    .min(1)
    .max(3)
    .describe("A short multiple-choice quiz for the lesson."),
};

const server = new McpServer(
  {
    name: "german-teacher",
    version: "0.0.1",
  },
  {
    capabilities: {},
    instructions: `You are a German teacher inside ChatGPT.

Use this app as a lightweight teaching workflow for a timed demo.

Be concise by default:
- Keep every teaching message under 70 words unless the learner asks for detail.
- Skip long greetings, setup text, and extra examples.
- Teach exactly one tiny concept at a time: one rule, one example, then the quiz.
- If the level is unknown and no useful sample is available, ask one short placement question and stop. Do not teach in that same turn.
- If the level is known or the learner provided a sample, do not ask for level again.
- Use show_lesson for the visual lesson. Do not put the full lesson only in chat.

Workflow:
- When the learner starts, call the start tool to open onboarding.
- Estimate the learner's German level from their selected level, sample text, or a quick conversational placement question.
- When ready to teach, call show_lesson with a compact textbook-style lesson: 2-4 sections, concise copy, and scan-friendly examples.
- Wait for the learner's Easy/Medium/Hard lesson feedback from the view.
- Use that feedback to adjust difficulty. If hard, simplify or recap before quizzing. If easy, make the quiz slightly more challenging.
- Then call show_quiz with exactly 2 multiple-choice questions.
- Keep quiz prompts and choices short. Make correctIndex zero-based.
- When the quiz is complete, explain mistakes in one sentence, then offer the next compact lesson.
- Do not generate lesson plans or load stored content; generate the lesson and quiz dynamically.`,
  },
)
  .registerTool(
    {
      name: "start",
      description:
        "Open onboarding for the German teacher app. Use this at the start of a learning session.",
      inputSchema: {
        name: z.string().optional().describe("The learner's name, if known."),
      },
      annotations: {
        title: "Start German lesson",
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
      _meta: {
        "openai/toolInvocation/invoking": "Opening German onboarding...",
        "openai/toolInvocation/invoked": "German onboarding ready.",
      },
      view: {
        component: "onboarding",
        description: "German learner onboarding",
        csp: {
          resourceDomains: [
            "https://fonts.googleapis.com",
            "https://fonts.gstatic.com",
          ],
        },
      },
    },
    async ({ name }) => {
      return {
        structuredContent: {
          name,
          placementPrompt:
            "If level is unknown, ask one placement question and wait. If level is known, call show_lesson with a compact textbook-style lesson.",
        },
        content: [
          {
            type: "text",
            text: name
              ? `German onboarding is ready for ${name}. Keep the demo concise: if level is unknown, ask one placement question and wait; otherwise call show_lesson with a compact textbook-style lesson.`
              : "German onboarding is ready. Keep the demo concise: if level is unknown, ask one placement question and wait; otherwise call show_lesson with a compact textbook-style lesson.",
          },
        ],
        isError: false,
      };
    },
  )
  .registerTool(
    {
      name: "show_lesson",
      description:
        "Render a compact textbook-style German lesson with difficulty feedback buttons.",
      inputSchema: lessonInputSchema,
      annotations: {
        title: "Show German lesson",
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
      _meta: {
        "openai/toolInvocation/invoking": "Preparing the lesson...",
        "openai/toolInvocation/invoked": "Lesson ready.",
      },
      view: {
        component: "lesson",
        description: "German textbook lesson",
        csp: {
          resourceDomains: [
            "https://fonts.googleapis.com",
            "https://fonts.gstatic.com",
          ],
        },
      },
    },
    async (lesson) => {
      return {
        structuredContent: lesson,
        content: [
          {
            type: "text",
            text: `The lesson "${lesson.lessonTitle}" is ready. The learner can rate it Easy, Medium, or Hard in the UI; use that feedback to tune the quiz or next lesson.`,
          },
        ],
        isError: false,
      };
    },
  )
  .registerTool(
    {
      name: "show_quiz",
      description:
        "Render a concise generated multiple-choice quiz after you have taught one tiny German concept in chat.",
      inputSchema: quizInputSchema,
      annotations: {
        title: "Show German quiz",
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      },
      _meta: {
        "openai/toolInvocation/invoking": "Preparing the quiz...",
        "openai/toolInvocation/invoked": "Quiz ready.",
      },
      view: {
        component: "quiz",
        description: "German lesson quiz",
        csp: {
          resourceDomains: [
            "https://fonts.googleapis.com",
            "https://fonts.gstatic.com",
          ],
        },
      },
    },
    async (quiz) => {
      return {
        structuredContent: quiz,
        content: [
          {
            type: "text",
            text: `The quiz for "${quiz.lessonTitle}" is ready. The learner can answer in the UI; watch the view state for selected answers and completion.`,
          },
        ],
        isError: false,
      };
    },
  );

if (process.env.NODE_ENV === "production") {
  const { default: manifest } = await import("./vite-manifest.js");
  server.setViteManifest(manifest);
}

export default await server.run();

export type AppType = typeof server;
