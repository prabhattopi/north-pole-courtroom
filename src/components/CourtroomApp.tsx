"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  ExternalLink,
  FastForward,
  Flame,
  Gavel,
  Gift,
  Heart,
  HelpCircle,
  KeyRound,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Scale,
  Send,
  ShieldCheck,
  SkipForward,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from "lucide-react";
import { CharacterPortrait } from "./CharacterPortraits";
import { SnowfallCanvas } from "./SnowfallCanvas";
import {
  playGavelSound,
  playSpeakerBlip,
  playStampSound,
  playTone,
  playVerdictFanfare,
  speakLine,
  stopSpeech,
} from "@/lib/sound";
import {
  AIProviderChoice,
  CourtroomTrialResponse,
  CourtroomVibe,
  ElfId,
  SavedGiftEntry,
  StampType,
} from "@/lib/types";

const DEMO_PRESETS = [
  {
    label: "Tech Bestie ($45)",
    recipientName: "Alex",
    budget: 45,
    interests: "mechanical keyboards, iced coffee, retro pixel gaming",
  },
  {
    label: "Cozy Grandma ($60)",
    recipientName: "Grandma Maya",
    budget: 60,
    interests: "gardening, mystery novels, herbal tea",
  },
  {
    label: "Chaos Brother ($25)",
    recipientName: "Rohan",
    budget: 25,
    interests: "anime, spicy snacks, RGB desk setup",
  },
];

const STAMP_COLORS: Record<StampType, string> = {
  "OBJECTION!": "border-red-400 bg-red-600 text-white shadow-red-600/50",
  "HOLD IT!": "border-sky-300 bg-sky-600 text-white shadow-sky-500/50",
  "BORING!": "border-amber-300 bg-amber-500 text-slate-950 shadow-amber-500/50",
  "CHAOS!": "border-fuchsia-300 bg-fuchsia-600 text-white shadow-fuchsia-600/50",
  "OVERPRICED!": "border-rose-300 bg-rose-700 text-white shadow-rose-700/50",
  "GENIUS!": "border-emerald-300 bg-emerald-600 text-white shadow-emerald-600/50",
  "ORDER!": "border-yellow-200 bg-amber-400 text-slate-950 shadow-amber-400/60",
};

const ELF_THEME: Record<
  ElfId,
  { border: string; bg: string; badge: string; label: string }
> = {
  practical: {
    border: "border-emerald-400/50",
    bg: "from-emerald-950/80 to-slate-900/90",
    badge: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30",
    label: "Practical Elf",
  },
  sentimental: {
    border: "border-amber-400/50",
    bg: "from-amber-950/75 to-slate-900/90",
    badge: "bg-amber-500/20 text-amber-300 border-amber-400/30",
    label: "Sentimental Elf",
  },
  chaotic: {
    border: "border-fuchsia-400/50",
    bg: "from-fuchsia-950/80 to-slate-900/90",
    badge: "bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/30",
    label: "Chaotic Elf",
  },
};

const NICE_LIST_KEY = "north_pole_nice_list_v1";
const AI_KEY_STORAGE = "north_pole_ai_key_v1";

export function CourtroomApp() {
  // Form inputs
  const [recipientName, setRecipientName] = useState("Alex");
  const [budget, setBudget] = useState(45);
  const [interests, setInterests] = useState(
    "mechanical keyboards, iced coffee, retro pixel gaming"
  );
  const [vibe, setVibe] = useState<CourtroomVibe>("balanced");
  const [customInterjection, setCustomInterjection] = useState("");

  // Audio & playback settings
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [autoPlay, setAutoPlay] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Modals & server status
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [providerChoice, setProviderChoice] = useState<AIProviderChoice>("auto");
  const [providerKey, setProviderKey] = useState("");
  const [envStatus, setEnvStatus] = useState<{
    groqConfigured: boolean;
    geminiConfigured: boolean;
  }>({ groqConfigured: false, geminiConfigured: false });

  // Trial state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trial, setTrial] = useState<CourtroomTrialResponse | null>(null);
  const [currentTurnIdx, setCurrentTurnIdx] = useState(-1);
  const [verdictRevealed, setVerdictRevealed] = useState(false);

  // Saved Nice List
  const [savedList, setSavedList] = useState<SavedGiftEntry[]>([]);
  const [showVault, setShowVault] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const verdictTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoPlayRef = useRef(autoPlay);
  const voiceEnabledRef = useRef(voiceEnabled);
  const sfxEnabledRef = useRef(sfxEnabled);
  const verdictRevealedRef = useRef(verdictRevealed);

  useEffect(() => {
    autoPlayRef.current = autoPlay;
  }, [autoPlay]);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
  }, [voiceEnabled]);

  useEffect(() => {
    sfxEnabledRef.current = sfxEnabled;
  }, [sfxEnabled]);

  // Hydrate localStorage and check server AI status after mount
  useEffect(() => {
    const hydrateId = setTimeout(() => {
      try {
        const rawList = localStorage.getItem(NICE_LIST_KEY);
        if (rawList) setSavedList(JSON.parse(rawList));
        const rawKey = localStorage.getItem(AI_KEY_STORAGE);
        if (rawKey) {
          const parsed = JSON.parse(rawKey);
          if (parsed.providerKey) setProviderKey(parsed.providerKey);
          if (parsed.providerChoice) setProviderChoice(parsed.providerChoice);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);

    fetch("/api/courtroom")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.groqConfigured === "boolean") {
          setEnvStatus(data);
        }
      })
      .catch(() => {});

    return () => {
      clearTimeout(hydrateId);
      stopSpeech();
    };
  }, []);

  const persistNiceList = useCallback((next: SavedGiftEntry[]) => {
    setSavedList(next);
    try {
      localStorage.setItem(NICE_LIST_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const saveKeySettings = (choice: AIProviderChoice, key: string) => {
    setProviderChoice(choice);
    setProviderKey(key);
    try {
      localStorage.setItem(
        AI_KEY_STORAGE,
        JSON.stringify({ providerChoice: choice, providerKey: key })
      );
    } catch {
      // ignore
    }
    setShowKeyModal(false);
  };

  const activeTurn = useMemo(() => {
    if (!trial || currentTurnIdx < 0) return null;
    return trial.debate[currentTurnIdx] ?? null;
  }, [trial, currentTurnIdx]);

  const chaosMeter = useMemo(() => {
    const base = vibe === "chaotic" ? 65 : vibe === "practical" ? 35 : 50;
    if (!trial || currentTurnIdx < 0) return base;
    let meter = base;
    for (let i = 0; i <= currentTurnIdx; i++) {
      meter += trial.debate[i]?.meterShift ?? 0;
    }
    return Math.max(5, Math.min(95, meter));
  }, [trial, currentTurnIdx, vibe]);

  const fireVerdictCelebration = useCallback(
    (targetTrial?: CourtroomTrialResponse | null) => {
      if (verdictRevealedRef.current) return;
      verdictRevealedRef.current = true;
      setVerdictRevealed(true);

      if (sfxEnabledRef.current) {
        playGavelSound();
        setTimeout(() => playVerdictFanfare(), 250);
      }
      try {
        confetti({
          particleCount: 90,
          spread: 75,
          origin: { y: 0.62 },
          colors: ["#ef4444", "#22c55e", "#facc15", "#ffffff"],
        });
      } catch {
        // ignore
      }

      if (voiceEnabledRef.current && targetTrial) {
        if (verdictTimerRef.current) clearTimeout(verdictTimerRef.current);
        verdictTimerRef.current = setTimeout(() => {
          speakLine(
            `And the winner is ${targetTrial.verdict.winningGift}! ${targetTrial.verdict.reason}`,
            "santa",
            true,
            () => setIsSpeaking(false),
            () => setIsSpeaking(true)
          );
        }, 700);
      }
    },
    []
  );

  // Run audio, TTS, and turn progression ONLY when trial or currentTurnIdx changes
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);

    if (!trial || currentTurnIdx < 0 || verdictRevealedRef.current) {
      return;
    }

    const turn = trial.debate[currentTurnIdx];
    if (!turn) return;

    const isLastTurn = currentTurnIdx >= trial.debate.length - 1;

    if (sfxEnabledRef.current) {
      if (turn.stamp) playStampSound(turn.stamp);
      else playSpeakerBlip(turn.speaker);
    }

    if (voiceEnabledRef.current) {
      speakLine(
        turn.dialogue,
        turn.speaker,
        true,
        () => {
          setIsSpeaking(false);
          if (isLastTurn) {
            if (autoPlayRef.current && !verdictRevealedRef.current) {
              timerRef.current = setTimeout(() => {
                fireVerdictCelebration(trial);
              }, 450);
            }
          } else if (autoPlayRef.current) {
            timerRef.current = setTimeout(() => {
              setCurrentTurnIdx((prev) => prev + 1);
            }, 550);
          }
        },
        () => setIsSpeaking(true)
      );
    } else {
      stopSpeech();
      if (isLastTurn) {
        if (autoPlayRef.current && !verdictRevealedRef.current) {
          timerRef.current = setTimeout(() => {
            fireVerdictCelebration(trial);
          }, 1800);
        }
      } else if (autoPlayRef.current) {
        timerRef.current = setTimeout(() => {
          setCurrentTurnIdx((prev) => prev + 1);
        }, 3500);
      }
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [trial, currentTurnIdx, fireVerdictCelebration]);

  const startTrial = async (interjection?: string) => {
    if (!recipientName.trim() || !interests.trim()) {
      setErrorMsg("Enter a recipient name and at least one interest!");
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    stopSpeech();
    setIsSpeaking(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (verdictTimerRef.current) clearTimeout(verdictTimerRef.current);
    if (sfxEnabled) playTone(523.25, 0.1, "triangle", 0.06);

    const previousGifts = trial
      ? trial.pitches.map((p) => p.giftName)
      : undefined;

    try {
      const res = await fetch("/api/courtroom", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName: recipientName.trim(),
          interests: interests.trim(),
          budget: Math.max(5, Number(budget) || 40),
          vibe,
          interjection,
          previousGifts,
          providerChoice,
          providerKey: providerKey.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Courtroom failed to convene.");
      }

      verdictRevealedRef.current = false;
      setTrial(data);
      setVerdictRevealed(false);
      setCurrentTurnIdx(0);
      setAutoPlay(true);
      if (interjection) setCustomInterjection("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleNextTurn = () => {
    if (!trial) return;
    stopSpeech();
    setIsSpeaking(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (currentTurnIdx < trial.debate.length - 1) {
      setCurrentTurnIdx((i) => i + 1);
    } else if (!verdictRevealedRef.current) {
      fireVerdictCelebration(trial);
    }
  };

  const handleSkipToVerdict = () => {
    if (!trial) return;
    stopSpeech();
    setIsSpeaking(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    setAutoPlay(false);
    setCurrentTurnIdx(trial.debate.length - 1);
    fireVerdictCelebration(trial);
  };

  const isAlreadySaved = useMemo(() => {
    if (!trial) return false;
    return savedList.some(
      (item) =>
        item.recipientName.toLowerCase() ===
          trial.recipientName.toLowerCase() &&
        item.verdict.winningGift === trial.verdict.winningGift
    );
  }, [savedList, trial]);

  const handleSaveVerdict = () => {
    if (!trial || isAlreadySaved) return;
    const entry: SavedGiftEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      savedAt: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      recipientName: trial.recipientName,
      budget: trial.budget,
      interests: trial.interests,
      verdict: trial.verdict,
    };
    persistNiceList([entry, ...savedList]);
    if (sfxEnabled) playTone(784, 0.14, "triangle", 0.08);
  };

  const copyTextSafely = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyVerdict = () => {
    if (!trial) return;
    const text = `NORTH POLE SUPREME COURT VERDICT (${trial.caseNumber})\nRecipient: ${trial.recipientName} (Budget: $${trial.budget})\nWinning Gift: ${trial.verdict.winningGift} (~$${trial.verdict.estimatedPrice})\nChosen Counsel: ${ELF_THEME[trial.verdict.winningElf].label}\nSanta's Reason: ${trial.verdict.reason}\n\nGift Tag Poem:\n${trial.verdict.giftTagPoem}`;
    copyTextSafely(text, "verdict");
  };

  const handleCopyAllNiceList = () => {
    if (savedList.length === 0) return;
    const text = savedList
      .map(
        (s, idx) =>
          `${idx + 1}. ${s.recipientName} (Budget $${s.budget}) -> ${s.verdict.winningGift} (~$${s.verdict.estimatedPrice})`
      )
      .join("\n");
    copyTextSafely(text, "all");
  };

  const aiBadgeText = useMemo(() => {
    if (trial) return `AI: ${trial.mode.toUpperCase()}`;
    if (providerKey.trim()) return "AI: Custom Key";
    if (envStatus.groqConfigured) return "AI: Groq Ready";
    if (envStatus.geminiConfigured) return "AI: Gemini Ready";
    return "AI Engine";
  }, [trial, providerKey, envStatus]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-b from-[#070d1d] via-[#0d1930] to-[#1a0d16] text-slate-100">
      <SnowfallCanvas />

      {/* Top Courtroom Header */}
      <header className="relative z-20 border-b border-amber-400/20 bg-slate-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-400/40 bg-gradient-to-br from-red-600 to-amber-600 shadow-lg shadow-red-900/40">
              <Gavel className="h-6 w-6 text-amber-100" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
                  North Pole Courtroom
                </h1>
                {trial && (
                  <span className="rounded-full border border-amber-400/30 bg-amber-400/15 px-2.5 py-0.5 font-mono text-xs text-amber-300">
                    Case #{trial.caseNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Three arguing elves. One strict budget. Santa bangs the candy-cane gavel.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Rules & Guide ? Button */}
            <button
              type="button"
              onClick={() => setShowRulesModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25"
              title="Open Courtroom Rules & How It Works"
            >
              <HelpCircle className="h-4 w-4" />
              <span>Rules</span>
            </button>

            {/* Voice Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !voiceEnabled;
                setVoiceEnabled(next);
                voiceEnabledRef.current = next;
                if (!next) {
                  if (verdictTimerRef.current) clearTimeout(verdictTimerRef.current);
                  stopSpeech();
                  setIsSpeaking(false);
                } else if (!activeTurn) {
                  speakLine(
                    "Voice sync mode ready! Call court to order.",
                    "santa",
                    true,
                    () => setIsSpeaking(false),
                    () => setIsSpeaking(true)
                  );
                } else if (!verdictRevealedRef.current) {
                  const isLast =
                    trial !== null && currentTurnIdx >= trial.debate.length - 1;
                  speakLine(
                    activeTurn.dialogue,
                    activeTurn.speaker,
                    true,
                    () => {
                      setIsSpeaking(false);
                      if (
                        isLast &&
                        trial &&
                        autoPlayRef.current &&
                        !verdictRevealedRef.current
                      ) {
                        timerRef.current = setTimeout(() => {
                          fireVerdictCelebration(trial);
                        }, 450);
                      } else if (autoPlayRef.current) {
                        timerRef.current = setTimeout(() => {
                          setCurrentTurnIdx((prev) => prev + 1);
                        }, 550);
                      }
                    },
                    () => setIsSpeaking(true)
                  );
                }
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                voiceEnabled
                  ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-200"
                  : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500"
              }`}
              title="Voice waits for each elf to finish speaking before advancing"
            >
              {voiceEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              <span>Voice {voiceEnabled ? "ON" : "OFF"}</span>
            </button>

            {/* SFX Toggle */}
            <button
              type="button"
              onClick={() => {
                const next = !sfxEnabled;
                setSfxEnabled(next);
                if (next) playTone(659.25, 0.12, "triangle", 0.08);
              }}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                sfxEnabled
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                  : "border-slate-700 bg-slate-900/80 text-slate-400"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>SFX {sfxEnabled ? "ON" : "OFF"}</span>
            </button>

            {/* AI Engine / BYOK Button */}
            <button
              type="button"
              onClick={() => setShowKeyModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>{aiBadgeText}</span>
            </button>

            {/* Nice List Vault */}
            <button
              type="button"
              onClick={() => setShowVault(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-xs font-semibold text-red-100 transition hover:bg-red-500/30"
            >
              <Gift className="h-4 w-4 text-red-300" />
              <span>Nice List ({savedList.length})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT COLUMN: Case Filing Form */}
          <section className="lg:col-span-4">
            <div className="rounded-2xl border border-amber-400/25 bg-slate-900/85 p-5 shadow-2xl backdrop-blur-md">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-amber-200">
                  <Scale className="h-4 w-4 text-amber-400" />
                  <span>File a Gift Case</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowRulesModal(true)}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-sky-300 hover:underline"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  How it works
                </button>
              </div>

              {/* Instant Demo Presets */}
              <div className="mb-4">
                <p className="mb-2 text-xs font-medium text-slate-400">
                  Quick Demo Cases:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {DEMO_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setRecipientName(preset.recipientName);
                        setBudget(preset.budget);
                        setInterests(preset.interests);
                        if (sfxEnabled) playTone(587.33, 0.07, "triangle", 0.05);
                      }}
                      className="cursor-pointer rounded-full border border-slate-700 bg-slate-800/90 px-2.5 py-1 text-xs text-slate-200 transition hover:border-amber-400/60 hover:text-amber-200"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Recipient Name
                  </label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g., Alex, Mom, Secret Santa Bob"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-amber-400"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">
                      Max Budget (USD)
                    </label>
                    <span className="rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-sm font-bold text-emerald-300">
                      ${budget}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={250}
                    step={5}
                    value={Math.min(250, Math.max(10, budget))}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="mb-2 w-full cursor-pointer accent-amber-400"
                  />
                  <input
                    type="number"
                    min={5}
                    max={5000}
                    value={budget}
                    onChange={(e) =>
                      setBudget(Math.max(5, Number(e.target.value) || 5))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-sm text-white outline-none transition focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                    Interests, Hobbies &amp; Vibe
                  </label>
                  <textarea
                    rows={3}
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    placeholder="e.g., cozy tea, sci-fi books, mechanical keyboards, cats..."
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-amber-400"
                  />
                </div>

                {/* User-Controlled Starting Vibe Selector */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-300">
                      Your Courtroom Vibe Control
                    </label>
                    <span className="text-[11px] text-slate-400">Steers AI tone</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "practical", label: "Practical", color: "emerald" },
                        { id: "balanced", label: "Balanced", color: "amber" },
                        { id: "chaotic", label: "Chaotic", color: "fuchsia" },
                      ] as const
                    ).map((opt) => {
                      const selected = vibe === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVibe(opt.id)}
                          className={`cursor-pointer rounded-lg border py-1.5 text-xs font-bold transition ${
                            selected
                              ? opt.id === "practical"
                                ? "border-emerald-400 bg-emerald-500/25 text-emerald-200"
                                : opt.id === "chaotic"
                                ? "border-fuchsia-400 bg-fuchsia-500/25 text-fuchsia-200"
                                : "border-amber-400 bg-amber-500/25 text-amber-200"
                              : "border-slate-700 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <p className="rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => startTrial()}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-600 via-rose-600 to-amber-500 px-4 py-3 text-sm font-extrabold tracking-wide text-white shadow-lg shadow-red-900/40 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Gavel className="h-4 w-4" />
                  )}
                  <span>
                    {loading ? "Summoning the Elves..." : "Call Court to Order!"}
                  </span>
                </button>
              </div>

              {/* Read-Only Live Chaos-O-Meter Gauge */}
              <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1 text-emerald-300">
                    <Wrench className="h-3.5 w-3.5" /> Practical
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowRulesModal(true)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] uppercase tracking-wider text-slate-300 hover:text-amber-300"
                    title="Auto-live meter: shifts automatically during the elf debate!"
                  >
                    <span>Live Meter ({chaosMeter}%)</span>
                    <HelpCircle className="h-3 w-3 text-sky-300" />
                  </button>
                  <span className="flex items-center gap-1 text-fuchsia-300">
                    Chaotic <Flame className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-fuchsia-500">
                  <div
                    style={{ left: `calc(${chaosMeter}% - 3px)` }}
                    className="absolute top-0 bottom-0 w-1.5 rounded-full bg-white shadow-[0_0_8px_#fff] transition-all duration-500 ease-out"
                  />
                </div>
                <p className="mt-2 text-center text-[11px] text-slate-400">
                  Auto-updates live as Barnaby &amp; Jinx score points
                </p>
              </div>
            </div>
          </section>

          {/* RIGHT COLUMN: Live Courtroom Stage */}
          <section className="space-y-5 lg:col-span-8">
            {/* Judge Santa Bench */}
            <div className="relative overflow-hidden rounded-2xl border-2 border-amber-500/40 bg-gradient-to-b from-[#4c1815] via-[#341214] to-[#1e1017] p-4 shadow-2xl">
              <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                <div className="flex items-center gap-4">
                  <CharacterPortrait
                    character="santa"
                    active={activeTurn?.speaker === "santa" || verdictRevealed}
                    size={82}
                  />
                  <div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                      Presiding Judge
                    </span>
                    <h2 className="mt-1 text-lg font-extrabold text-white">
                      Hon. Santa Claus, Chief Gift Arbiter
                    </h2>
                    <p className="text-xs text-amber-100/80">
                      {trial
                        ? `Hearing gift case for ${trial.recipientName} — Max Budget $${trial.budget}`
                        : "Waiting for a gift case to be filed on the docket..."}
                    </p>
                  </div>
                </div>

                {trial && !verdictRevealed && (
                  <button
                    type="button"
                    onClick={handleSkipToVerdict}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/20 px-3.5 py-2 text-xs font-bold text-amber-100 transition hover:bg-amber-400/30"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>Bang Gavel (Skip to Verdict)</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3 Elf Defense Desks */}
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {(["practical", "sentimental", "chaotic"] as ElfId[]).map(
                (elfId) => {
                  const pitch = trial?.pitches.find((p) => p.elfId === elfId);
                  const isActive = activeTurn?.speaker === elfId;
                  const isWinner =
                    verdictRevealed && trial?.verdict.winningElf === elfId;
                  const theme = ELF_THEME[elfId];

                  return (
                    <div
                      key={elfId}
                      className={`relative flex flex-col justify-between rounded-2xl border bg-gradient-to-b ${theme.bg} p-4 transition-all duration-200 ${
                        isWinner
                          ? "border-amber-300 ring-2 ring-amber-400/70 shadow-xl shadow-amber-500/20"
                          : isActive
                          ? `-translate-y-1 scale-[1.02] ${theme.border} ring-2 ring-white/40 shadow-xl`
                          : "border-slate-800/90 opacity-90"
                      }`}
                    >
                      {isWinner && (
                        <div className="absolute -top-3 right-3 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-950 shadow">
                          Santa&apos;s Pick!
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-3">
                          <CharacterPortrait
                            character={elfId}
                            active={isActive}
                            size={64}
                          />
                          <div>
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${theme.badge}`}
                            >
                              {theme.label}
                            </span>
                            <h3 className="mt-1 text-base font-extrabold text-white">
                              {elfId === "practical"
                                ? "Barnaby"
                                : elfId === "sentimental"
                                ? "Pip"
                                : "Jinx"}
                            </h3>
                          </div>
                        </div>

                        {pitch ? (
                          <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold leading-snug text-white">
                                {pitch.giftName}
                              </p>
                              <span className="shrink-0 rounded-md bg-emerald-500/20 px-2 py-0.5 font-mono text-xs font-bold text-emerald-300">
                                ${pitch.estimatedPrice}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                              {pitch.pitchReason}
                            </p>
                          </div>
                        ) : (
                          <div className="mt-3 rounded-xl border border-dashed border-slate-700/80 bg-black/20 p-3 text-xs text-slate-400">
                            {elfId === "practical" &&
                              "Prepares spreadsheets, durability specs, and zero-waste picks."}
                            {elfId === "sentimental" &&
                              "Crafts heartfelt keepsakes, personal nostalgia, and warm stories."}
                            {elfId === "chaotic" &&
                              "Plots unforgettable surprises, wild gadgets, and holiday chaos."}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
            </div>

            {/* Ace Attorney Debate Box */}
            {loading ? (
              <div className="rounded-2xl border-2 border-amber-400/40 bg-slate-950/85 p-8 text-center shadow-2xl">
                <Loader2 className="mx-auto mb-3 h-9 w-9 animate-spin text-amber-400" />
                <h3 className="text-base font-extrabold text-white">
                  Barnaby, Pip &amp; Jinx are preparing fresh arguments...
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Brainstorming unique gifts under ${budget} and sharpening their objections!
                </p>
              </div>
            ) : trial && activeTurn ? (
              <div className="relative overflow-hidden rounded-2xl border-2 border-slate-700 bg-slate-950/90 p-5 shadow-2xl">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-amber-200">
                      {activeTurn.speakerName}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      Turn {currentTurnIdx + 1} / {trial.debate.length}
                    </span>
                    {isSpeaking && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <Mic className="h-3 w-3 animate-pulse" />
                        Speaking (Synced)...
                      </span>
                    )}
                    {trial.interjectionUsed && (
                      <span className="rounded-full border border-fuchsia-400/40 bg-fuchsia-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-fuchsia-200">
                        Order: {trial.interjectionUsed.slice(0, 32)}
                        {trial.interjectionUsed.length > 32 ? "..." : ""}
                      </span>
                    )}
                  </div>

                  {/* Playback Controls */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = !autoPlay;
                        setAutoPlay(next);
                        autoPlayRef.current = next;
                        if (!next) {
                          if (timerRef.current) clearTimeout(timerRef.current);
                          if (verdictTimerRef.current)
                            clearTimeout(verdictTimerRef.current);
                          stopSpeech();
                          setIsSpeaking(false);
                        } else if (trial && !isSpeaking) {
                          if (currentTurnIdx < trial.debate.length - 1) {
                            if (timerRef.current) clearTimeout(timerRef.current);
                            timerRef.current = setTimeout(() => {
                              setCurrentTurnIdx((prev) => prev + 1);
                            }, 1000);
                          } else if (!verdictRevealedRef.current) {
                            if (timerRef.current) clearTimeout(timerRef.current);
                            timerRef.current = setTimeout(() => {
                              fireVerdictCelebration(trial);
                            }, 700);
                          }
                        }
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-slate-500"
                    >
                      {autoPlay ? (
                        <>
                          <Pause className="h-3.5 w-3.5" /> Pause
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" /> Auto
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleNextTurn}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                    >
                      <span>
                        {currentTurnIdx < trial.debate.length - 1
                          ? "Next"
                          : "Verdict"}
                      </span>
                      <SkipForward className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Dramatic Stamp + Animated Dialogue */}
                <div className="relative min-h-[115px] rounded-xl border border-slate-800 bg-slate-900/90 p-4">
                  <div key={activeTurn.id} className="animate-turn-in">
                    {activeTurn.stamp && (
                      <div
                        className={`animate-stamp-slam mb-2.5 inline-block rounded-lg border-2 px-3 py-1 font-black tracking-widest uppercase shadow-lg ${
                          STAMP_COLORS[activeTurn.stamp]
                        }`}
                        style={{
                          fontFamily: "var(--font-bangers), Impact, sans-serif",
                          fontSize: "1.35rem",
                        }}
                      >
                        {activeTurn.stamp}
                      </div>
                    )}
                    <p className="text-base font-medium leading-relaxed text-white sm:text-lg">
                      &ldquo;{activeTurn.dialogue}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Judge Interjection & Re-trial Controls */}
                <div className="mt-4 border-t border-slate-800 pt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Judge Interjection &amp; Appeals
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowRulesModal(true)}
                      className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-sky-300 hover:underline"
                    >
                      <HelpCircle className="h-3 w-3" /> What to type?
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        startTrial(
                          "Ask the elves again — pitch 3 completely new, non-repeating gift ideas!"
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Ask Elves Again
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        startTrial(
                          "OBJECTION: Too expensive! Slash all prices below half the budget and find clever deals."
                        )
                      }
                      className="cursor-pointer rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-50"
                    >
                      Too Expensive!
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        startTrial(
                          "Tell the elves to chill and focus on something cozy, calm, and deeply thoughtful."
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      Tell Elves to Chill
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() =>
                        startTrial(
                          "UNLEASH MORE CHAOS! Make the gifts wildly funny, weird, and unforgettable!"
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-fuchsia-400/40 bg-fuchsia-500/15 px-3 py-1.5 text-xs font-bold text-fuchsia-200 hover:bg-fuchsia-500/25 disabled:opacity-50"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      More Chaos!
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (customInterjection.trim() && !loading) {
                        startTrial(customInterjection.trim());
                      }
                    }}
                    className="mt-3 flex gap-2"
                  >
                    <input
                      type="text"
                      value={customInterjection}
                      onChange={(e) => setCustomInterjection(e.target.value)}
                      placeholder='Command the elves (e.g., "Make it DIY!", "No snacks!", "Add a gamer twist!")'
                      className="flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={loading || !customInterjection.trim()}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-amber-200 transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Interject
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-amber-400/30 bg-slate-950/60 p-8 text-center">
                <Gavel className="mx-auto mb-3 h-10 w-10 text-amber-400/80" />
                <h3 className="text-lg font-bold text-white">
                  Courtroom Ready on the Docket
                </h3>
                <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
                  Pick a quick demo preset on the left or type any recipient&apos;s interests &amp; budget, then hit{" "}
                  <span className="font-semibold text-amber-300">
                    Call Court to Order!
                  </span>
                </p>
              </div>
            )}

            {/* Santa's Final Verdict Card */}
            {trial && verdictRevealed && (
              <div className="animate-turn-in rounded-2xl border-2 border-amber-400 bg-gradient-to-br from-[#2b1014] via-[#1b1224] to-[#0f1f21] p-6 shadow-2xl shadow-amber-500/15">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-wider text-slate-950">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Official Santa Verdict
                    </span>
                    <h2 className="mt-3 text-2xl font-black text-white">
                      {trial.verdict.winningGift}
                    </h2>
                    <p className="mt-1 text-sm font-semibold text-emerald-300">
                      Estimated Price: ${trial.verdict.estimatedPrice} (Fits $
                      {trial.budget} budget) &bull; Championed by{" "}
                      {ELF_THEME[trial.verdict.winningElf].label}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleSaveVerdict}
                      disabled={isAlreadySaved}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                        isAlreadySaved
                          ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                          : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                      }`}
                    >
                      {isAlreadySaved ? (
                        <>
                          <BookmarkCheck className="h-4 w-4" /> Saved to Nice List
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="h-4 w-4" /> Save to Nice List
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={handleCopyVerdict}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-100 hover:border-amber-400"
                    >
                      {copiedId === "verdict" ? (
                        <>
                          <Check className="h-4 w-4 text-emerald-400" /> Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" /> Copy Certificate
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-xl border border-white/10 bg-black/30 p-4">
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Why Santa Chose This
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                      {trial.verdict.reason}
                    </p>
                    <p className="mt-3 text-xs font-bold uppercase tracking-wider text-fuchsia-300">
                      Bonus Elf Compromise Twist
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {trial.verdict.runnerUpTwist}
                    </p>
                  </div>

                  <div className="flex flex-col justify-between rounded-xl border border-amber-300/25 bg-amber-500/10 p-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
                        AI Gift Tag Poem for {trial.recipientName}
                      </p>
                      <pre className="mt-2 whitespace-pre-wrap font-sans text-sm italic leading-relaxed text-amber-50">
                        {trial.verdict.giftTagPoem}
                      </pre>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href={`https://www.amazon.com/s?k=${encodeURIComponent(
                          trial.verdict.searchQuery
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-slate-900"
                      >
                        Search Amazon <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={`https://www.google.com/search?tbm=shop&q=${encodeURIComponent(
                          trial.verdict.searchQuery
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-300/40 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-slate-900"
                      >
                        Google Shopping <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Courtroom Rules & How It Works Modal */}
      {showRulesModal && (
        <div
          onClick={() => setShowRulesModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-turn-in max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-amber-400/35 bg-slate-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-amber-400" />
                <h2 className="text-lg font-extrabold text-white">
                  North Pole Courtroom Rules &amp; Guide
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs leading-relaxed text-slate-300">
              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <p className="font-bold text-amber-300">1. Meet the 3 Arguing Elves</p>
                <ul className="mt-1.5 space-y-1">
                  <li>
                    <span className="font-semibold text-emerald-300">Barnaby (Practical):</span> Picks durable, useful gifts that save money.
                  </li>
                  <li>
                    <span className="font-semibold text-amber-300">Pip (Sentimental):</span> Champions heartfelt keepsakes and personal meaning.
                  </li>
                  <li>
                    <span className="font-semibold text-fuchsia-300">Jinx (Chaotic):</span> Pitches funny, unexpected, high-energy surprises.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <p className="font-bold text-sky-300">2. Chaos-O-Meter vs. Vibe Control</p>
                <p className="mt-1">
                  The <strong>Chaos-O-Meter</strong> at the bottom-left is a{" "}
                  <strong>live read-only gauge</strong> that swings automatically as elves object and score points. To steer the mood yourself, use the{" "}
                  <strong>Courtroom Vibe Control</strong> buttons (<em>Practical / Balanced / Chaotic</em>) before calling court!
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <p className="font-bold text-emerald-300">3. Synced Voice Mode</p>
                <p className="mt-1">
                  When <strong>Voice ON</strong> is active, the courtroom automatically waits until each elf finishes speaking their full sentence before advancing to the next turn.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <p className="font-bold text-fuchsia-300">4. Judge Interjections (Custom Orders)</p>
                <p className="mt-1">
                  Want different ideas? Click <strong>Ask Elves Again</strong>,{" "}
                  <strong>Too Expensive!</strong>, <strong>More Chaos!</strong>, or type custom commands like:{" "}
                  <em>&ldquo;Make it DIY!&rdquo;</em>, <em>&ldquo;No food gifts&rdquo;</em>, or <em>&ldquo;Combine anime and desk lighting!&rdquo;</em>.
                </p>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5">
                <p className="font-bold text-rose-300">5. Nice List Vault &amp; AI Engine</p>
                <p className="mt-1">
                  Click <strong>Save to Nice List</strong> on Santa&apos;s Verdict to save gifts for multiple people. Check the <strong>AI Engine</strong> badge in the header—when connected to Groq or Gemini, every trial generates brand-new, non-repeating picks!
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="cursor-pointer rounded-xl bg-amber-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Got It — Let&apos;s Play!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nice List Vault Drawer */}
      {showVault && (
        <div
          onClick={() => setShowVault(false)}
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-slide-right flex h-full w-full max-w-md flex-col border-l border-amber-400/25 bg-slate-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  Santa&apos;s Nice List Vault
                </h2>
                <p className="text-xs text-slate-400">
                  Saved winning gifts across multiple recipients
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowVault(false)}
                className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-3 overflow-y-auto pr-1">
              {savedList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-400">
                  No gifts saved yet. Run a courtroom trial and click{" "}
                  <span className="font-semibold text-emerald-300">
                    Save to Nice List
                  </span>
                  !
                </div>
              ) : (
                savedList.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/90 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                          {entry.recipientName} &bull; Budget ${entry.budget}
                        </p>
                        <h3 className="mt-1 text-sm font-extrabold text-white">
                          {entry.verdict.winningGift}
                        </h3>
                        <p className="mt-0.5 text-xs text-emerald-300">
                          ~${entry.verdict.estimatedPrice} &bull; Saved{" "}
                          {entry.savedAt}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          persistNiceList(
                            savedList.filter((item) => item.id !== entry.id)
                          )
                        }
                        className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-red-500/20 hover:text-red-300"
                        title="Remove from Nice List"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-slate-400">
                      {entry.verdict.reason}
                    </p>
                  </div>
                ))
              )}
            </div>

            {savedList.length > 0 && (
              <div className="mt-4 flex gap-2 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  onClick={handleCopyAllNiceList}
                  className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  {copiedId === "all" ? (
                    <>
                      <Check className="h-4 w-4" /> Copied List!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy Entire Gift List
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => persistNiceList([])}
                  className="cursor-pointer rounded-xl border border-red-500/40 px-3 py-2.5 text-xs font-bold text-red-300 hover:bg-red-500/15"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Free AI Key Settings Modal */}
      {showKeyModal && (
        <div
          onClick={() => setShowKeyModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-turn-in w-full max-w-md rounded-2xl border border-slate-700 bg-slate-950 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">
                AI Engine Settings (100% Free)
              </h2>
              <button
                type="button"
                onClick={() => setShowKeyModal(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  envStatus.groqConfigured
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-900 text-slate-400"
                }`}
              >
                .env Groq: {envStatus.groqConfigured ? "Connected" : "Not Set"}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  envStatus.geminiConfigured
                    ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 bg-slate-900 text-slate-400"
                }`}
              >
                .env Gemini:{" "}
                {envStatus.geminiConfigured ? "Connected" : "Not Set"}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Powered by latest free-tier <strong>Groq (GPT-OSS-120B)</strong>{" "}
              and <strong>Google Gemini (3.5 Flash Lite)</strong>. Paste an
              optional custom key below or configure <code>.env</code>:
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Preferred Provider
                </label>
                <select
                  value={providerChoice}
                  onChange={(e) =>
                    setProviderChoice(e.target.value as AIProviderChoice)
                  }
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="auto">Auto (Groq &rarr; Gemini &rarr; Sim)</option>
                  <option value="groq">Groq Free Tier (GPT-OSS-120B)</option>
                  <option value="gemini">Google Gemini (3.5 Flash Lite)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-300">
                  Optional Free API Key (Stored Locally in Browser)
                </label>
                <input
                  type="password"
                  value={providerKey}
                  onChange={(e) => setProviderKey(e.target.value)}
                  placeholder="gsk_... (Groq) or AIza... / AQ... (Gemini)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => saveKeySettings("auto", "")}
                className="cursor-pointer rounded-xl border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-900"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => saveKeySettings(providerChoice, providerKey)}
                className="cursor-pointer rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
