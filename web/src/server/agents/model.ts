import "server-only";
import { z } from "zod";

export const topicSchema = z.enum(["overview", "requirements", "use", "conflicts", "design", "gaps"]);
export type Topic = z.infer<typeof topicSchema>;
export type TopicModel = (question: string, signal: AbortSignal) => Promise<unknown>;

export async function routeTopic(model: TopicModel, question: string): Promise<Topic | undefined> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const deadline = new Promise<undefined>((resolve) => {
      timer = setTimeout(() => {
        resolve(undefined);
        controller.abort();
      }, 5_000);
    });
    const result = topicSchema.safeParse(await Promise.race([deadline, model(question, controller.signal)]));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}

export function configuredTopicModel(): TopicModel | undefined {
  const key = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim();
  if (!key || !model) return undefined;
  return async (question, signal) => {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", signal, redirect: "error",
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
