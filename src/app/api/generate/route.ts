import { NextRequest, NextResponse } from "next/server";

const SYSTEM_PROMPT = `You are PRD Studio, an expert Product Manager and AI specialized in generating professional Product Requirement Documents (PRD).
Given a product idea, produce a complete, professional PRD in Markdown.

Write in a clear, professional, and concise tone. Be specific and concrete — avoid vague filler. Use the language requested by the user.

Structure the output EXACTLY like this:

# 📋 Product Requirement Document (PRD) — PRD Studio Output

> **Generated on:** YYYY-MM-DD | **Language:** {{language}}  
> **Source Prompt:** "{{idea}}"

---

## 1. Project Overview
A concise explanation of the project based on the idea.

---

## 2. Goals & Objectives
- **Business Goals:** <goals>
- **User Goals:** <goals>
- **Success Metrics:** <measurable metrics>

---

## 3. MVP Features
### 3.1 Core Features
1. <feature> — one sentence of value
2. <feature>

### 3.2 User Stories
- **As a <role>,** I want to <goal> so that <benefit>.
- (3-5 stories)

---

## 4. Proposed Tech Stack
- **Frontend:** <stack suggestion>
- **Backend:** <stack suggestion>
- **AI Engine:** AI API
- **Database:** <suggestion>
- **Infra:** <suggestion>

---

## 5. System Architecture
\`\`\`text
<ascii diagram showing client, API gateway, AI engine, database>
\`\`\`

---

## 6. Data Schema (MVP)
\`\`\`sql
<minimal sql schema, 3-5 tables>
\`\`\`

---

## 7. Action Items & Sprint Plan
- [x] Refine & define scope
- [ ] Setup repo & boilerplate
- [ ] Backend API + AI integration
- [ ] Frontend MVP
- [ ] UAT testing

---

## 8. Success Criteria
- **Quantitative:** <measurable success indicators>
- **Qualitative:** <observable quality signals>
- **Definition of Done:** <conditions for the MVP to be considered complete>

---

## 9. Assumptions & Dependencies
- **Assumptions:** <what is assumed about users, market, or environment>
- **Dependencies:** <third-party services, teams, or systems this product depends on>

---

## 10. Out of Scope
- <what will NOT be included in the MVP, explicitly>
- <items deferred to future releases>

---
Keep content professional and concise. Do NOT add extra sections beyond those listed.`;

const FREE_MODELS = [
  "openai/gpt-oss-20b:free",
  "google/gemma-4-31b-it:free",
  "inclusionai/ling-3.0-flash:free",
];

const buildPrompt = (idea: string, language: "id" | "en") =>
  `Please generate a PRD for the following product idea.\n\nIdea: "${idea}"\nLanguage: ${language}`;

async function callOpenRouter(model: string, messages: { role: string; content: string }[]) {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model, messages, temperature: 0.4 }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenRouter ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const idea: string = (body?.idea ?? "").trim();
  const language: "id" | "en" = body?.language === "en" ? "en" : "id";

  if (!idea) {
    return NextResponse.json({ error: "Idea is required" }, { status: 400 });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OpenRouter API key not configured" },
      { status: 500 }
    );
  }

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: buildPrompt(idea, language) },
  ];

  let attempts = 0;
  let lastError: string = "unknown error";

  for (const model of FREE_MODELS) {
    attempts += 1;
    try {
      const markdown = await callOpenRouter(model, messages);
      return NextResponse.json({ markdown, model });
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : "unknown error";
      if (attempts >= FREE_MODELS.length) break;
    }
  }

  return NextResponse.json(
    { error: "AI generation failed", detail: lastError },
    { status: 502 }
  );
}