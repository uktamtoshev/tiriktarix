"use client";

import { LANG_CHOICES, LANG_LABEL, LANG_NAME, useLang } from "@/lib/lang";

/**
 * Til va yozuv tanlagich — ЎЗ | UZ | ÖZ | RU.
 *
 * <p>Variantlar yonma-yon turadi (ochiladigan ro'yxat emas): tanlov kam
 * bo'lganda ro'yxat ortiqcha bosish talab qiladi, bola esa qaysi til
 * yoqilganini darrov ko'rishi kerak.
 *
 * <p>O'zbekcha uch yozuvda: ЎЗ — kirill, UZ — amaldagi lotin, ÖZ — yangi
 * lotin (O'RQ-1184). Matn bitta, yozuv ekranga chiqarishda o'giriladi
 * (lib/translit.ts); foydalanuvchi yozgani o'girilmaydi.
 *
 * <p>Tanlagich interfeys yozuvlarini va bazadan keladigan matnlarni (ajdod
 * nomlari, kartochkalar, savollar — `*_ru` ustunlar) almashtiradi. Ajdod
 * ovozi (TTS) va gapni tanish (STT) doim o'zbekcha qoladi — ular «Prinsip №1»
 * bo'yicha o'zbek tilidagi tasdiqlangan kartochkalarga bog'langan.
 */
export default function LangSwitch({ className = "" }: { className?: string }) {
  const { choice, setChoice } = useLang();
  return (
    <div
      role="group"
      aria-label="Til / Язык"
      className={`flex shrink-0 items-center gap-px overflow-hidden rounded-sm border border-steel-2 bg-steel/70 p-px ${className}`}
    >
      {LANG_CHOICES.map((code) => {
        const active = code === choice;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setChoice(code)}
            aria-pressed={active}
            title={LANG_NAME[code]}
            className={`rounded-[2px] px-1.5 py-1 pointer-coarse:min-h-11 pointer-coarse:min-w-11 font-display text-[10px] font-bold uppercase tracking-[0.12em] sm:px-2 transition ${
              active ? "bg-zar/20 text-zar-bright" : "text-dust hover:bg-steel-2/60 hover:text-marble"
            }`}
          >
            {LANG_LABEL[code]}
          </button>
        );
      })}
    </div>
  );
}
