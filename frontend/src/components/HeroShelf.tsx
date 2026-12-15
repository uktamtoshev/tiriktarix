"use client";

import Link from "next/link";
import { useHeroes } from "@/lib/catalog";
import { useCountry } from "@/lib/country";
import { useLang, useT } from "@/lib/lang";
import { heroCard } from "@/lib/heroes.ru";
import HeroMedallion from "@/components/ui/HeroMedallion";

const TXT = {
  uz: { title: "Ajdodlar", all: "Barchasi", aria: "Ajdodlar — surib ko'ring" },
  ru: { title: "Предки", all: "Все", aria: "Предки — листайте" },
  en: { title: "Ancestors", all: "All", aria: "Ancestors — swipe to browse" },
  uk: { title: "Предки", all: "Усі", aria: "Предки — гортайте" },
};

/** Polkada nechta ajdod — qolganlari «Barchasi» orqali. */
const SHELF_SIZE = 12;

/**
 * Bosh sahifada telefon uchun ajdodlar polkasi (M5.2): dumaloq portretlar
 * gorizontal, barmoq bilan suriladi (snap). Bitta bosish — suhbat sahifasi.
 * Kompyuterda yo'q: u yerda «Darvozalar» va to'liq zal bor.
 */
export default function HeroShelf() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const heroes = useHeroes(country).data;
  if (!heroes || heroes.length === 0) return null;
  const shown = heroes.slice(0, SHELF_SIZE);
  return (
    <section aria-label={t.aria} className="md:hidden" data-testid="hero-shelf">
      <div className="mb-3 flex items-baseline justify-between px-4">
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">{t.title}</h2>
        <Link
          href="/qahramonlar"
          className="inline-flex min-h-11 items-center font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar"
        >
          {t.all} →
        </Link>
      </div>
      <ul className="tt-no-scrollbar flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2">
        {shown.map((h) => {
          const name = heroCard(h, lang).name;
          return (
            <li key={h.slug} className="w-20 shrink-0 snap-start">
              <Link href={`/qahramonlar/${h.slug}`} className="flex flex-col items-center gap-1.5 text-center">
                <HeroMedallion emoji={h.portraitEmoji} portraitUrl={h.portraitUrl} alt="" size="sm" />
                <span className="line-clamp-2 text-[11px] leading-tight text-parchment">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
