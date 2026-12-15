"use client";

import { useEffect, useState } from "react";
import { useT } from "@/lib/lang";

const TXT = {
  ru: { open: "Подробнее", close: "Свернуть", loading: "Загружается…", failed: "Не удалось загрузить текст. Попробуйте ещё раз." },
  en: { open: "More", close: "Collapse", loading: "Loading…", failed: "Could not load the text. Please try again." },
  uz: { open: "Batafsil", close: "Yopish", loading: "Yuklanmoqda…", failed: "Matnni yuklab bo'lmadi. Qaytadan urinib ko'r." },
  uk: { open: "Докладніше", close: "Згорнути", loading: "Завантажується…", failed: "Не вдалося завантажити текст. Спробуйте ще раз." },
};

/**
 * Kartochkadagi «Batafsil» — faktning kengaytmasi SHU YERDA ochiladi.
 *
 * NEGA SHU YERDA. Avval tugma qahramonning tarjimai holiga olib borardi:
 * bola aynan shu fakt haqida ko'proq bilmoqchi bo'lsa, uni boshqa sahifaga
 * jo'natib, o'sha faktni qaytadan qidirishga majbur qilardik. Endi matn
 * kartochkaning o'zida ochiladi — o'qish oqimi uzilmaydi.
 *
 * Matn bo'lmasa, bu komponent umuman chizilmaydi (chaqiruvchi tekshiradi) —
 * o'chirilgan tugma ko'rsatilmaydi.
 */
export default function FactDetail({
  detailUz,
  source,
  tone = "parchment",
  loadDetail,
  defaultOpen = false,
}: {
  /** Matn darhol bo'lsa — shu yerda; null bo'lsa `loadDetail` orqali keladi. */
  detailUz: string | null;
  /** Manba ochilgan matn ostida takrorlanadi — tekshirib bo'ladigan bo'lsin. */
  source?: string;
  tone?: "parchment" | "steel";
  /**
   * KECH YUKLASH. Kutubxonada 1500 dan ortiq kartochka bor, «Batafsil» matni
   * hammasi bilan birga kelsa — 0,6 MB. Shuning uchun ro'yxat matnsiz keladi,
   * matn esa bola bosgan paytda bitta so'rov bilan olinadi. Bir marta
   * yuklangach yopib-ochilganda qayta so'ralmaydi.
   */
  loadDetail?: () => Promise<string>;
  /** Boshidanoq ochiq (masalan, testdan «Kartani o'qish» bilan kelganda). */
  defaultOpen?: boolean;
}) {
  const t = useT(TXT);
  const [open, setOpen] = useState(defaultOpen);
  const [text, setText] = useState<string | null>(detailUz);
  const [status, setStatus] = useState<"idle" | "loading" | "failed">(
    defaultOpen && detailUz === null && loadDetail ? "loading" : "idle",
  );
  const parchment = tone === "parchment";

  const load = () => {
    if (!loadDetail) return;
    setStatus("loading");
    loadDetail()
      .then((loaded) => {
        setText(loaded);
        setStatus("idle");
      })
      .catch(() => setStatus("failed"));
  };

  /* Boshidan ochiq bo'lsa, matn ham darrov yuklanadi (holat yuqorida «loading» qilib qo'yilgan) */
  useEffect(() => {
    if (!defaultOpen || detailUz !== null || !loadDetail) return;
    let live = true;
    loadDetail()
      .then((loaded) => {
        if (!live) return;
        setText(loaded);
        setStatus("idle");
      })
      .catch(() => {
        if (live) setStatus("failed");
      });
    return () => {
      live = false;
    };
    // Faqat o'rnatilganda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && text === null && status !== "loading") load();
  };

  return (
    <div>
      {/* Tugma o'ngda turadi, ochilgan matn esa butun kenglikda — shuning uchun
          tekislash tashqarida emas, shu yerda hal qilinadi */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          className={`group/link -mr-1 inline-flex min-h-[44px] items-center gap-2 px-1 font-display text-[11px] font-semibold uppercase tracking-[0.24em] transition-colors ${
            parchment
              ? "text-[#5c4a1e] hover:text-[#2b2415]"
              : "text-zar/90 hover:text-zar-bright"
          }`}
        >
          {open ? t.close : t.open}
          {/* Strelka pastga qaraydi — matn shu yerda ochilishini bildiradi */}
          <span
            aria-hidden
            className={`text-base leading-none transition-transform duration-300 ease-tt ${
              open ? "rotate-180" : "group-hover/link:translate-y-0.5"
            }`}
          >
            ↓
          </span>
        </button>
      </div>

      {open && (
        <div
          className={`tt-reveal mt-1 border-t pt-3 text-sm leading-relaxed ${
            parchment ? "border-[#7a5f1c]/30 text-[#2b2415]" : "border-steel-2 text-dust"
          }`}
        >
          {status === "loading" && <p className="text-xs opacity-70">{t.loading}</p>}
          {status === "failed" && (
            <button type="button" onClick={toggle} className="text-xs underline underline-offset-2">
              {t.failed}
            </button>
          )}
          {/* Bir necha xatboshi bo'lishi mumkin — bo'sh qatorlar bilan ajratiladi */}
          {text !== null &&
            text.split(/\n{2,}/).map((para, i) => (
              <p key={i} className={i > 0 ? "mt-2.5" : undefined}>
                {para}
              </p>
            ))}
          {text !== null && source && (
            <p
              className={`mt-3 border-t pt-2.5 text-xs ${
                parchment ? "border-[#7a5f1c]/25 text-[#5c4a1e]" : "border-steel-2 text-dust/80"
              }`}
            >
              {source}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
