"use client";

import type { ChatAnswer } from "@/lib/api";
import type { MedallionAccent } from "@/components/ui/HeroMedallion";
import { CornerFrame } from "@/components/ui/Ornament";
import { useT } from "@/lib/lang";
import InkReveal from "./InkReveal";

/**
 * Suhbat lentasidagi bitta xabar (W3.6 da qahramonlar/[slug]/page.tsx dan ajratildi).
 *
 * - Ajdod javobi — pergamentda; manba bo'lsa ostiga surg'uch muhr «tushadi» (W3.4).
 * - Rad javobi («tarix sukut saqlaydi») — toshga o'yilgan yozuvdek bo'rtib chiqadi (W3.5).
 * - Birinchi salom (faqat yangi suhbatda) — siyoh bilan yoziladi (W3.3, InkReveal).
 */

export type ChatMessageData = {
  /** «probe» — «Meni sinab ko'r» kartochkasi: lentada turadi, suhbat tarixiga saqlanmaydi. */
  role: "user" | "hero" | "probe";
  /** Asl matn — ovoz shundan o'qiladi. */
  text: string;
  /** Ruscha matn (bazadagi ruscha fakt yoki rad javobi); yo'q bo'lsa `text` ko'rsatiladi. */
  textRu?: string | null;
  /** Inglizcha javob (LLM tarjimasi yoki qat'iy rad javobi); yo'q bo'lsa `text` ko'rsatiladi. */
  textEn?: string | null;
  /** Salomlashuv — matni tilga qarab render paytida tuziladi (`t.greeting`). */
  greeting?: boolean;
  source?: string | null;
  /** NONE — oddiy javob; NO_FACT/OFF_TOPIC — rad javobi, toshga o'yilgandek chiziladi. */
  refusal?: ChatAnswer["refusalType"];
  /** Aloqa uzilishi kabi vaqtinchalik xabar — suhbat tarixiga saqlanmaydi. */
  transient?: boolean;
};

const TXT = {
  ru: { stopVoice: "Остановить озвучку", readAloud: "Прочитать вслух", stop: "Стоп", listen: "Слушать" },
  en: { stopVoice: "Stop the voice", readAloud: "Read aloud", stop: "Stop", listen: "Listen" },
  uz: { stopVoice: "Ovozni to'xtatish", readAloud: "Ovoz chiqarib o'qish", stop: "To'xtatish", listen: "Tinglash" },
  uk: { stopVoice: "Зупинити озвучення", readAloud: "Прочитати вголос", stop: "Стоп", listen: "Слухати" },
};

const ACCENT_TEXT: Record<MedallionAccent, string> = {
  zar: "text-zar",
  feruza: "text-feruza-bright",
  nil: "text-[#9fb8e0]",
  qon: "text-[#e0a094]",
};

function SpeakButton({ speaking, onSpeak, dark }: { speaking: boolean; onSpeak: () => void; dark?: boolean }) {
  const t = useT(TXT);
  return (
    <button
      type="button"
      onClick={onSpeak}
      aria-label={speaking ? t.stopVoice : t.readAloud}
      aria-pressed={speaking}
      className={`mt-2.5 inline-flex items-center gap-1.5 rounded-sm border px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors ${
        speaking
          ? "border-zar bg-zar/20 text-zar-bright"
          : dark
            ? "border-zar/40 text-zar hover:border-zar hover:text-zar-bright"
            : "border-[#7a5f1c]/45 text-[#5c4a1e] hover:border-[#7a5f1c] hover:text-[#3a2f14]"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7">
        <path d="M4 9.5 h3.5 L12 5.5 v13 L7.5 14.5 H4 Z" strokeLinejoin="round" />
        {speaking ? (
          <path d="M16 9 v6 M19 7.5 v9" strokeLinecap="round" />
        ) : (
          <path d="M15.5 9.5 a3.6 3.6 0 0 1 0 5 M17.8 7.5 a7 7 0 0 1 0 9" strokeLinecap="round" />
        )}
      </svg>
      {speaking ? t.stop : t.listen}
    </button>
  );
}

/** Bitta xabar: ajdod javobi — pergamentda, rad javobi — toshga o'yilgan yozuvdek. */
export default function ChatMessage({
  message,
  text,
  accent,
  speaking = false,
  onSpeak,
  ink = false,
  onInkDone,
}: {
  message: ChatMessageData;
  /** Ko'rsatiladigan matn — tanlangan tilda (ovoz esa `message.text` dan). */
  text: string;
  accent: MedallionAccent;
  speaking?: boolean;
  onSpeak?: () => void;
  /** Matn siyoh bilan yozilsinmi — faqat yangi suhbatning salomi. */
  ink?: boolean;
  onInkDone?: () => void;
}) {
  if (message.role === "user") {
    return (
      <div className="tt-reveal flex justify-end">
        <div className="max-w-[85%] rounded-md rounded-br-sm border border-zar/30 bg-[linear-gradient(160deg,#262f42,#161c28)] px-4 py-3 text-sm leading-relaxed text-parchment">
          {text}
        </div>
      </div>
    );
  }

  // Rad javobi — tarix sukut saqlaganda yoki savol mavzudan tashqarida
  if (message.refusal && message.refusal !== "NONE") {
    return (
      <div className="tt-reveal flex justify-start">
        <div className="relative max-w-[88%] rounded-md border border-dashed border-zar/40 bg-obsidian/50 px-5 py-4 text-center">
          <CornerFrame />
          <p className="tt-engrave font-quote text-lg italic leading-relaxed text-zar/85">{text}</p>
          {onSpeak && <SpeakButton speaking={speaking} onSpeak={onSpeak} dark />}
        </div>
      </div>
    );
  }

  return (
    <div className="tt-reveal flex justify-start">
      <div className="tt-parchment-surface max-w-[88%] rounded-bl-sm px-5 py-4">
        <p className="text-sm leading-relaxed">{ink ? <InkReveal text={text} onDone={onInkDone} /> : text}</p>
        {onSpeak && <SpeakButton speaking={speaking} onSpeak={onSpeak} />}
        {message.source && (
          <p className="mt-3 flex items-start gap-2 border-t border-[#7a5f1c]/30 pt-2.5 text-xs text-[#5c4a1e]">
            {/* Surg'uch muhr — manba belgisi; javobdan keyin «tushadi» */}
            <span aria-hidden className={`tt-seal-drop inline-block ${ACCENT_TEXT[accent]}`}>
              <svg viewBox="0 0 24 24" className="mt-px h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 5.5 L13.8 10 L18 12 L13.8 14 L12 18.5 L10.2 14 L6 12 L10.2 10 Z" strokeOpacity="0.7" />
              </svg>
            </span>
            <span>{message.source}</span>
          </p>
        )}
      </div>
    </div>
  );
}
