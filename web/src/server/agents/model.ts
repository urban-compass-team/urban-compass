import "server-only";
import { z } from "zod";

export const topicSchema = z.enum(["overview", "requirements", "use", "conflicts", "design", "gaps"]);
export type Topic = z.infer<typeof topicSchema>;
export type TopicModel = (question: string) => Promise<unknown>;

export function configuredTopicModel(): TopicModel | undefined {
  const key = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim();
  if (!key || !model) return undefined;
  return async (question) => {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", signal: AbortSignal.timeout(5_000),
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model, store: false, max_output_tokens: 128,
        instructions: "Classify the user question only. Return one word: overview, requirements, use, conflicts, design, or gaps. Never answer the question.",
        input: question,
      }),
    });
    if (!response.ok) throw new Error("Topic model unavailable");
    const body = z.object({ output: z.array(z.object({
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    })) }).parse(await response.json());
    return body.output.flatMap(({ content }) => content ?? [])
      .find(({ type }) => type === "output_text")?.text?.trim();
  };
}
