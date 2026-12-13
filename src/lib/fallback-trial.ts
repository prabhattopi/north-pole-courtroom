import { CourtroomTrialResponse } from "./types";

function clampPrice(target: number, budget: number) {
  const safe = Math.max(5, Math.min(budget, Math.round(target)));
  return safe;
}

export function generateWorkshopSimTrial(params: {
  recipientName: string;
  interests: string;
  budget: number;
  interjection?: string;
}): CourtroomTrialResponse {
  const { recipientName, interests, budget, interjection } = params;
  const cleanName = recipientName.trim() || "Your Friend";
  const cleanInterests = interests.trim() || "cozy winter nights and fun gadgets";
  const primaryInterest =
    cleanInterests.split(",")[0]?.trim() || cleanInterests;

  const lowerInt = (interjection || "").toLowerCase();
  const wantsCheaper =
    lowerInt.includes("cheap") ||
    lowerInt.includes("expensive") ||
    lowerInt.includes("save") ||
    lowerInt.includes("budget");
  const wantsMoreChaos =
    lowerInt.includes("chaos") ||
    lowerInt.includes("funny") ||
    lowerInt.includes("wild") ||
    lowerInt.includes("weird");
  const wantsChill =
    lowerInt.includes("chill") ||
    lowerInt.includes("calm") ||
    lowerInt.includes("heart") ||
    lowerInt.includes("sweet");
  const isReroll =
    lowerInt.includes("again") || lowerInt.includes("different");

  const practicalPrice = clampPrice(
    wantsCheaper ? budget * 0.55 : budget * 0.78,
    budget
  );
  const sentimentalPrice = clampPrice(
    wantsCheaper ? budget * 0.5 : budget * 0.72,
    budget
  );
  const chaoticPrice = clampPrice(
    wantsCheaper ? budget * 0.65 : budget * 0.94,
    budget
  );

  const practicalGift = isReroll
    ? `Pro-Grade ${primaryInterest} Organizer & Travel Kit`
    : `Precision ${primaryInterest} Everyday Starter Kit`;
  const sentimentalGift = isReroll
    ? `Hand-Engraved "${cleanName}'s ${primaryInterest}" Memory Box`
    : `Custom Illustrated ${primaryInterest} Keepsake & Story Book`;
  const chaoticGift = isReroll
    ? `Giant Mystery ${primaryInterest} Surprise Crate + Disco Ornament`
    : `Over-the-Top ${primaryInterest} Mega-Gadget + Confetti Cannon`;

  const winningElf = wantsMoreChaos
    ? "chaotic"
    : wantsChill
    ? "sentimental"
    : budget >= 35
    ? "sentimental"
    : "practical";

  const winningGift =
    winningElf === "chaotic"
      ? chaoticGift
      : winningElf === "sentimental"
      ? sentimentalGift
      : practicalGift;

  const winningPrice =
    winningElf === "chaotic"
      ? chaoticPrice
      : winningElf === "sentimental"
      ? sentimentalPrice
      : practicalPrice;

  return {
    caseNumber: `NP-${Math.floor(1000 + Math.random() * 9000)}`,
    mode: "workshop-sim",
    recipientName: cleanName,
    budget,
    interests: cleanInterests,
    interjectionUsed: interjection,
    pitches: [
      {
        elfId: "practical",
        elfName: "Barnaby",
        title: "Chief Practicality Counsel",
        giftName: practicalGift,
        estimatedPrice: practicalPrice,
        pitchReason: `Built to last, zero clutter, and leaves $${Math.max(0, budget - practicalPrice)} in spare cocoa change for ${cleanName}.`,
        chaosScore: 12,
        practicalityScore: 95,
      },
      {
        elfId: "sentimental",
        elfName: "Pip",
        title: "Advocate of Heart & Hearth",
        giftName: sentimentalGift,
        estimatedPrice: sentimentalPrice,
        pitchReason: `Celebrates ${cleanName}'s genuine love for ${primaryInterest} with a keepsake they will remember years from now.`,
        chaosScore: 28,
        practicalityScore: 70,
      },
      {
        elfId: "chaotic",
        elfName: "Jinx",
        title: "Defense Attorney of Pure Chaos",
        giftName: chaoticGift,
        estimatedPrice: chaoticPrice,
        pitchReason: `Nobody ever screamed with joy unwrapping socks! This turns ${primaryInterest} into an unforgettable holiday spectacle.`,
        chaosScore: 98,
        practicalityScore: 22,
      },
    ],
    debate: [
      {
        id: "turn-1",
        speaker: "practical",
        speakerName: "Barnaby (Practical Elf)",
        stamp: "HOLD IT!",
        targetElf: "chaotic",
        meterShift: -20,
        dialogue: `Let the North Pole record show: ${cleanName} loves ${cleanInterests}. My "${practicalGift}" at $${practicalPrice} actually gets used every single week!`,
      },
      {
        id: "turn-2",
        speaker: "chaotic",
        speakerName: "Jinx (Chaotic Elf)",
        stamp: "BORING!",
        targetElf: "practical",
        meterShift: 32,
        dialogue: `OBJECTION, Your Beardness! Barnaby wants ${cleanName} to open a spreadsheet on Christmas morning! Give them "${chaoticGift}" ($${chaoticPrice}) and watch the room explode!`,
      },
      {
        id: "turn-3",
        speaker: "sentimental",
        speakerName: "Pip (Sentimental Elf)",
        stamp: "OBJECTION!",
        targetElf: "chaotic",
        meterShift: -12,
        dialogue: `Jinx, last time you brought a confetti cannon into Workshop B, three reindeer ended up on the roof! ${cleanName} deserves heart — "${sentimentalGift}" ($${sentimentalPrice}) honors their love for ${primaryInterest}.`,
      },
      {
        id: "turn-4",
        speaker: "practical",
        speakerName: "Barnaby (Practical Elf)",
        stamp: "OVERPRICED!",
        targetElf: "chaotic",
        meterShift: -14,
        dialogue: `Wait—Jinx is burning $${chaoticPrice} out of a $${budget} cap with zero warranty! Pip's keepsake is sweet, sure, if ${cleanName} has shelf space, though mine adds real daily utility.`,
      },
      {
        id: "turn-5",
        speaker: "chaotic",
        speakerName: "Jinx (Chaotic Elf)",
        stamp: "CHAOS!",
        targetElf: "sentimental",
        meterShift: 26,
        dialogue: interjection
          ? `Fine, the Judge chimed in with "${interjection}"! Look, I'll wrap the ${primaryInterest} surprise in glow-in-the-dark tape so even Barnaby smiles!`
          : `Wait, combine Pip's personal note with my surprise energy! Why choose sensible boredom when December only happens once a year?!`,
      },
      {
        id: "turn-6",
        speaker: "santa",
        speakerName: "Judge Santa",
        stamp: "ORDER!",
        meterShift: 0,
        dialogue: `HO HO HOLD IT right there, all three of you! Candy-cane gavel is coming down. I've reviewed the $${budget} ledger and ${cleanName}'s Nice List file—here is my final verdict!`,
      },
    ],
    verdict: {
      winningGift,
      winningElf,
      estimatedPrice: winningPrice,
      reason: `For ${cleanName} (into ${cleanInterests}) on a $${budget} budget, "${winningGift}" hits the sweet spot—personal enough to spark genuine holiday joy without wrecking the workshop ledger.`,
      runnerUpTwist: `Steal Jinx's playful spirit by hiding a funny riddle or mini ${primaryInterest} sticker inside Barnaby's practical wrapping!`,
      giftTagPoem: `For ${cleanName}, who loves ${primaryInterest} bright,\nMay this North Pole pick bring pure delight!\nThe elves debated till sleigh-bells rang,\nWith Santa's stamp and a festive bang!`,
      searchQuery: `${winningGift} gift`,
    },
  };
}
