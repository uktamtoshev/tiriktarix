"use client";

import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { api, HistoricalEvent } from "@/lib/api";
import { NO_ERAS, useEras } from "@/lib/catalog";
import { eraEmoji, formatRange } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import EmptyState from "@/components/ui/EmptyState";
import Badge from "@/components/ui/Badge";
import FilterChip from "@/components/ui/FilterChip";
import { CornerFrame } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import OfflineNotice from "@/components/ui/OfflineNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { countryQuery, useCountry } from "@/lib/country";
import { eraName, eventCard } from "@/lib/content.ru";
import { matchesQuery } from "@/lib/search";

/** Lentaning bir bo'lagi (M6.4). */
const EVENTS_PAGE = 20;

const TXT = {
  ru: {
    overline: "Врата II",
    title: "Лента времени",
    subtitle:
      "От пещеры Селунгур до независимости — важные события в хронологическом порядке. Выбери эпоху, чтобы увидеть только её время.",
    all: "Все",
    empty: "Для этой эпохи событий не найдено.",
    searchPlaceholder: "Название, место или год…",
    searchAria: "Поиск по событиям",
    clear: "Очистить",
    more: (n: number) => `Ещё ${n}`,
    expand: "Подробнее",
    found: (n: number) => `Найдено: ${n}`,
    emptyQuery: (q: string) => `По запросу «${q}» событий не найдено.`,
  },
  en: {
    expand: "Read more",
    more: (n: number) => `${n} more`,
    overline: "Gate II",
    title: "Timeline",
    subtitle:
      "From the Selungur cave to independence — important events in chronological order. Pick an era to see only its time.",
    all: "All",
    empty: "No events found for this era.",
    searchPlaceholder: "Name, place or year…",
    searchAria: "Search events",
    clear: "Clear",
    found: (n: number) => `Found: ${n}`,
    emptyQuery: (q: string) => `No events found for "${q}".`,
  },
  uz: {
    overline: "Darvoza II",
    title: "Vaqt lentasi",
    subtitle:
      "Selungur g'oridan mustaqillikkacha — muhim voqealar xronologik tartibda. Davrni tanlab, faqat o'sha zamonni ko'r.",
    all: "Barchasi",
    empty: "Bu davr uchun voqealar topilmadi.",
    searchPlaceholder: "Voqea nomi, joy yoki yil…",
    searchAria: "Voqealarda qidirish",
    clear: "Tozalash",
    more: (n: number) => `Yana ${n} ta`,
    expand: "Batafsil",
    found: (n: number) => `Topildi: ${n}`,
    emptyQuery: (q: string) => `«${q}» bo'yicha voqea topilmadi.`,
  },
  uk: {
    overline: "Брама II",
    title: "Стрічка часу",
    subtitle:
      "Від печери Селунгур до незалежності — важливі події у хронологічному порядку. Обери епоху, щоб побачити лише її час.",
    all: "Усі",
    empty: "Для цієї епохи подій не знайдено.",
    searchPlaceholder: "Назва, місце або рік…",
    searchAria: "Пошук за подіями",
    clear: "Очистити",
    more: (n: number) => `Ще ${n}`,
    expand: "Детальніше",
    found: (n: number) => `Знайдено: ${n}`,
    emptyQuery: (q: string) => `За запитом «${q}» подій не знайдено.`,
  },
};

/*
  MANZILDAGI ?davr=<kod> NI O'QISH.

  Avval bu yerda `useSearchParams()` turardi va u butun sahifani `Suspense`
  chegarasiga o'rashni talab qilardi. Next.js 16 ning dev rejimida o'sha
  chegara ochilmay qolib, sahifa bo'm-bo'sh ko'rinardi (ishlab chiqarish
  qurilishida esa muammo yo'q edi).

  Endi manzil qatori tashqi do'kon sifatida o'qiladi: serverda va
  gidratatsiya paytida «all» qaytadi, undan keyin — manzildagi haqiqiy
  qiymat. Suspense ham, effekt ichida setState ham kerak emas.
*/
const NO_SUBSCRIBE = () => () => {};

function readEraFromUrl(): string {
  return new URLSearchParams(window.location.search).get("davr") ?? "all";
}

function serverEra(): string {
  return "all";
}

/** ?q=<so'z> — qidiruv maydonining boshlang'ich qiymati (ulashiladigan havola uchun). */
function readQFromUrl(): string {
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

function serverQ(): string {
  return "";
}

export default function EventsPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const urlEra = useSyncExternalStore(NO_SUBSCRIBE, readEraFromUrl, serverEra);
  // Davrlar umumiy keshdan (lib/catalog.tsx)
  const { data: erasData, error: erasError, refresh: refreshEras } = useEras(country);
  const eras = erasData ?? NO_ERAS;
  const [events, setEvents] = useState<HistoricalEvent[]>([]);
  /* Manzil faqat BOSHLANG'ICH qiymatni beradi: bola filtrni bosgach, uning
     tanlovi ustun turadi va manzil uni qaytarib qo'ymaydi. */
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? urlEra;
  // Fon: tanlangan davr manzarasi (lib/backdrop.tsx)
  useBackdropEra(selected === "all" ? null : selected);
  const setSelected = setPicked;
  /* Qidiruv: manzil faqat boshlang'ich qiymat; useDeferredValue — taymersiz «debounce». */
  const urlQ = useSyncExternalStore(NO_SUBSCRIBE, readQFromUrl, serverQ);
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? urlQ;
  const deferred = useDeferredValue(query);
  /* Yuklash holati: natija qaysi (mamlakat, urinish) uchun kelganini eslaydi —
     kalit o'zgarsa status o'zi «loading»ga qaytadi. */
  const [reloadKey, setReloadKey] = useState(0);
  const loadKey = `${country}|${reloadKey}`;
  const [outcome, setOutcome] = useState<{ key: string; ok: boolean; err?: unknown } | null>(null);
  const eventsNow = outcome?.key === loadKey ? outcome : null;
  const status: "loading" | "ready" | "error" =
    erasError || (eventsNow && !eventsNow.ok) ? "error" : eventsNow ? "ready" : "loading";

  useEffect(() => {
    /* Bayroq almashtirilganda IKKALA so'rov ham yo'lda bo'ladi va keyin
       kelgani yutadi — eski katalog yangisining ustiga yozilib qolardi.
       Shuning uchun javob faqat effekt hali tirik bo'lsa qo'llanadi. */
    let live = true;
    const keep =
      <T,>(apply: (v: T) => void) =>
      (v: T) => {
        if (live) apply(v);
      };
    const fail = (err: unknown) => {
      if (live) setOutcome({ key: loadKey, ok: false, err });
    };
    api<HistoricalEvent[]>(`/api/events${countryQuery(country)}`)
      .then(
        keep((v: HistoricalEvent[]) => {
          setEvents(v);
          // Xato allaqachon yozilgan bo'lsa, uni «ready» bilan bosib qo'ymaymiz.
          setOutcome((prev) => (prev?.key === loadKey ? prev : { key: loadKey, ok: true }));
        }),
      )
      .catch(fail);
    return () => {
      live = false;
    };
  }, [country, loadKey]);

  const eraById = useMemo(() => new Map(eras.map((e) => [e.id, e])), [eras]);
  const visible = useMemo(
    () =>
      events.filter(
        (e) =>
          (selected === "all" || eraById.get(e.eraId)?.code === selected) &&
          matchesQuery(
            [
              e.titleUz,
              e.descriptionUz,
              e.locationUz,
              e.titleRu,
              e.descriptionRu,
              e.locationRu,
              String(e.yearFrom),
              e.yearTo ? String(e.yearTo) : null,
            ],
            deferred,
          ),
      ),
    [events, selected, eraById, deferred],
  );
  const searching = deferred.trim() !== "";

  /* Lenta bo'laklab (M6.4): telefonda yuzlab voqea bir yo'la chizilsa sahifa
     o'n minglab piksel bo'lardi. Filtr/qidiruv almashsa — yana boshidan. */
  const pageKey = `${selected}|${deferred}`;
  const [page, setPage] = useState({ key: pageKey, count: EVENTS_PAGE });
  if (page.key !== pageKey) setPage({ key: pageKey, count: EVENTS_PAGE });
  const shownCount = page.key === pageKey ? page.count : EVENTS_PAGE;
  const shown = visible.slice(0, shownCount);
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set());

  return (
    <div className="space-y-12">
      <SectionTitle
        overline={t.overline}
        title={t.title}
        subtitle={t.subtitle}
        transitionName="tt-gate-title"
      />

      {status === "error" && (
        <OfflineNotice
          error={erasError ?? eventsNow?.err}
          onRetry={() => {
            if (erasError) void refreshEras();
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      <div className="space-y-2.5">
        {/* text-base — iOS fokusda sahifani zoom qilmasligi uchun (≥16px) */}
        <div className="relative w-full max-w-xl">
          <input
            type="search"
            value={query}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchAria}
            autoComplete="off"
            className="min-h-[44px] w-full rounded-md border border-zar/25 bg-steel/70 py-2.5 pe-11 ps-4 text-base text-parchment outline-none placeholder:text-dust/60 focus:border-zar/70 sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query !== "" && (
            <button
              type="button"
              onClick={() => setTyped("")}
              aria-label={t.clear}
              className="absolute end-0 top-0 flex h-full min-w-[44px] items-center justify-center text-dust transition-colors hover:text-zar focus-visible:text-zar focus-visible:outline-none"
            >
              <span aria-hidden>✕</span>
            </button>
          )}
        </div>
        {searching && (
          <p className="text-xs text-dust" role="status" aria-live="polite">
            {t.found(visible.length)}
          </p>
        )}
      </div>

      <div className="tt-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <FilterChip active={selected === "all"} onClick={() => setSelected("all")}>
          {t.all}
        </FilterChip>
        {eras.map((era) => (
          <FilterChip
            key={era.code}
            active={selected === era.code}
            onClick={() => setSelected(era.code)}
          >
            {eraEmoji(era.code)} {eraName(era, lang)}
          </FilterChip>
        ))}
      </div>

      {status === "loading" && <SkeletonCards count={4} />}

      {/* Zar vaqt o'qi — voqealar unga osilgan lavhalar kabi */}
      <ol key={selected} className="relative space-y-5 ps-10">
        <span
          aria-hidden
          className="absolute bottom-3 start-[17px] top-3 w-px bg-[linear-gradient(180deg,transparent,rgba(200,162,71,0.55)_5%,rgba(200,162,71,0.55)_95%,transparent)]"
        />
        {shown.map((e, i) => {
          const era = eraById.get(e.eraId);
          const card = eventCard(e, lang);
          return (
            <li
              key={e.id}
              className="tt-reveal tt-plate relative"
              style={{ animationDelay: `${Math.min(i * 45, 500)}ms` }}
            >
              {/* O'qdagi tugun — sakkiz burchakli yulduz */}
              <span aria-hidden className="absolute -start-[30px] top-6 text-zar">
                <svg viewBox="0 0 32 32" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M16 2 L20 12 L30 16 L20 20 L16 30 L12 20 L2 16 L12 12 Z" />
                  <circle cx="16" cy="16" r="3" className="fill-obsidian" />
                </svg>
              </span>

              <Panel className="p-5 transition-colors duration-500 hover:border-zar/45 sm:p-6">
                <CornerFrame />
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-display text-sm font-bold uppercase tracking-[0.14em] text-zar-bright">
                    {formatRange(e.yearFrom, e.yearTo, lang)}
                  </span>
                  {card.location && (
                    <span className="text-xs text-dust">· {card.location}</span>
                  )}
                  {era && (
                    <Badge tone="dust" className="ms-auto">
                      {eraEmoji(era.code)} {eraName(era, lang)}
                    </Badge>
                  )}
                </div>
                <h2 className="mt-3 font-display text-base font-bold uppercase leading-snug tracking-[0.05em] text-marble sm:text-lg">
                  {card.title}
                </h2>
                {/* Telefonda tavsif 3 qator; «Batafsil» — to'liq matn */}
                <p className={`mt-2 text-sm leading-relaxed text-dust ${opened.has(e.id) ? "" : "max-sm:line-clamp-3"}`}>
                  {card.description}
                </p>
                {!opened.has(e.id) && card.description.length > 160 && (
                  <button
                    type="button"
                    onClick={() => setOpened((s) => new Set(s).add(e.id))}
                    className="-mb-2 mt-1 min-h-11 text-xs font-semibold text-zar sm:hidden"
                  >
                    {t.expand} ↓
                  </button>
                )}
              </Panel>
            </li>
          );
        })}
      </ol>

      {visible.length > shownCount && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setPage((p) => ({ ...p, count: p.count + EVENTS_PAGE }))}
            className="min-h-11 rounded-md border border-zar/40 px-6 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-zar transition-colors hover:border-zar/80"
          >
            {t.more(Math.min(EVENTS_PAGE, visible.length - shownCount))}
          </button>
        </div>
      )}

      {visible.length === 0 && status === "ready" && (
        searching ? (
          <EmptyState kind="search" title={t.emptyQuery(deferred.trim())} />
        ) : (
          <EmptyState hint={t.empty} />
        )
      )}
    </div>
  );
}
