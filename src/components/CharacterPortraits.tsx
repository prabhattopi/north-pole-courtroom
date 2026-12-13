"use client";

import { SpeakerId } from "@/lib/types";

interface PortraitProps {
  character: SpeakerId;
  active?: boolean;
  size?: number;
}

export function CharacterPortrait({
  character,
  active = false,
  size = 86,
}: PortraitProps) {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 select-none transition-transform duration-200 ${
        active ? "animate-elf-bounce" : ""
      }`}
    >
      {character === "practical" && (
        <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-lg">
          <circle cx="60" cy="60" r="56" fill="#064e3b" stroke="#34d399" strokeWidth="3" />
          <polygon points="18,62 32,54 32,70" fill="#fbd3b6" />
          <polygon points="102,62 88,54 88,70" fill="#fbd3b6" />
          <path d="M26,112 C28,88 92,88 94,112 Z" fill="#047857" />
          <polygon points="54,89 66,89 63,110 57,110" fill="#fef3c7" />
          <rect x="52" y="76" width="16" height="14" rx="5" fill="#fbd3b6" />
          <circle cx="60" cy="58" r="26" fill="#fde2cc" />
          <path d="M32,45 L60,10 L88,45 Z" fill="#059669" />
          <rect x="29" y="40" width="62" height="10" rx="5" fill="#ecfdf5" />
          <circle cx="60" cy="12" r="5" fill="#fbbf24" />
          <rect x="38" y="52" width="18" height="13" rx="4" fill="#ffffff33" stroke="#1e293b" strokeWidth="2.8" />
          <rect x="64" y="52" width="18" height="13" rx="4" fill="#ffffff33" stroke="#1e293b" strokeWidth="2.8" />
          <line x1="56" y1="58" x2="64" y2="58" stroke="#1e293b" strokeWidth="2.8" />
          <circle cx="47" cy="58.5" r="2.6" fill="#0f172a" />
          <circle cx="73" cy="58.5" r="2.6" fill="#0f172a" />
          {active ? (
            <ellipse cx="60" cy="72" rx="6" ry="4" fill="#7f1d1d" />
          ) : (
            <path d="M53,72 Q60,75 67,72" fill="none" stroke="#7c2d12" strokeWidth="2.5" strokeLinecap="round" />
          )}
        </svg>
      )}

      {character === "sentimental" && (
        <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-lg">
          <circle cx="60" cy="60" r="56" fill="#7c2d12" stroke="#fbbf24" strokeWidth="3" />
          <polygon points="18,62 32,54 32,70" fill="#fbd3b6" />
          <polygon points="102,62 88,54 88,70" fill="#fbd3b6" />
          <path d="M26,112 C28,88 92,88 94,112 Z" fill="#b91c1c" />
          <rect x="40" y="83" width="40" height="12" rx="6" fill="#f59e0b" />
          <rect x="65" y="88" width="11" height="22" rx="4" fill="#fbbf24" />
          <circle cx="60" cy="58" r="26" fill="#fde2cc" />
          <circle cx="42" cy="66" r="4.5" fill="#fca5a5" opacity="0.7" />
          <circle cx="78" cy="66" r="4.5" fill="#fca5a5" opacity="0.7" />
          <path d="M31,44 Q60,8 89,44 Z" fill="#dc2626" />
          <rect x="28" y="39" width="64" height="11" rx="5.5" fill="#fef3c7" />
          <path d="M60,26 C57,22 52,25 55,29 L60,34 L65,29 C68,25 63,22 60,26 Z" fill="#fde047" />
          <circle cx="48" cy="57" r="3" fill="#1e293b" />
          <circle cx="72" cy="57" r="3" fill="#1e293b" />
          <circle cx="49" cy="56" r="1" fill="#ffffff" />
          <circle cx="73" cy="56" r="1" fill="#ffffff" />
          {active ? (
            <ellipse cx="60" cy="70" rx="6" ry="4.5" fill="#991b1b" />
          ) : (
            <path d="M51,69 Q60,77 69,69" fill="none" stroke="#9a3412" strokeWidth="2.6" strokeLinecap="round" />
          )}
        </svg>
      )}

      {character === "chaotic" && (
        <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-lg">
          <circle cx="60" cy="60" r="56" fill="#3b0764" stroke="#c084fc" strokeWidth="3" />
          <polygon points="22,26 25,32 31,34 25,36 22,42 19,36 13,34 19,32" fill="#fde047" />
          <polygon points="96,24 98,29 103,31 98,33 96,38 94,33 89,31 94,29" fill="#f472b6" />
          <polygon points="17,60 33,53 33,70" fill="#fbd3b6" />
          <polygon points="103,60 87,53 87,70" fill="#fbd3b6" />
          <path d="M26,112 C28,88 92,88 94,112 Z" fill="#7e22ce" />
          <polygon points="50,88 60,96 70,88 60,104" fill="#f43f5e" />
          <circle cx="60" cy="59" r="26" fill="#fde2cc" />
          <path d="M32,44 L45,12 L62,36 L86,16 L88,44 Z" fill="#9333ea" />
          <circle cx="45" cy="12" r="5" fill="#fde047" />
          <circle cx="86" cy="16" r="5" fill="#22d3ee" />
          <rect x="28" y="39" width="64" height="10" rx="5" fill="#f472b6" />
          <line x1="42" y1="51" x2="54" y2="55" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="78" y1="51" x2="66" y2="55" stroke="#1e293b" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="48" cy="58" r="3.4" fill="#1e293b" />
          <circle cx="72" cy="58" r="3.4" fill="#1e293b" />
          <circle cx="49" cy="57" r="1.2" fill="#facc15" />
          <circle cx="73" cy="57" r="1.2" fill="#facc15" />
          <path d="M48,68 Q60,79 72,68 Z" fill={active ? "#991b1b" : "#ffffff"} stroke="#1e293b" strokeWidth="2" />
        </svg>
      )}

      {character === "santa" && (
        <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-xl">
          <circle cx="60" cy="60" r="56" fill="#7f1d1d" stroke="#facc15" strokeWidth="3.5" />
          <path d="M22,114 C24,84 96,84 98,114 Z" fill="#dc2626" />
          <rect x="55" y="86" width="10" height="28" fill="#ffffff" />
          <circle cx="60" cy="54" r="25" fill="#fde2cc" />
          <path d="M32,42 C36,12 80,10 92,38 L86,43 Z" fill="#dc2626" />
          <circle cx="93" cy="39" r="7" fill="#ffffff" />
          <rect x="29" y="36" width="62" height="11" rx="5.5" fill="#ffffff" />
          <path d="M33,60 C31,86 45,98 60,98 C75,98 89,86 87,60 C78,66 72,63 60,63 C48,63 42,66 33,60 Z" fill="#ffffff" />
          <path d="M43,64 Q52,58 60,64 Q68,58 77,64 Q69,70 60,66 Q51,70 43,64 Z" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="1" />
          <circle cx="49" cy="53" r="6.5" fill="none" stroke="#eab308" strokeWidth="2" />
          <circle cx="71" cy="53" r="6.5" fill="none" stroke="#eab308" strokeWidth="2" />
          <line x1="55.5" y1="53" x2="64.5" y2="53" stroke="#eab308" strokeWidth="2" />
          <circle cx="49" cy="53" r="2.5" fill="#0f172a" />
          <circle cx="71" cy="53" r="2.5" fill="#0f172a" />
          <g transform="translate(88, 72) rotate(22)">
            <rect x="4" y="8" width="5" height="28" rx="2.5" fill="#ffffff" stroke="#ef4444" strokeWidth="1.5" />
            <rect x="-5" y="0" width="22" height="10" rx="3" fill="#b91c1c" stroke="#fde047" strokeWidth="1.5" />
          </g>
        </svg>
      )}
    </div>
  );
}
