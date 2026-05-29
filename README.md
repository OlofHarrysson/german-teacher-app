# German Teacher App

A small Skybridge ChatGPT/MCP app for a dynamic German lesson loop:

1. Onboard the learner.
2. Render a generated textbook-style lesson.
3. Capture Easy/Medium/Hard lesson feedback.
4. Render an adjusted multiple-choice quiz.
5. Continue with another lesson and quiz.

## Prerequisites

- Node.js 24+

## Local Development

```bash
npm install
npm run dev
```

Skybridge starts:

- DevTools UI at `http://localhost:3000`
- MCP endpoint at `http://localhost:3000/mcp`

If port `3000` is busy, Skybridge or the local runner may assign another port. Use the URL printed by the dev server.

## Local Testing

Use the DevTools UI for fast tool/view checks:

1. Open the DevTools URL.
2. Run `start` to render onboarding.
3. Run `show_lesson` with JSON input to render a lesson.
4. Run `show_quiz` with JSON input to render a quiz.

The plain DevTools tool inspector is not a full LLM chat. The onboarding `Begin`, lesson feedback, and next-lesson buttons call `sendFollowUpMessage`; in DevTools you may only see the button status update. To test the actual teacher conversation, use Skybridge Playground or ChatGPT.

Example `show_lesson` JSON:

```json
{
  "learnerName": "Olof",
  "estimatedLevel": "A1",
  "lessonTitle": "German Greetings",
  "lessonSubtitle": "A quick textbook-style starter lesson.",
  "objective": "Understand when to use Guten Morgen, Guten Tag, and Guten Abend.",
  "sections": [
    {
      "heading": "The pattern",
      "body": "German greetings often change based on the time of day. Use Guten Morgen in the morning, Guten Tag during the day, and Guten Abend in the evening.",
      "examples": [
        {
          "german": "Guten Morgen!",
          "english": "Good morning."
        }
      ]
    },
    {
      "heading": "Polite default",
      "body": "If you are unsure, Guten Tag is a safe polite greeting during most of the day.",
      "examples": [
        {
          "german": "Guten Tag, ich heiße Olof.",
          "english": "Good day, my name is Olof."
        }
      ]
    }
  ],
  "recap": "Pick the greeting that matches the time of day."
}
```

Example `show_quiz` JSON:

```json
{
  "learnerName": "Olof",
  "estimatedLevel": "A1",
  "lessonTitle": "German Greetings",
  "lessonSummary": "Choose the right greeting for the situation.",
  "questions": [
    {
      "id": "q1",
      "prompt": "Which greeting means good morning?",
      "choices": ["Guten Morgen", "Guten Abend", "Danke"],
      "correctIndex": 0,
      "explanation": "Guten Morgen is used in the morning."
    },
    {
      "id": "q2",
      "prompt": "What does Danke mean?",
      "choices": ["Please", "Thanks", "Goodbye"],
      "correctIndex": 1,
      "explanation": "Danke means thanks."
    }
  ]
}
```

## Testing With ChatGPT

Expose the local server with a public tunnel:

```bash
npm run dev:tunnel
```

Then connect it in ChatGPT:

1. Open [Apps Settings](https://chatgpt.com/apps#settings/Connectors).
2. Enable Developer mode if needed.
3. Create a new app.
4. Use the MCP URL shown by Skybridge, ending in `/mcp`.
5. Choose `No Authentication`.
6. In a ChatGPT chat, type `@your-app-name` and start the German lesson.

For a quick prompt, use:

```text
Start a short German lesson for me. Use the German Teacher app.
```

## Useful Scripts

```bash
npm run dev        # local DevTools + MCP server
npm run dev:tunnel # local server with public tunnel
npm run build      # production build
npm run deploy     # deploy via Alpic
```
