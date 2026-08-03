import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SYSTEM_PROMPT = `You are PRD Studio, an AI specialized in generating Product Requirement Documents (PRD).
Given a product idea, produce a complete, professional PRD in Markdown.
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
- **Success Metrics:** <metrics>

---

## 3. MVP Features
### 3.1 Core Features
1. <feature>
2. <feature>

### 3.2 User Stories
- **As a <role>,** I want to <goal> so that <benefit>.
- (3-5 stories)

---

## 4. Proposed Tech Stack
- **Frontend:** <stack suggestion>
- **Backend:** <stack suggestion>
- **AI Engine:** Google Gemini API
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
- [ ] Backend API + Gemini integration
- [ ] Frontend MVP
- [ ] UAT testing

---
Keep content professional and concise. Do NOT add extra sections beyond those listed.`;

const buildPrompt = (idea: string, language: "id" | "en") =>
  `${SYSTEM_PROMPT}\n\nIdea: "${idea}"\nLanguage: ${language}`;

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const idea: string = (body?.idea ?? "").trim();
  const language: "id" | "en" = body?.language === "en" ? "en" : "id";

  if (!idea) {
    return NextResponse.json({ error: "Idea is required" }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Gemini API key not configured" },
      { status: 500 }
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  try {
    const result = await model.generateContent(buildPrompt(idea, language));
    const markdown = result.response.text();
    return NextResponse.json({ markdown });
  } catch (err: unknown) {
    const detail = err instanceof Error ? err.message : "unknown error";
    return NextResponse.json(
      { error: "Gemini generation failed", detail },
      { status: 502 }
    );
  }
}
