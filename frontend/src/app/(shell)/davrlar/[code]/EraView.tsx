"use client";

/**
 * Davr sahifasi — qahramon sahifasining aynan shu tuzilishi: shapka, matn,
 * manbalar. Matn bazadan (`eras.biography_uz`, V36) keladi.
 *
 * HOZIRGI HOLAT. Davrlar uchun material hali yig'ilmagan, shuning uchun
 * sahifa qisqa: shapka va davr tavsifi ko'rinadi, tarjimai hol o'rnida esa
 * ochiq yozuv turadi. Sahifa buzilmaydi — matn qo'shilishi bilan o'zi
 * to'ladi, kodni o'zgartirish shart emas.
 */

import Link from "next/link";
import { useEffect } from "react";
import { rememberLastEra } from "@/lib/api";
import { NO_ERAS, useEras, useHeroes } from "@/lib/catalog";
import EraPath from "@/components/EraPath";
import { eraEmoji, formatRange, formatYear } from "@/lib/eras";
import YearDrum from "@/components/YearDrum";
import HeroMedallion from "@/components/ui/HeroMedallion";
import { heroName } from "@/lib/heroes.ru";
import { useBackdropEra } from "@/lib/backdrop";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import SectionTitle from "@/components/ui/SectionTitle";
import { useLang, useT, useUz } from "@/lib/lang";
import { DEFAULT_COUNTRY, useCountry } from "@/lib/country";
import type { Era } from "@/lib/api";
import { eraDescription, eraName } from "@/lib/content.ru";
import { safeHref } from "@/lib/safeHref";

const TXT = {
  ru: {
    loading: "Загрузка…",
    heroesLabel: "Предки этой эпохи",
    notFound: "Эпоха не найдена.",
    backToEvents: "События эпохи",
    overline: "Об эпохе",
    empty: "Развёрнутый текст для этой эпохи ещё не собран.",
    sources: "Использованная литература",
    unverified: "Текст проходит проверку методиста.",
    microOverline: "3 минуты",
    microTitle: "Короткий урок: 5 карточек и 3 вопроса",
    microStart: "Начать микро-урок",
  },
  en: {
    loading: "Loading…",
    heroesLabel: "Ancestors of this era",
    notFound: "The era was not found.",
    backToEvents: "Events of the era",
    overline: "About the era",
    empty: "A detailed text for this era has not been compiled yet.",
    sources: "Literature used",
    unverified: "The text is being checked by the methodologist.",
    microOverline: "3 minutes",
    microTitle: "A short lesson: 5 cards and 3 questions",
    microStart: "Start the micro-lesson",
  },
  uz: {
    loading: "Yuklanmoqda…",
    heroesLabel: "Shu davr ajdodlari",
    notFound: "Davr topilmadi.",
    backToEvents: "Davr voqealari",
    overline: "Davr haqida",
    empty: "Bu davr uchun kengaytirilgan matn hali yig'ilmagan.",
    sources: "Foydalanilgan adabiyotlar",
    unverified: "Matn metodist tekshiruvidan o'tmoqda.",
    microOverline: "3 daqiqa",
    microTitle: "Qisqa dars: 5 karta va 3 savol",
    microStart: "Mikro-dars boshlash",
  },
  uk: {
    loading: "Завантаження…",
    heroesLabel: "Предки цієї епохи",
    notFound: "Епоху не знайдено.",
    backToEvents: "Події епохи",
    overline: "Про епоху",
    empty: "Розгорнутий текст для цієї епохи ще не зібрано.",
    sources: "Використана література",
    unverified: "Текст проходить перевірку методиста.",
    microOverline: "3 хвилини",
    microTitle: "Короткий урок: 5 карток і 3 питання",
    microStart: "Почати мікро-урок",
  },
};

type Source = { n: number; title: string; url: string; note: string };

function parseSections(text: string) {
  return text
    .split(/^## /m)
    .map((c) => c.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [heading, ...rest] = chunk.split("\n");
      const body = rest.join("\n").trim();
      const refs = [...body.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
      return {
        heading: heading.trim(),
        body: body.replace(/\s*\[\d+\]/g, "").trim(),
        refs: [...new Set(refs)],
      };
    });
}

/**
 * `initialEra` — serverda olingan davr (o'zbek katalogi, page.tsx). U HTML ga
 * darhol yoziladi: telefonda LCP — davr tavsifi, endi u JS va `/api/eras`
 * so'rovini kutmaydi. Serverda topilmasa — `null`, sahifa avvalgidek
 * klientda yuklanadi.
 */
export default function EraView({ code, initialEra }: { code: string; initialEra: Era | null }) {
  const t = useT(TXT);
  // `script` ham hook'dan: sahifa serverda chiziladi, gidratatsiyada esa hook serverdagi
  // yozuvni (lotin) qaytaradi. Hook'siz yordamchilar (eraName, formatYear) o'zi
  // localStorage ni o'qib, kirillda React #418 (matn mos kelmadi) berardi.
  const { lang, script } = useLang();
  // Bazadan kelgan o'zbekcha matn — tanlangan yozuvda (kirill/yangi lotin)
  const uz = useUz();
  const db = (text: string) => (lang === "uz" ? uz(text) : text);
  const { country } = useCountry();
  // Davrlar umumiy keshdan (lib/catalog.tsx). Xato bo'lsa — bo'sh ro'yxat («topilmadi» matni)
  const { data: erasData, error: erasError } = useEras(country);
  const eras = erasData ?? (erasError ? NO_ERAS : null);
  // Server faqat o'zbek katalogini biladi: boshqa tarix tanlangan bo'lsa server davri ishlatilmaydi.
  // Keshdagi ro'yxat kelgach — u ustun (yangiroq bo'lishi mumkin).
  const serverEra = country === DEFAULT_COUNTRY && initialEra?.code === code ? initialEra : null;
  const { data: heroesData, error: heroesError } = useHeroes(country);
  // Fon: shu davrning manzarasi (lib/backdrop.tsx)
  useBackdropEra(code);

  // «Bugun» blokidagi Mikro-dars shu davrga olib boradi
  useEffect(() => {
    rememberLastEra(code);
  }, [code]);

  if (!eras && !serverEra) {
    // Ekran balandligida: davr kelganda futer pastga «sakramasin» (CLS)
    return (
      <div role="status" className="min-h-[100dvh]">
        <p className="py-20 text-center font-display text-sm uppercase tracking-[0.3em] text-dust">
          {t.loading}
        </p>
      </div>
    );
  }

  const era = eras?.find((e) => e.code === code) ?? serverEra;
  if (!era) {
    return <p className="py-20 text-center text-sm text-dust">{t.notFound}</p>;
  }

  let sources: Source[] = [];
  try {
    sources = era.biographySources ? (JSON.parse(era.biographySources) as Source[]) : [];
  } catch {
    sources = [];
  }
  const sections = era.biographyUz ? parseSections(era.biographyUz) : [];
  const eraHeroes = (heroesData ?? []).filter((h) => h.eraId === era.id);

  return (
    <div className="space-y-8">
      <Link
        href={`/voqealar?davr=${era.code}`}
        className="inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
      >
        <span aria-hidden>←</span> {t.backToEvents}
      </Link>

      <Panel corners girih className="p-7 text-center sm:p-9">
        <p aria-hidden className="text-5xl">
          {eraEmoji(era.code)}
        </p>
        <h1 className="mt-4 font-display text-2xl font-bold uppercase leading-tight tracking-[0.06em] text-marble sm:text-3xl">
          {db(eraName(era, lang, script))}
        </h1>
        {era.yearFrom !== null && (
          <Badge tone="dust" className="mt-4">
            {/* W5.2: yillar barabandek aylanib to'xtaydi. Tugash yili yo'q — davr davom etmoqda */}
            <YearDrum
              text={
                era.yearTo === null
                  ? `${formatYear(era.yearFrom, lang, undefined, script)} — ${formatYear(null, lang, undefined, script)}`
                  : formatRange(era.yearFrom, era.yearTo, lang, script)
              }
            />
          </Badge>
        )}
        <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-dust">
          {db(eraDescription(era, lang, script))}
        </p>
        {/* W5.2: davr ajdodlari saf tortib chiqadi. Joy oldindan band — ro'yxat kechiksa ham sakrash yo'q */}
        {((heroesData === undefined && !heroesError) || eraHeroes.length > 0) && (
          /* Bitta qator, balandligi qat'iy (h-16): medalyonlar bir-biriga kirib turadi,
             telefonda 5 tadan ortig'i yashirin — o'ralib ikkinchi qatorga tushmaydi */
          <ul
            aria-label={t.heroesLabel}
            className="mt-6 flex h-16 flex-nowrap items-center justify-center max-sm:[&>li:nth-child(n+6)]:hidden"
          >
            {eraHeroes.slice(0, 8).map((h, i) => (
              <li
                key={h.slug}
                className="tt-march relative -ms-4 first:ms-0 hover:z-10"
                style={{ animationDelay: `${Math.min(i * 80, 560)}ms` }}
              >
                <Link
                  href={`/qahramonlar/${encodeURIComponent(h.slug)}`}
                  className="inline-grid rounded-full outline-offset-4 transition-transform hover:-translate-y-0.5"
                  title={db(heroName(h, lang))}
                >
                  <HeroMedallion emoji={h.portraitEmoji} portraitUrl={h.portraitUrl} alt={db(heroName(h, lang))} size="sm" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel corners className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-[12rem] flex-1">
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.34em] text-zar/90">
            {t.microOverline}
          </p>
          <p className="mt-1.5 text-sm font-semibold text-parchment sm:text-base">{t.microTitle}</p>
        </div>
        <ButtonLink
          href={`/mikro-dars/era/${encodeURIComponent(era.code)}`}
          variant="zar"
          size="md"
          className="min-h-[44px]"
        >
          {t.microStart}
        </ButtonLink>
      </Panel>

      <EraPath eraCode={era.code} heroes={heroesData ? eraHeroes : null} />

      <SectionTitle overline={t.overline} title={db(eraName(era, lang, script))} />

      {sections.length > 0 ? (
        <div className="space-y-4">
          {sections.map((s, i) => (
            <article
              key={s.heading}
              className="tt-parchment-surface tt-reveal p-5 sm:p-7"
              style={{ animationDelay: `${Math.min(i * 45, 300)}ms` }}
            >
              <h2 className="font-display text-base font-bold uppercase leading-snug tracking-[0.06em] text-[#3a2f14]">
                {s.heading}
              </h2>
              {s.body.split(/\n{2,}/).map((p, j) => (
                <p key={j} className="mt-3 text-[15px] leading-relaxed text-[#2b2415]">
                  {p}
                </p>
              ))}
              {s.refs.length > 0 && (
                <p className="mt-4 border-t border-[#7a5f1c]/30 pt-3 text-xs text-[#5c4a1e]">
                  {s.refs
                    .map((n) => sources.find((x) => x.n === n)?.title ?? `[${n}]`)
                    .join("; ")}
                </p>
              )}
            </article>
          ))}
        </div>
      ) : (
        <Panel tone="hollow" className="p-6 text-center">
          <p className="text-sm text-dust">{t.empty}</p>
        </Panel>
      )}

      {sources.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.2em] text-zar/90">
            {t.sources}
          </h2>
          <ol className="space-y-2.5">
            {sources.map((s) => (
              <li key={s.n} className="text-xs leading-relaxed text-dust">
                <span className="text-zar/80">[{s.n}]</span>{" "}
                {s.url ? (
                  <a
                    href={safeHref(s.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-marble"
                  >
                    {s.title}
                  </a>
                ) : (
                  s.title
                )}
                {s.note && <span className="text-dust/75"> — {s.note}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {sections.length > 0 && !era.biographyVerified && (
        <p className="border-t border-steel-2 pt-4 text-[11px] leading-relaxed text-dust/80">
          {t.unverified}
        </p>
      )}
    </div>
  );
}
