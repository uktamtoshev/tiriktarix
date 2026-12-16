"use client";

import { MASCOTS, randomMascot } from "@/lib/mascots";
import { useT } from "@/lib/lang";
import MascotImage from "./MascotImage";
import Button from "@/components/ui/Button";

const TXT = {
  ru: { random: "🎲 Случайный", chosen: "Твой маскот", pick: "Нажми на картинку, чтобы выбрать" },
  en: { random: "🎲 Random", chosen: "Your mascot", pick: "Tap a picture to choose" },
  uz: { random: "🎲 Tasodifiy", chosen: "Sening maskoting", pick: "Tanlash uchun rasm ustiga bos" },
  uk: { random: "🎲 Випадковий", chosen: "Твій маскот", pick: "Натисни на картинку, щоб обрати" },
};

/**
 * 50 ta maskotdan birini tanlash — ro'yxatdan o'tishda va profilda bir xil.
 * Tanlangani chapda katta, ro'yxat o'ngda; «tasodifiy» — hozirgisidan
 * boshqasini beradi, bola ikki marta bossa ham «hech narsa bo'lmadi»
 * demaydi.
 */
export default function MascotPicker({
  value,
  onChange,
  compact = false,
}: {
  value: string | null;
  onChange: (code: string) => void;
  /** Profil ichida — kichikroq katakchalar. */
  compact?: boolean;
}) {
  const t = useT(TXT);
  const cell = compact ? 52 : 64;
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <div className="flex shrink-0 flex-col items-center gap-3 sm:w-44">
        <div className="grid h-40 w-40 place-items-center rounded-2xl border border-zar/40 bg-[radial-gradient(circle_at_50%_35%,rgba(200,162,71,0.22),rgba(11,15,22,0)_70%)]">
          {value ? <MascotImage code={value} size={132} /> : <span className="text-4xl text-dust/40">?</span>}
        </div>
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.chosen}</p>
        <Button variant="steel" size="sm" type="button" onClick={() => onChange(randomMascot(value))}>
          {t.random}
        </Button>
      </div>

      <div className="min-w-0 flex-1">
        <p className="mb-3 text-[11px] text-dust">{t.pick}</p>
        <ul
          role="listbox"
          aria-label={t.chosen}
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${cell + 12}px, 1fr))` }}
        >
          {MASCOTS.map((code) => {
            const active = code === value;
            return (
              <li key={code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  aria-label={code}
                  onClick={() => onChange(code)}
                  className={`grid w-full place-items-center rounded-xl border p-1.5 transition ${
                    active
                      ? "border-zar-bright bg-zar/20 shadow-[0_0_0_3px_rgba(243,217,139,0.25)]"
                      : "border-steel-2 bg-steel/40 hover:border-zar/60 hover:bg-steel/70"
                  }`}
                >
                  <MascotImage code={code} size={cell} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
