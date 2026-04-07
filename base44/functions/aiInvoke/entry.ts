/**
 * AI INVOKE – Backend Function
 * Ruft OpenAI direkt auf. Kein Base44-LLM.
 * Einfach austauschbar gegen andere Provider.
 */

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.23';

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");
const OPENAI_MODEL = "gpt-4o-mini";

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { prompt, response_json_schema } = await req.json();

    if (!prompt) {
      return Response.json({ error: "prompt is required" }, { status: 400 });
    }

    if (!OPENAI_API_KEY) {
      // Fallback: leere Antwort → questGenerator nutzt Template-Fallback
      return Response.json({ result: null }, { status: 200 });
    }

    const messages = [
      {
        role: "system",
        content: "Du bist ein hilfreicher KI-Coach für die Melius Self-Improvement App. Antworte immer auf Deutsch.",
      },
      { role: "user", content: prompt },
    ];

    const body = {
      model: OPENAI_MODEL,
      messages,
      temperature: 0.7,
    };

    // Strukturierte JSON-Ausgabe falls Schema angegeben
    if (response_json_schema) {
      body.response_format = {
        type: "json_schema",
        json_schema: {
          name: "response",
          strict: true,
          schema: response_json_schema,
        },
      };
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[aiInvoke] OpenAI error:", err);
      return Response.json({ result: null }, { status: 200 }); // Fallback
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content || null;

    // Falls JSON erwartet → parsen
    let result = content;
    if (response_json_schema && content) {
      try {
        result = JSON.parse(content);
      } catch {
        result = null;
      }
    }

    return Response.json({ result });
  } catch (error) {
    console.error("[aiInvoke] Error:", error.message);
    return Response.json({ result: null }, { status: 200 }); // Graceful fallback
  }
});