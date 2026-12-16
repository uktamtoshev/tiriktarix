"use client";

import Link from "next/link";
import { MouseEvent, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { heroYears } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import { fetchProgressSummary, Hero, HeroProgress, ProgressSummary } from "@/lib/api";
import { NO_ERAS, NO_HEROES, useEras, useHeroes } from "@/lib/catalog";
import SectionTitle from "@/components/ui/SectionTitle";
import { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { HeroProgressDots } from "@/components/ui/ProgressMarks";
import FilterChip from "@/components/ui/FilterChip";
import BottomSheet from "@/components/ui/BottomSheet";
import HeroMedallion, { MedallionAccent, portraitAlt, PortraitCaption } from "@/components/ui/HeroMedallion";
import { CornerFrame } from "@/components/ui/Ornament";
import { Lang, useLang, useT } from "@/lib/lang";
import OfflineNotice from "@/components/ui/OfflineNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { COUNTRY_EMPTY, useCountry } from "@/lib/country";
import { heroCard, portraitCaption } from "@/lib/heroes.ru";
import { eraName } from "@/lib/content.ru";
import { canUseViewTransition, useViewTransitionRouter } from "@/lib/viewTransition";
import { HERO_MORPH_CLASS, HERO_MORPH_TTL_MS, heroMorphName, markHeroMorph } from "@/lib/heroMorph";

const TXT = {
  ru: {
    overline: "Врата I",
    title: "Зал предков",
    subtitle:
      "Выбери предка и задай ему вопрос. Он отвечает только на основе карточек фактов, проверенных методистом-историком, — а если ответа в карточке нет, скажет об этом прямо.",
    all: "Все",
    searchPlaceholder: "Искать предка по имени…",
    searchAria: "Поиск предка",
    empty: "Никого не нашлось. Измени фильтр или поисковый запрос.",
    startChat: "Начать беседу",
    greatSection: "Великие предки",
    allSection: "Все предки",
    greatBadge: "Великий",
    sortAria: "Порядок списка",
    close: "Закрыть",
    sortFame: "По известности",
    sortEra: "По эпохе",
    sortAlpha: "По алфавиту",
    showMore: "Показать ещё",
    ruleTitle: "Правило достоверности.",
    ruleA: "Предок не знает событий, случившихся после его смерти; если ответа в карточке нет, он отвечает",
    ruleQuote1: "«Об этом история молчит»",
    ruleB: ", а на вопрос не по теме говорит",
    ruleQuote2: "«Пожалуйста, спроси обо мне»",
    ruleEnd: ".",
    album: "📖 Альбом предков",
  },
  en: {
    close: "Close",
    overline: "Gate I",
    title: "Hall of Ancestors",
    subtitle:
      "Pick an ancestor and ask a question. They answer only on the basis of fact cards checked by a history methodologist — and if the card has no answer, they say so plainly.",
    all: "All",
    searchPlaceholder: "Search an ancestor by name…",
    searchAria: "Search for an ancestor",
    empty: "No one was found. Change the filter or the search query.",
    startChat: "Start a chat",
    greatSection: "Great ancestors",
    allSection: "All ancestors",
    greatBadge: "Great",
    sortAria: "List order",
    sortFame: "By fame",
    sortEra: "By era",
    sortAlpha: "Alphabetically",
    showMore: "Show more",
    ruleTitle: "The rule of reliability.",
    ruleA: "An ancestor does not know events that happened after their death; if the card has no answer, they reply",
    ruleQuote1: "\"History is silent about this\"",
    ruleB: ", and to an off-topic question they say",
    ruleQuote2: "\"Please ask about me\"",
    ruleEnd: ".",
    album: "📖 Album of ancestors",
  },
  uz: {
    overline: "Darvoza I",
    title: "Ajdodlar zali",
    subtitle:
      "Ajdodni tanla va unga savol ber. U faqat tarixchi-metodist tasdiqlagan fakt kartochkalari asosida javob beradi — kartochkada javob bo'lmasa, buni ochiq aytadi.",
    all: "Barchasi",
    searchPlaceholder: "Ajdodni ismi bo'yicha qidir…",
    searchAria: "Ajdodni qidirish",
    empty: "Hech kim topilmadi. Filtrni yoki qidiruv so'zini o'zgartirib ko'r.",
    startChat: "Suhbatni boshlash",
    greatSection: "Buyuk ajdodlar",
    allSection: "Barcha ajdodlar",
    greatBadge: "Buyuk",
    sortAria: "Ro'yxat tartibi",
    close: "Yopish",
    sortFame: "Mashhurlik bo'yicha",
    sortEra: "Davr bo'yicha",
    sortAlpha: "Alifbo bo'yicha",
    showMore: "Ko'proq ko'rsatish",
    ruleTitle: "Ishonchlilik qoidasi.",
    ruleA: "Ajdod o'z vafot yilidan keyingi voqealarni bilmaydi, kartochkada javob bo'lmasa",
    ruleQuote1: "«Bu haqda tarix sukut saqlaydi»",
    ruleB: "deb javob beradi, mavzudan tashqari savolga esa",
    ruleQuote2: "«Iltimos, men haqimda savol ber»",
    ruleEnd: "deydi.",
    album: "📖 Ajdodlar albomi",
  },
  uk: {
    overline: "Брама I",
    title: "Зала предків",
    subtitle:
      "Обери предка і постав йому питання. Він відповідає лише на основі карток фактів, перевірених методистом-істориком, — а якщо відповіді в картці немає, скаже про це прямо.",
    all: "Усі",
    searchPlaceholder: "Шукати предка за іменем…",
    searchAria: "Пошук предка",
    empty: "Нікого не знайдено. Зміни фільтр або пошуковий запит.",
    startChat: "Почати бесіду",
    greatSection: "Великі предки",
    allSection: "Усі предки",
    greatBadge: "Великий",
    sortAria: "Порядок списку",
    close: "Закрити",
    sortFame: "За відомістю",
    sortEra: "За епохою",
    sortAlpha: "За алфавітом",
    showMore: "Показати ще",
    ruleTitle: "Правило достовірності.",
    ruleA: "Предок не знає подій, що сталися після його смерті; якщо відповіді в картці немає, він відповідає",
    ruleQuote1: "«Про це історія мовчить»",
    ruleB: ", а на питання не по темі каже",
    ruleQuote2: "«Будь ласка, запитай про мене»",
    ruleEnd: ".",
    album: "📖 Альбом предків",
  },
};

const ACCENT_TEXT: Record<MedallionAccent, string> = {
  zar: "text-zar",
  feruza: "text-feruza-bright",
  nil: "text-[#9fb8e0]",
  qon: "text-[#e0a094]",
};

const ACCENT_BORDER: Record<MedallionAccent, string> = {
  zar: "group-hover:border-zar/70",
  feruza: "group-hover:border-feruza/70",
  nil: "group-hover:border-nil/80",
  qon: "group-hover:border-qon/70",
};

/**
 * Medalyon rangi bazadan keladi (V102). Ilgari bu jadval shu yerda va
 * suhbat sahifasida so'zma-so'z takrorlanardi.
 */
function accentOf(hero: { accent: MedallionAccent | null }): MedallionAccent {
  return hero.accent ?? "zar";
}

/**
 * Ro'yxat tartibi (V311). «Mashhurlik» — server bergan buyuklik tartibi
 * (S→C, ball, alifbo); «davr» — tug'ilgan yil bo'yicha xronologiya;
 * «alifbo» — ko'rsatilayotgan ism bo'yicha.
 */
type SortMode = "fame" | "davr" | "alifbo";
const SORT_MODES: readonly SortMode[] = ["fame", "davr", "alifbo"];

/** Bir bosishda shuncha karta qo'shiladi — 120 ta kartani birdan chizmaymiz. */
const TAIL_PAGE = 24;

/*
  Davr filtri manzildan: /qahramonlar?davr=<kod> (test natijasidagi «Ajdod
  bilan gaplash» tugmasi). useSearchParams() o'rniga manzil tashqi do'kon
  sifatida o'qiladi — sabab voqealar/page.tsx da; serverda va gidratatsiyada
  null qaytadi.
*/
const NO_SUBSCRIBE = () => () => {};

function readEraFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get("davr");
}

function serverEra(): string | null {
  return null;
}

export default function HeroesPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  // Ajdodlar va davrlar umumiy keshdan (lib/catalog.tsx)
  const { data: heroesData, error: heroesError, refresh: refreshHeroes } = useHeroes(country);
  const heroes = heroesData ?? NO_HEROES;
  /* Yuklash holati: natija qaysi (mamlakat, urinish) uchun kelganini eslaydi —
     kalit o'zgarsa status o'zi «loading»ga qaytadi. Shu sabab «Hech kim topilmadi»
     javobdan oldin ko'rinmaydi. */
  const status: "loading" | "ready" | "error" = heroesData ? "ready" : heroesError ? "error" : "loading";
  /* Ajdod medalyonlaridagi nuqtalar. null — javob hali kelmagan yoki xato:
     u holda nuqtalar chizilmaydi, zal oldingidek ishlayveradi. */
  const [progress, setProgress] = useState<ProgressSummary | null>(null);
  /* Zal katta bo'lib ketdi (120+ ajdod) — davr filtri va qidiruvsiz kerakli
     ajdodni topish qiyin. null — barcha davrlar. */
  const urlEra = useSyncExternalStore(NO_SUBSCRIBE, readEraFromUrl, serverEra);
  /* undefined — bola chipga hali tegmagan: filtr manzildagi davrdan olinadi.
     Chipni bosgach (null yoki id) uning tanlovi manzildan ustun turadi. */
  const [pickedEra, setPickedEra] = useState<number | null | undefined>(undefined);
  // Davrlar paneli yiqilsa ham zal ishlayveradi — filtrlar shunchaki chiqmaydi
  const eras = useEras(country).data ?? NO_ERAS;
  const eraFilter: number | null =
    pickedEra !== undefined
      ? pickedEra
      : urlEra
        ? (eras.find((e) => e.code === urlEra)?.id ?? null)
        : null;
  const setEraFilter = setPickedEra;
  const [query, setQuery] = useState("");
  const [sortMode, setSortMode] = useState<SortMode>("fame");
  const [sortOpen, setSortOpen] = useState(false);
  const SORT_LABEL: Record<SortMode, string> = { fame: t.sortFame, davr: t.sortEra, alifbo: t.sortAlpha };
  // Fon: tanlangan davr manzarasi (lib/backdrop.tsx)
  useBackdropEra(eraFilter === null ? null : (eras.find((e) => e.id === eraFilter)?.code ?? null));

  /*
    Filtr/tartib almashganda sahifalash boshidan — eski «dum» qolib ketmasin.
    Qaror RENDER vaqtida (kutubxona sahifasidagi kabi): kalit o'zgargan bo'lsa
    hisoblagich shu renderdayoq boshiga qaytadi, effekt ichida setState yo'q.
  */
  const pagingKey = `${eraFilter}|${query}|${sortMode}|${country}`;
  const [tail, setTail] = useState({ key: pagingKey, count: TAIL_PAGE });
  if (tail.key !== pagingKey) setTail({ key: pagingKey, count: TAIL_PAGE });
  const tailCount = tail.key === pagingKey ? tail.count : TAIL_PAGE;

  useEffect(() => {
    let live = true;
    fetchProgressSummary()
      .then((p) => {
        if (live) setProgress(p);
      })
      .catch(() => {
        if (live) setProgress(null);
      });
    return () => {
      live = false;
    };
  }, []);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = heroes.filter((h) => {
      if (eraFilter !== null && h.eraId !== eraFilter) return false;
      const card = heroCard(h, lang);
      if (q && !`${h.nameUz} ${h.titleUz} ${card.name} ${card.title}`.toLowerCase().includes(q))
        return false;
      return true;
    });
    // «Mashhurlik» — server tartibi o'zi; qolgan ikkitasi shu yerda saralanadi.
    if (sortMode === "davr") {
      return [...filtered].sort((a, b) => {
        const ay = a.birthYear ?? a.deathYear ?? 99_999;
        const by = b.birthYear ?? b.deathYear ?? 99_999;
        if (ay !== by) return ay - by;
        return heroCard(a, lang).name.localeCompare(heroCard(b, lang).name);
      });
    }
    if (sortMode === "alifbo") {
      return [...filtered].sort((a, b) =>
        heroCard(a, lang).name.localeCompare(heroCard(b, lang).name),
      );
    }
    return filtered;
  }, [heroes, eraFilter, query, lang, sortMode]);

  /* «Buyuk ajdodlar» bo'limi faqat asosiy ko'rinishda: filtr yo qidiruv
     yoqilganda bola aynan nimanidir izlayapti — bo'laklamay, bitta ro'yxat. */
  const sectioned = sortMode === "fame" && eraFilter === null && query.trim() === "";
  const great = sectioned ? visible.filter((h) => h.fameTier === "S") : [];
  const rest = sectioned ? visible.filter((h) => h.fameTier !== "S") : visible;
  const restShown = rest.slice(0, tailCount);

  return (
    <div className="space-y-14">
      <div className="space-y-5">
        <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} transitionName="tt-gate-title" />
        {/* Ajdodlar albomiga kirish (B48): kartalarni yig'ish shu zaldagi suhbatlardan boshlanadi */}
        <div className="flex justify-center">
          <ButtonLink href="/albom" variant="ghost" size="sm" className="min-h-[44px]">
            {t.album}
          </ButtonLink>
        </div>
      </div>

      {/* ================== Davr filtri va qidiruv ================== */}
      <div className="space-y-4">
        <div className="tt-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <FilterChip active={eraFilter === null} onClick={() => setEraFilter(null)}>
            {t.all}
          </FilterChip>
          {eras.map((e) => (
            <FilterChip
              key={e.id}
              active={eraFilter === e.id}
              onClick={() => setEraFilter(eraFilter === e.id ? null : e.id)}
            >
              {eraName(e, lang)}
            </FilterChip>
          ))}
        </div>
        <div className="flex gap-2">
          <input
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchAria}
            className="min-h-11 w-full min-w-0 max-w-md rounded-md border border-zar/25 bg-steel/70 px-4 py-2.5 text-sm text-parchment outline-none transition-colors placeholder:text-dust/60 focus:border-zar/70"
          />
          {/* Telefonda (M6.2) tartib — pastdan chiquvchi varaqda: uchinchi qator filtr joy olmasin */}
          <button
            type="button"
            onClick={() => setSortOpen(true)}
            aria-haspopup="dialog"
            aria-label={`${t.sortAria}: ${SORT_LABEL[sortMode]}`}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-zar/30 bg-steel/60 px-3 text-xs font-semibold text-zar sm:hidden"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M4 7h11M4 12h7M4 17h4M17 5v14m0 0-3-3m3 3 3-3" />
            </svg>
            {sortMode !== "fame" && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-zar" />}
          </button>
        </div>
        <BottomSheet open={sortOpen} onClose={() => setSortOpen(false)} title={t.sortAria} closeLabel={t.close}>
          <div role="radiogroup" aria-label={t.sortAria} className="grid gap-2">
            {SORT_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={sortMode === mode}
                onClick={() => {
                  setSortMode(mode);
                  setSortOpen(false);
                }}
                className={`flex min-h-12 items-center justify-between rounded-sm border px-4 text-sm font-medium ${
                  sortMode === mode ? "border-zar/60 bg-zar/12 text-zar-bright" : "border-steel-2 bg-steel/50 text-parchment"
                }`}
              >
                {SORT_LABEL[mode]}
                {sortMode === mode && <span aria-hidden>✓</span>}
              </button>
            ))}
          </div>
        </BottomSheet>
        <div role="group" aria-label={t.sortAria} className="flex flex-wrap gap-2 max-sm:hidden">
          {(
            [
              ["fame", t.sortFame],
              ["davr", t.sortEra],
              ["alifbo", t.sortAlpha],
            ] as const
          ).map(([mode, label]) => (
            <FilterChip key={mode} active={sortMode === mode} onClick={() => setSortMode(mode)}>
              {label}
            </FilterChip>
          ))}
        </div>
      </div>

      {status === "error" && (
        <OfflineNotice error={heroesError} onRetry={() => void refreshHeroes()} />
      )}

      {status === "loading" && <SkeletonCards />}

      {/* Tanlangan tarix hali bo'sh — bu xato emas, buni aytib qo'yamiz */}
      {status === "ready" && heroes.length === 0 && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="font-display text-sm uppercase tracking-[0.2em] text-marble">
            {COUNTRY_EMPTY[lang].title}
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-dust">
            {COUNTRY_EMPTY[lang].hint}
          </p>
        </Panel>
      )}

      {/* Filtr hech narsa qoldirmasa — jim qolmaymiz */}
      {status === "ready" && visible.length === 0 && heroes.length > 0 && (
        <Panel tone="hollow" className="p-6 text-center">
          <p className="text-sm text-dust">{t.empty}</p>
        </Panel>
      )}

      {/* ============ Buyuk ajdodlar (S) — kattaroq kartalar ============ */}
      {sectioned && great.length > 0 && (
        <section className="space-y-6">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-zar/90">
            {t.greatSection}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-6">
            {great.map((h, i) => (
              <HeroCard key={h.slug} hero={h} index={i} lang={lang}
                startChat={t.startChat} greatBadge={t.greatBadge}
                progress={progress ? (progress.heroes[h.slug] ?? null) : undefined} />
            ))}
          </div>
        </section>
      )}

      {/* ============ Barcha ajdodlar (yoki filtr natijasi) ============ */}
      <section className="space-y-6">
        {sectioned && restShown.length > 0 && (
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.3em] text-dust">
            {t.allSection}
          </h2>
        )}
        <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
          {restShown.map((h, i) => (
            <HeroCard key={h.slug} hero={h} index={i} lang={lang}
              startChat={t.startChat} greatBadge={t.greatBadge}
              progress={progress ? (progress.heroes[h.slug] ?? null) : undefined} />
          ))}
        </div>
        {rest.length > tailCount && (
          <div className="text-center">
            <button
              onClick={() => setTail((s) => ({ ...s, count: s.count + TAIL_PAGE }))}
              className="min-h-11 rounded-md border border-zar/40 px-6 py-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar transition-colors hover:border-zar/80 hover:text-zar-bright"
            >
              {t.showMore} · {rest.length - tailCount}
            </button>
          </div>
        )}
      </section>

      <Panel tone="hollow" className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <span aria-hidden className="text-zar">
            <svg viewBox="0 0 48 48" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.3">
              <path d="M24 4 L42 11 v13 c0 11-9 18-18 20 C15 42 6 35 6 24 V11 Z" />
              <path d="M24 17 v10 M24 32 v.5" strokeOpacity="0.8" />
            </svg>
          </span>
          <p className="text-sm leading-relaxed text-dust">
            <span className="font-semibold text-marble">{t.ruleTitle}</span> {t.ruleA}{" "}
            <span className="text-zar/90">{t.ruleQuote1}</span> {t.ruleB}{" "}
            <span className="text-zar/90">{t.ruleQuote2}</span> {t.ruleEnd}
          </p>
        </div>
      </Panel>
    </div>
  );
}

/**
 * Zaldagi bitta karta. Ilgari JSX ro'yxat ichida yotardi; endi ikki bo'lim
 * («Buyuk» va «Barcha») bir xil kartani ishlatadi. S darajali ajdodda
 * «Buyuk» belgisi turadi — bola nega bu ajdod tepada ekanini ko'radi.
 */
function HeroCard({
  hero: h,
  index: i,
  lang,
  startChat,
  greatBadge,
  progress,
}: {
  hero: Hero;
  index: number;
  lang: Lang;
  startChat: string;
  greatBadge: string;
  /** undefined — progress hali yuklanmagan (nuqtalar chizilmaydi); null — ajdod bo'yicha ma'lumot yo'q. */
  progress?: HeroProgress | null;
}) {
  const accent = accentOf(h);
  const card = heroCard(h, lang);
  const go = useViewTransitionRouter();

  /* W3.2: portret suhbatga «uchib» o'tadi. Yangi oyna, o'ng tugma yoki
     API yo'q bo'lsa — oddiy havola. */
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!canUseViewTransition()) return;
    const portrait = e.currentTarget.querySelector<HTMLElement>("[data-hero-portrait]");
    if (!portrait) return;
    e.preventDefault();
    // Nom faqat bosilgan medalyonda — zalda 120 ta doimiy nom bo'lmaydi
    portrait.style.viewTransitionName = heroMorphName(h.slug);
    portrait.style.setProperty("view-transition-class", HERO_MORPH_CLASS);
    markHeroMorph(h.slug);
    go(`/qahramonlar/${h.slug}`);
    window.setTimeout(() => {
      portrait.style.viewTransitionName = "";
      portrait.style.removeProperty("view-transition-class");
    }, HERO_MORPH_TTL_MS);
  }

  return (
    <Link
      href={`/qahramonlar/${h.slug}`}
      onClick={onClick}
      className="tt-reveal group block"
      /* Kechikish chegaralangan: 60+ kartada oxirgilari 7 soniya kutib
         qolardi. Birinchi qator "to'lqin" bo'lib chiqadi, qolganlari darhol. */
      style={{ animationDelay: `${Math.min(i * 110, 880)}ms` }}
    >
      <article
        className={`tt-steel-surface tt-sweep relative flex h-full flex-col items-center overflow-hidden rounded-lg border border-zar/25 px-2.5 pb-4 pt-5 text-center sm:px-6 sm:pb-7 sm:pt-10 transition-all duration-500 ease-tt group-hover:-translate-y-1.5 ${ACCENT_BORDER[accent]}`}
        style={{ boxShadow: "var(--tt-shadow-niche), var(--tt-inset-gleam)" }}
      >
        <CornerFrame />

        {h.fameTier === "S" && (
          <span className="absolute right-4 top-4 z-10 rounded-sm max-sm:hidden border border-zar/50 bg-zar/15 px-2 py-0.5 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar-bright">
            {greatBadge}
          </span>
        )}

        {/* Tosh nisha — portret ravog'i */}
        <svg
          aria-hidden
          viewBox="0 0 200 260"
          preserveAspectRatio="xMidYMin meet"
          className={`pointer-events-none absolute left-1/2 top-2 h-32 w-32 -translate-x-1/2 sm:top-4 sm:h-56 sm:w-56 opacity-20 transition-opacity duration-700 group-hover:opacity-40 ${ACCENT_TEXT[accent]}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        >
          <path d="M28 260 V104 A72 72 0 0 1 172 104 V260" />
          <path d="M48 260 V108 A52 52 0 0 1 152 108 V260" strokeOpacity="0.55" />
          <path d="M100 30 v-16 M88 20 h24" strokeOpacity="0.6" />
        </svg>

        <div className="relative z-10 flex flex-1 flex-col items-center">
          <HeroMedallion
            emoji={h.portraitEmoji}
            portraitUrl={h.portraitUrl}
            alt={portraitAlt(card.name, h.portraitKind, lang)}
            size="card"
            accent={accent}
            className="transition-transform duration-500 ease-tt group-hover:scale-105"
          />
          <PortraitCaption
            kind={h.portraitKind}
            caption={portraitCaption(h, lang)}
            className="mt-3 max-sm:hidden"
          />
          {progress !== undefined && <HeroProgressDots entry={progress} />}

          <h2 className="mt-3 font-display text-sm font-bold uppercase leading-tight tracking-[0.04em] text-marble sm:mt-6 sm:text-xl sm:tracking-[0.08em]">
            {card.name}
          </h2>
          <p
            className={`mt-1 line-clamp-2 font-quote text-sm italic leading-snug sm:mt-1.5 sm:line-clamp-none sm:text-lg ${ACCENT_TEXT[accent]}`}
          >
            {card.title}
          </p>

          {heroYears(h.birthYear, h.deathYear, lang) && (
            <Badge tone="dust" className="mt-2 sm:mt-4">
              {heroYears(h.birthYear, h.deathYear, lang)}
            </Badge>
          )}

          <p className="mt-5 text-sm leading-relaxed text-dust max-sm:hidden">{card.bio}</p>

          <span
            className={`mt-auto flex items-center gap-2 pt-7 text-[11px] max-sm:hidden font-semibold uppercase tracking-[0.28em] opacity-60 transition-all duration-500 ease-tt group-hover:gap-3.5 group-hover:opacity-100 ${ACCENT_TEXT[accent]}`}
          >
            {startChat}
            <span aria-hidden className="text-base leading-none">
              →
            </span>
          </span>
        </div>
      </article>
    </Link>
  );
}
