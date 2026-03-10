import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import type { AIProvider } from "./types";

function getProvider(): AIProvider {
  const p = process.env.AI_PROVIDER as AIProvider | undefined;
  if (p === "anthropic" && process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return "openai";
}

export function getOpenAIClient(): OpenAI | null {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  return new OpenAI({
    apiKey: key,
    // I dati inviati non vengono usati per training (policy OpenAI per API)
    defaultHeaders: { "X-OpenAI-User-Agent": "controlling-bi" },
  });
}

export function getAnthropicClient(): Anthropic | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  return new Anthropic({ apiKey: key });
}

export async function suggestTransformation(
  userMessage: string,
  schemaSummary: string,
  sampleRows: string
): Promise<string> {
  const provider = getProvider();
  const systemPrompt = `Sei un assistente ETL. L'utente vuole trasformare dati tabellari. 
Schema colonne: ${schemaSummary}
Sample dati (prime righe): ${sampleRows}

Rispondi SOLO con un JSON valido nel formato:
{"type": "rename"|"filter"|"normalize_number"|"drop_empty_rows"|"map_values", "config": {...}, "description": "breve descrizione"}

Per "rename": config = { "from": "nome_vecchio", "to": "nome_nuovo" }
Per "filter": config = { "column": "nome", "operator": "eq"|"neq"|"gt"|"lt"|"contains"|"empty", "value": valore_opzionale }
Per "normalize_number": config = { "column": "nome", "from_locale": "it"|"en" } 
Per "drop_empty_rows": config = { "columns": ["col1","col2"] o [] per tutte }
Per "map_values": config = { "column": "nome", "mapping": {"vecchio":"nuovo"} }

Se non riesci a interpretare, rispondi: {"type":"unknown","config":{},"description":"Non ho capito"}`;

  if (provider === "anthropic") {
    const client = getAnthropicClient();
    if (!client) throw new Error("ANTHROPIC_API_KEY non configurata");
    const msg = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    });
    const text = msg.content.find((c) => c.type === "text");
    return text && "text" in text ? text.text : "{}";
  }

  const client = getOpenAIClient();
  if (!client) throw new Error("OPENAI_API_KEY non configurata");
  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
    response_format: { type: "json_object" },
  });
  const content = completion.choices[0]?.message?.content;
  return content ?? "{}";
}
