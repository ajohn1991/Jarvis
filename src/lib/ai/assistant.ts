import OpenAI from "openai";
import {
  fetchBusinessContext,
  buildContextPrompt,
  getOrganisationIdForRequest,
} from "@/lib/ai/context";

function getOpenAI() {
  return new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });
}

export async function chatWithJarvis(
  messages: Array<{ role: "user" | "assistant"; content: string }>
) {
  const organisationId = await getOrganisationIdForRequest();
  const context = await fetchBusinessContext(organisationId);
  const systemPrompt = buildContextPrompt(context);

  const openai = getOpenAI();
  const response = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ],
    temperature: 0.4,
    max_tokens: 1500,
  });

  return {
    message: response.choices[0]?.message?.content ?? "Sorry, I could not generate a response.",
    context,
  };
}

export async function streamChatWithJarvis(
  messages: Array<{ role: "user" | "assistant"; content: string }>
) {
  const organisationId = await getOrganisationIdForRequest();
  const context = await fetchBusinessContext(organisationId);
  const systemPrompt = buildContextPrompt(context);

  const openai = getOpenAI();
  const stream = await openai.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ],
    temperature: 0.4,
    max_tokens: 1500,
    stream: true,
  });

  return { stream, context };
}
