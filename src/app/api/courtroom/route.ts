import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import { z } from "zod";
import { generateWorkshopSimTrial } from "@/lib/fallback-trial";
import { CourtroomTrialResponse, ElfId } from "@/lib/types";

const RequestSchema = z.object({
  recipientName: z.string().min(1).max(80),
  interests: z.string().min(2).max(400),
  budget: z.coerce.number().min(5).max(5000),
  vibe: z.enum(["practical", "balanced", "chaotic"]).optional().default("balanced"),
  interjection: z.string().max(260).optional(),
  previousGifts: z.array(z.string()).optional(),
  providerChoice: z.enum(["auto", "groq", "gemini"]).optional().default("auto"),
  providerKey: z.string().max(200).optional(),
});

const StampEnum = z.enum([
  "OBJECTION!",
  "HOLD IT!",
  "BORING!",
  "CHAOS!",
  "OVERPRICED!",
  "GENIUS!",
  "ORDER!",
]);

const TrialOutputSchema = z.object({
  pitches: z
    .array(
      z.object({
        elfId: z.enum(["practical", "sentimental", "chaotic"]),
        giftName: z.string().min(2),
        estimatedPrice: z.coerce.number(),
        pitchReason: z.string().min(2),
        chaosScore: z.coerce.number().optional().default(50),
        practicalityScore: z.coerce.number().optional().default(50),
      })
    )
    .min(3),
  debate: z
    .array(
      z.object({
        speaker: z.enum(["practical", "sentimental", "chaotic", "santa"]),
        stamp: StampEnum.optional().nullable().catch(null),
        dialogue: z.string().min(2),
        targetElf: z
          .enum(["practical", "sentimental", "chaotic"])
          .optional()
          .nullable()
          .catch(null),
        meterShift: z.coerce.number().optional().default(0),
      })
    )
    .min(4)
    .max(10),
  verdict: z.object({
    winningGift: z.string().min(2),
    winningElf: z.enum(["practical", "sentimental", "chaotic"]),
    estimatedPrice: z.coerce.number(),
    reason: z.string().min(2),
    runnerUpTwist: z.string().min(2),
    giftTagPoem: z.string().min(4),
    searchQuery: z.string().min(2),
  }),
});

const ELF_META: Record<
  ElfId,
  { elfName: string; title: string; speakerName: string }
> = {
  practical: {
    elfName: "Barnaby",
    title: "Chief Practicality Counsel",
    speakerName: "Barnaby (Practical Elf)",
  },
  sentimental: {
    elfName: "Pip",
    title: "Advocate of Heart & Hearth",
    speakerName: "Pip (Sentimental Elf)",
  },
  chaotic: {
    elfName: "Jinx",
    title: "Defense Attorney of Pure Chaos",
    speakerName: "Jinx (Chaotic Elf)",
  },
};

function buildPrompt(input: z.infer<typeof RequestSchema>): string {
  const avoidNote =
    input.previousGifts && input.previousGifts.length > 0
      ? `IMPORTANT: You MUST invent 3 COMPLETELY NEW, DIFFERENT gift products. DO NOT repeat or reword any of these earlier gifts: ${input.previousGifts.join(", ")}.`
      : "";

  const interjectionNote = input.interjection
    ? `CRITICAL JUDGE INTERJECTION: "${input.interjection}". Every elf MUST explicitly respond to this command, roast/react to it in the debate, and adjust their gift ideas & prices accordingly!`
    : "";

  const vibeNote =
    input.vibe === "chaotic"
      ? "COURTROOM BIAS: The user requested HIGH CHAOS energy! Let Jinx shine and push wildly creative, funny (yet genuinely awesome) gift picks!"
      : input.vibe === "practical"
      ? "COURTROOM BIAS: The user requested PRACTICAL focus! Prioritize genuinely useful, everyday, high-value picks!"
      : "COURTROOM BIAS: Balanced debate — let all three elves make strong, distinct cases!";

  return `You are directing "North Pole Courtroom", a hilarious Ace Attorney-style live Christmas gift debate!

RECIPIENT PROFILE:
- Name: ${input.recipientName}
- Interests / Hobbies / Vibe: ${input.interests}
- Strict Maximum Budget: $${input.budget} USD
${vibeNote}
${interjectionNote}
${avoidNote}

THE 4 CHARACTERS:
1. "practical" (Barnaby): Sharp, spreadsheet-obsessed elf who recommends real-world, durable, genuinely useful products combining the recipient's interests while staying well under $${input.budget}.
2. "sentimental" (Pip): Warm, nostalgic elf who pitches meaningful, customized, memory-rich gifts tailored specifically to ${input.recipientName}.
3. "chaotic" (Jinx): Unhinged comedy-genius elf who pitches wild, memorable, surprisingly awesome gift bundles or novelty items under $${input.budget}—never generic placeholders!
4. "santa" (Judge Santa): Jolly, sharp presiding judge who bangs his candy-cane gavel ("ORDER!"), picks ONE winning gift, explains why it fits ${input.recipientName}'s exact interests & $${input.budget} budget, adds a clever compromise twist, and writes a fresh 4-line rhyming gift tag poem.

CRITICAL QUALITY RULES:
- NEVER use generic template phrases like "Everyday Starter Kit", "Mega-Gadget + Confetti Cannon", or "Custom Illustrated Keepsake & Story Book". Pitch REAL, SPECIFIC, creative products or gift bundles (for example: "Keychron Coiled Aviator Cable + Cold Brew Concentrate Kit" or "Spicy Korean Buldak Ramen Challenge Box + RGB Neon Ramen Sign").
- Weave together MULTIPLE interests from "${input.interests}" across the 3 pitches.
- Every "estimatedPrice" MUST be a realistic USD integer between 5 and ${input.budget}.
- The "debate" MUST have 6 punchy back-and-forth turns (max 25 words per turn so voice mode sounds crisp and snappy!), with elves directly roasting each other's specific named gifts. The 6th turn MUST be speaker: "santa", stamp: "ORDER!", meterShift: 0.
- Return ONLY valid JSON matching the schema below.

JSON SCHEMA:
{
  "pitches": [
    {
      "elfId": "practical",
      "giftName": "Specific real-world practical gift",
      "estimatedPrice": 28,
      "pitchReason": "Crisp 1-sentence pitch",
      "chaosScore": 15,
      "practicalityScore": 94
    },
    {
      "elfId": "sentimental",
      "giftName": "Specific heartfelt gift",
      "estimatedPrice": 32,
      "pitchReason": "Crisp 1-sentence pitch",
      "chaosScore": 25,
      "practicalityScore": 72
    },
    {
      "elfId": "chaotic",
      "giftName": "Specific hilarious yet genuinely cool gift",
      "estimatedPrice": 36,
      "pitchReason": "Crisp 1-sentence pitch",
      "chaosScore": 95,
      "practicalityScore": 28
    }
  ],
  "debate": [
    {
      "speaker": "practical",
      "stamp": "HOLD IT!",
      "dialogue": "Crisp punchy line referencing the exact gift...",
      "targetElf": "chaotic",
      "meterShift": -18
    },
    {
      "speaker": "chaotic",
      "stamp": "BORING!",
      "dialogue": "...",
      "targetElf": "practical",
      "meterShift": 28
    },
    {
      "speaker": "sentimental",
      "stamp": "OBJECTION!",
      "dialogue": "...",
      "targetElf": "chaotic",
      "meterShift": -12
    },
    {
      "speaker": "practical",
      "stamp": "OVERPRICED!",
      "dialogue": "...",
      "targetElf": "chaotic",
      "meterShift": -14
    },
    {
      "speaker": "chaotic",
      "stamp": "CHAOS!",
      "dialogue": "...",
      "targetElf": "sentimental",
      "meterShift": 24
    },
    {
      "speaker": "santa",
      "stamp": "ORDER!",
      "dialogue": "HO HO HOLD IT! Candy-cane gavel is coming down—here is my final verdict!",
      "targetElf": null,
      "meterShift": 0
    }
  ],
  "verdict": {
    "winningGift": "Exact name of the chosen gift",
    "winningElf": "practical" | "sentimental" | "chaotic",
    "estimatedPrice": 32,
    "reason": "2 crisp sentences explaining why this wins for the recipient and budget.",
    "runnerUpTwist": "1 fun wrapping or bonus combo idea inspired by another elf.",
    "giftTagPoem": "Line 1\\nLine 2\\nLine 3\\nLine 4",
    "searchQuery": "clean shopping search query"
  }
}`;
}

function hydrateResponse(
  raw: z.infer<typeof TrialOutputSchema>,
  input: z.infer<typeof RequestSchema>,
  mode: "groq" | "gemini"
): CourtroomTrialResponse {
  // Ensure exactly one pitch per elfId in order
  const order: ElfId[] = ["practical", "sentimental", "chaotic"];
  const safePitches = order.map((elfId) => {
    const found = raw.pitches.find((p) => p.elfId === elfId) ?? raw.pitches[0];
    return {
      elfId,
      elfName: ELF_META[elfId].elfName,
      title: ELF_META[elfId].title,
      giftName: found.giftName,
      estimatedPrice: Math.max(
        5,
        Math.min(input.budget, Math.round(found.estimatedPrice))
      ),
      pitchReason: found.pitchReason,
      chaosScore: Math.max(0, Math.min(100, Math.round(found.chaosScore))),
      practicalityScore: Math.max(
        0,
        Math.min(100, Math.round(found.practicalityScore))
      ),
    };
  });

  const safeDebate = raw.debate.map((d, idx) => ({
    id: `turn-${idx + 1}`,
    speaker: d.speaker,
    speakerName:
      d.speaker === "santa" ? "Judge Santa" : ELF_META[d.speaker].speakerName,
    stamp: d.stamp ?? undefined,
    dialogue: d.dialogue,
    targetElf: d.targetElf ?? undefined,
    meterShift: Math.max(-35, Math.min(35, Math.round(d.meterShift))),
  }));

  return {
    caseNumber: `NP-${Math.floor(1000 + Math.random() * 9000)}`,
    mode,
    recipientName: input.recipientName.trim(),
    budget: input.budget,
    interests: input.interests.trim(),
    interjectionUsed: input.interjection,
    pitches: safePitches,
    debate: safeDebate,
    verdict: {
      ...raw.verdict,
      estimatedPrice: Math.max(
        5,
        Math.min(input.budget, Math.round(raw.verdict.estimatedPrice))
      ),
    },
  };
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

async function runGroq(apiKey: string, prompt: string) {
  const groq = new Groq({ apiKey });
  const modelsToTry = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
  let lastError: unknown;

  for (const model of modelsToTry) {
    try {
      const completion = await groq.chat.completions.create({
        model,
        reasoning_effort: "low",
        messages: [
          {
            role: "system",
            content:
              "You output strictly valid JSON for a Christmas courtroom gift-finder web app. Never wrap JSON in markdown.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.9,
        max_tokens: 4096,
        response_format: { type: "json_object" },
      });

      const text = completion.choices[0]?.message?.content;
      if (!text) throw new Error(`Empty Groq response (${model})`);
      return TrialOutputSchema.parse(JSON.parse(stripJsonFences(text)));
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

async function runGemini(apiKey: string, prompt: string) {
  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.9,
    },
  });

  const text = response.text;
  if (!text) throw new Error("Empty Gemini response");
  return TrialOutputSchema.parse(JSON.parse(stripJsonFences(text)));
}

export async function GET() {
  return NextResponse.json({
    groqConfigured: Boolean(process.env.GROQ_API_KEY?.trim()),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
}

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Please provide a recipient name, interests, and valid budget ($5-$5000).",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const prompt = buildPrompt(input);

  const clientKey = input.providerKey?.trim();
  const groqKey =
    (input.providerChoice === "groq" && clientKey) ||
    (clientKey?.startsWith("gsk_") ? clientKey : undefined) ||
    process.env.GROQ_API_KEY?.trim();
  const geminiKey =
    (input.providerChoice === "gemini" && clientKey) ||
    (clientKey?.startsWith("AIza") || clientKey?.startsWith("AQ.")
      ? clientKey
      : undefined) ||
    process.env.GEMINI_API_KEY?.trim();

  const tryOrder: Array<"groq" | "gemini"> =
    input.providerChoice === "gemini" ||
    (input.providerChoice === "auto" &&
      (clientKey?.startsWith("AIza") || clientKey?.startsWith("AQ.")))
      ? ["gemini", "groq"]
      : ["groq", "gemini"];

  for (const provider of tryOrder) {
    try {
      if (provider === "groq" && groqKey) {
        const result = await runGroq(groqKey, prompt);
        return NextResponse.json(hydrateResponse(result, input, "groq"));
      }
      if (provider === "gemini" && geminiKey) {
        const result = await runGemini(geminiKey, prompt);
        return NextResponse.json(hydrateResponse(result, input, "gemini"));
      }
    } catch (err) {
      console.warn(`[NorthPoleCourtroom] ${provider} unavailable:`, err);
    }
  }

  const sim = generateWorkshopSimTrial({
    recipientName: input.recipientName,
    interests: input.interests,
    budget: input.budget,
    interjection: input.interjection,
  });

  return NextResponse.json(sim);
}
