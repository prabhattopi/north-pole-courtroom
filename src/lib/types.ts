export type ElfId = "practical" | "sentimental" | "chaotic";
export type SpeakerId = ElfId | "santa";
export type CourtroomVibe = "practical" | "balanced" | "chaotic";

export type StampType =
  | "OBJECTION!"
  | "HOLD IT!"
  | "BORING!"
  | "CHAOS!"
  | "OVERPRICED!"
  | "GENIUS!"
  | "ORDER!";

export interface GiftPitch {
  elfId: ElfId;
  elfName: string;
  title: string;
  giftName: string;
  estimatedPrice: number;
  pitchReason: string;
  chaosScore: number; // 0-100
  practicalityScore: number; // 0-100
}

export interface DebateTurn {
  id: string;
  speaker: SpeakerId;
  speakerName: string;
  stamp?: StampType;
  dialogue: string;
  targetElf?: ElfId;
  meterShift: number; // negative = practical, positive = chaotic
}

export interface SantaVerdict {
  winningGift: string;
  winningElf: ElfId;
  estimatedPrice: number;
  reason: string;
  runnerUpTwist: string;
  giftTagPoem: string;
  searchQuery: string;
}

export interface CourtroomTrialResponse {
  caseNumber: string;
  mode: "groq" | "gemini" | "workshop-sim";
  recipientName: string;
  budget: number;
  interests: string;
  interjectionUsed?: string;
  pitches: GiftPitch[];
  debate: DebateTurn[];
  verdict: SantaVerdict;
}

export interface SavedGiftEntry {
  id: string;
  savedAt: string;
  recipientName: string;
  budget: number;
  interests: string;
  verdict: SantaVerdict;
}

export type AIProviderChoice = "auto" | "groq" | "gemini";
