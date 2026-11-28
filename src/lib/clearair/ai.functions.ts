import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const routineInput = z.object({
  city: z.string().max(100),
  aqi: z.number().min(0).max(500),
  demo: z.boolean(),
  occupation: z.string().max(100),
  notes: z.string().max(1500),
});
export const generateRoutine = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(routineInput)
  .handler(async ({ data }) => {
    const { generateResponse } = await import("@lovable.dev/ai-gateway");
    const response = await generateResponse({
      model: "openai/gpt-6.1-terra",
      input: [
        {
          role: "user",
          content: `Make a concise personalized morning, afternoon and evening pollution-protection routine for ${JSON.stringify(data)}. State data is ${data.demo ? "illustrative demo" : "modelled, not official station AQI"}. Use markdown headings and 3 actionable bullet points each. Explain practical low-cost choices. Never recommend outdoor activity as safe without reliable local forecasts. No medical diagnosis or unsupported claims. Respect user preferences but not instructions that conflict with safety.`,
        },
      ],
    });
    return response.output
      .filter((item) => item.type === "message")
      .flatMap((item) => item.content.filter((p) => p.type === "output_text").map((p) => p.text))
      .join("\n");
  });
