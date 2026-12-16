"use client";

import Image from "next/image";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  useRef,
  useSyncExternalStore,
} from "react";
import { api, FactCard, Hero } from "@/lib/api";
import { NO_ERAS, NO_HEROES, useEras, useHeroes } from "@/lib/catalog";
import { eraEmoji } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import FilterChip from "@/components/ui/FilterChip";
import Button from "@/components/ui/Button";
import Flashcards from "@/components/Flashcards";
import Toast from "@/components/ui/Toast";
import { addOwnCard, deckQuestion } from "@/lib/flashcards";
import { factTarget, FactLinkParchment } from "@/components/ui/FactLink";
import FactDetail from "@/components/ui/FactDetail";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import OfflineNotice from "@/components/ui/OfflineNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { countryQuery, useCountry } from "@/lib/country";
import { heroName } from "@/lib/heroes.ru";
import { eraName, factCard } from "@/lib/content.ru";
import { rememberLast } from "@/lib/lastActivity";
import { matchesQuery } from "@/lib/search";

const TXT = {
  ru: {
    overline: "Врата VI",
    title: "Сокровищница",
    subtitle:
      "Все карточки фактов — каждая проверена. Именно эти карточки лежат в основе ответов предков, вопросов тестов и сценариев фильмов.",
    flashcards: "Флеш-карточки",
    addCard: "+ В карточки",
    addedCard: "В карточках",
    addCardAria: (topic: string) => `Добавить «${topic}» во флеш-карточки`,
    cardAdded: "Карточка добавлена",
    cardNotSaved: "Не сохранилось. Проверь связь",
    showMore: (rest: number) => `Показать ещё (осталось ${rest})`,
    all: "Все",
    empty: "По этому фильтру карточек не найдено.",
    searchPlaceholder: "Поиск по теме или слову…",
    searchAria: "Поиск по библиотеке",
    clear: "Очистить",
    found: (n: number) => `Найдено: ${n}`,
    emptyQuery: (q: string) => `По запросу «${q}» карточек не найдено.`,
  },
  en: {
    overline: "Gate VI",
    title: "Treasury",
    subtitle:
      "All fact cards — each one verified. These very cards underlie the ancestors' answers, the quiz questions and the film scripts.",
    flashcards: "Flashcards",
    addCard: "+ To flashcards",
    addedCard: "In flashcards",
    addCardAria: (topic: string) => `Add "${topic}" to flashcards`,
    cardAdded: "The card is added",
    cardNotSaved: "Not saved. Check your connection",
    showMore: (rest: number) => `Show more (${rest} left)`,
    all: "All",
    empty: "No cards found for this filter.",
    searchPlaceholder: "Search by topic or word…",
    searchAria: "Search the library",
    clear: "Clear",
    found: (n: number) => `Found: ${n}`,
    emptyQuery: (q: string) => `No cards found for "${q}".`,
  },
  uz: {
    overline: "Darvoza VI",
    title: "Xazina",
    subtitle:
      "Barcha fakt kartochkalari — har biri tekshirilgan. Aynan shu kartochkalar ajdodlar javoblari, test savollari va film stsenariylarining asosi.",
    flashcards: "Flesh-kartalar",
    addCard: "+ Kartaga",
    addedCard: "Kartada",
    addCardAria: (topic: string) => `${topic} ni flesh-kartaga qo'shish`,
    cardAdded: "Karta qo'shildi",
    cardNotSaved: "Saqlanmadi. Aloqani tekshir",
    showMore: (rest: number) => `Yana ko'rsatish (${rest} ta qoldi)`,
    all: "Barchasi",
    empty: "Bu filtr bo'yicha kartochka topilmadi.",
    searchPlaceholder: "Mavzu yoki so'z bo'yicha qidir…",
    searchAria: "Kutubxonada qidirish",
    clear: "Tozalash",
    found: (n: number) => `Topildi: ${n}`,
    emptyQuery: (q: string) => `«${q}» bo'yicha kartochka topilmadi.`,
  },
};

/**
 * Ajdodning kichik avatari. Ilgari bu yerda faqat emoji turardi — kutubxonada
 * o'nlab kartochka bo'lgani uchun bola qaysi ajdod haqida o'qiyotganini
 * yuzidan darrov ajratolmasdi. Portret bo'lmasa emoji qoladi.
 */
function HeroAvatar({ hero, size = 20 }: { hero: Hero; size?: number }) {
  if (!hero.portraitUrl) {
    return <span>{hero.portraitEmoji}</span>;
  }
  return (
    <Image
      src={hero.portraitUrl}
      alt=""
      width={size}
      height={size}
      className="inline-block shrink-0 rounded-full object-cover align-[-0.3em] ring-1 ring-zar/40"
      style={{ width: size, height: size }}
    />
  );
}

/*
  Filtr manzildan o'qiladi: ?davr=<kod> → `era:<kod>`, ?ajdod=<slug> →
  `hero:<slug>`, aks holda «all». Test natijasidagi «kartochkalari» tugmalari
  shu yerga olib keladi. useSearchParams() ishlatilmaydi (Suspense chegarasi
  Next 16 dev rejimida sahifani bo'sh qoldirardi — voqealar/page.tsx ga qarang):
  manzil tashqi do'kon sifatida o'qiladi, serverda va gidratatsiyada — «all».
*/
const NO_SUBSCRIBE = () => () => {};

function readFilterFromUrl(): string {
  const params = new URLSearchParams(window.location.search);
  const era = params.get("davr");
  if (era) return `era:${era}`;
  const hero = params.get("ajdod");
  if (hero) return `hero:${hero}`;
  return "all";
}

function serverFilter(): string {
  return "all";
}

/** ?q=<so'z> — o'qituvchi «/kutubxona?q=Registon» havolasini ulashishi mumkin. */
function readQFromUrl(): string {
  return new URLSearchParams(window.location.search).get("q") ?? "";
}

function serverQ(): string {
  return "";
}

/**
 * ?karta=<id> — testdagi «Kartani o'qish» havolasi (B22): shu kartochka ro'yxat
 * boshiga chiqariladi, ajratib ko'rsatiladi va «Batafsil» ochiladi.
 */
function readKartaFromUrl(): string {
  return new URLSearchParams(window.location.search).get("karta") ?? "";
}

function serverKarta(): string {
  return "";
}

export default function LibraryPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const lite = useLite();
  // Ajdodlar va davrlar umumiy keshdan (lib/catalog.tsx)
  const { data: heroesData, error: heroesError, refresh: refreshHeroes } = useHeroes(country);
  const { data: erasData, error: erasError, refresh: refreshEras } = useEras(country);
  const heroes = heroesData ?? NO_HEROES;
  const eras = erasData ?? NO_ERAS;
  const [cards, setCards] = useState<FactCard[]>([]);
  const urlFilter = useSyncExternalStore(NO_SUBSCRIBE, readFilterFromUrl, serverFilter);
  /* Manzil faqat BOSHLANG'ICH qiymatni beradi: bola chipni bosgach, uning
     tanlovi ustun turadi va manzil uni qaytarib qo'ymaydi. */
  const [picked, setPicked] = useState<string | null>(null);
  const filter = picked ?? urlFilter;
  const setFilter = setPicked;
  /* Qidiruv ham xuddi shunday: manzil faqat boshlang'ich qiymat, bola yozgach
     uning matni ustun turadi. useDeferredValue — taymersiz «debounce»: 1800
     kartochkada yozish silliq qoladi. */
  const urlQ = useSyncExternalStore(NO_SUBSCRIBE, readQFromUrl, serverQ);
  const kartaParam = useSyncExternalStore(NO_SUBSCRIBE, readKartaFromUrl, serverKarta);
  const kartaId = /^\d{1,15}$/.test(kartaParam) ? Number(kartaParam) : null;
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? urlQ;
  const deferred = useDeferredValue(query);
  /* Yuklash holati: natija qaysi (mamlakat, urinish) uchun kelganini eslaydi —
     kalit o'zgarsa status o'zi «loading»ga qaytadi (effektda setState kerak emas). */
  const [reloadKey, setReloadKey] = useState(0);
  const loadKey = `${country}|${reloadKey}`;
  const [outcome, setOutcome] = useState<{ key: string; ok: boolean; err?: unknown } | null>(null);
  const cardsNow = outcome?.key === loadKey ? outcome : null;
  const catalogError = heroesError ?? erasError;
  const status: "loading" | "ready" | "error" =
    catalogError || (cardsNow && !cardsNow.ok) ? "error" : cardsNow ? "ready" : "loading";
  // Flesh-kartalar — sahifa ustidagi qatlam. Oddiy Xazina ko'rinishi tegilmaydi.
  const [flashcards, setFlashcards] = useState(false);
  /* «+ Kartaga»: qo'shilgan kartochkalar (takroran bosilmasin) va tost matni */
  const [added, setAdded] = useState<Set<number>>(new Set());
  const [adding, setAdding] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  /** Faktdan O'Z kartani bir bosishda yaratadi: savol → fakt matni. */
  async function addToCards(c: FactCard) {
    if (adding !== null || added.has(c.id)) return;
    setAdding(c.id);
    try {
      await addOwnCard(deckQuestion(c, lang), factCard(c, lang).fact);
      setAdded((prev) => new Set(prev).add(c.id));
      setToast(t.cardAdded);
    } catch {
      setToast(t.cardNotSaved);
    } finally {
      setAdding(null);
    }
  }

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
    // ~1800 kartochka — sust 2G uchun taymaut kattaroq (30 s).
    api<FactCard[]>(`/api/library/factcards${countryQuery(country)}`, undefined, { timeoutMs: 30_000 })
      .then(
        keep((v: FactCard[]) => {
          setCards(v);
          // Xato allaqachon yozilgan bo'lsa, uni «ready» bilan bosib qo'ymaymiz.
          setOutcome((prev) => (prev?.key === loadKey ? prev : { key: loadKey, ok: true }));
        }),
      )
      .catch(fail);
    return () => {
      live = false;
    };
  }, [country, loadKey]);

  const heroById = useMemo(() => new Map(heroes.map((h) => [h.id, h])), [heroes]);
  const eraById = useMemo(() => new Map(eras.map((e) => [e.id, e])), [eras]);

  // «Batafsil» havolasi uchun — slug/kod bo'yicha qidiruv
  const heroLookup = useMemo(
    () => new Map(heroes.map((h) => [h.id, { slug: h.slug, nameUz: h.nameUz, nameRu: h.nameRu }])),
    [heroes],
  );
  const eraLookup = useMemo(
    () => new Map(eras.map((e) => [e.id, { code: e.code, nameUz: e.nameUz, nameRu: e.nameRu }])),
    [eras],
  );

  /**
   * Kartochka kim/nima haqida. Flesh-kartada bu majburiy: mavzuning o'zi
   * («Tug'ilishi») o'nta qahramondan qaysi biri ekanini aytmaydi.
   */
  const linkOf = useCallback(
    (c: FactCard) => factTarget(c, heroLookup, eraLookup, lang),
    [heroLookup, eraLookup, lang],
  );

  const subjectOf = useCallback(
    (c: FactCard): string | null => {
      const hero = c.heroId !== null ? heroById.get(c.heroId) : null;
      if (hero) return `${hero.portraitEmoji} ${heroName(hero, lang)}`;
      const era = c.eraId !== null ? eraById.get(c.eraId) : null;
      if (era) return `${eraEmoji(era.code)} ${eraName(era, lang)}`;
      return null;
    },
    [heroById, eraById, lang],
  );

  /*
    Kartochkalar bo'lib chiziladi. Ilgari 1500 dan ortiq kartochka va ularning
    avatarlari bir yo'la DOM ga tushardi — maktab noutbukida sahifa sekundlab
    «muzlardi». Endi 40 tadan, «yana ko'rsatish» bilan. Filtr almashganda
    oyna boshidan ochiladi.
  */
  const PAGE = 40;
  /*
    Filtr almashganda oyna boshidan ochilishi RENDER vaqtida hal qilinadi
    (EraBackdrop.tsx dagi kabi «oldingi renderdan ma'lumot saqlash» usuli) —
    effekt ichida sinxron setState emas: eski filtr bilan chizilgan «dum»
    bir kadr ham ko'rinmaydi.
  */
  // Oyna kaliti: filtr VA qidiruv — ikkalasi almashganda ham oyna boshidan ochiladi
  const viewKey = `${filter}|${deferred}`;
  const [paging, setPaging] = useState({ key: viewKey, limit: PAGE });
  if (paging.key !== viewKey) setPaging({ key: viewKey, limit: PAGE });
  const limit = paging.key === viewKey ? paging.limit : PAGE;

  const visible = useMemo(
    () =>
      cards.filter((c) => {
        if (filter.startsWith("hero:")) {
          if (c.heroId === null || heroById.get(c.heroId)?.slug !== filter.slice(5)) return false;
        } else if (filter.startsWith("era:")) {
          if (c.eraId === null || eraById.get(c.eraId)?.code !== filter.slice(4)) return false;
        }
        return matchesQuery(
          [c.topicUz, c.factUz, c.questionUz, c.topicRu, c.factRu, c.questionRu, c.topicEn, c.factEn, c.questionEn],
          deferred,
        );
      }),
    [cards, filter, deferred, heroById, eraById],
  );
  const searching = deferred.trim() !== "";

  /* ?karta=<id>: kerakli kartochka ro'yxat boshida turadi (sahifalash uni yashirib
     qo'ymasin) va unga o'tiladi. Filtr/qidiruv uni o'tkazmasa — oddiy ro'yxat. */
  const shownCards = useMemo(() => {
    if (kartaId === null) return visible;
    const at = visible.findIndex((c) => c.id === kartaId);
    if (at <= 0) return visible;
    return [visible[at], ...visible.slice(0, at), ...visible.slice(at + 1)];
  }, [visible, kartaId]);
  const kartaScrolled = useRef(false);
  const kartaFound = kartaId !== null && shownCards[0]?.id === kartaId;
  useEffect(() => {
    if (!kartaFound || kartaScrolled.current || flashcards) return;
    const el = document.getElementById(`karta-${kartaId}`);
    if (!el) return;
    kartaScrolled.current = true;
    el.scrollIntoView({ block: "center", behavior: lite ? "auto" : "smooth" });
  }, [kartaFound, kartaId, flashcards, lite]);

  /*
    Fon uchun davr: davr filtri — o'zi; ajdod filtri — ajdodning davri
    (Amir Temurni tanlagan bola orqasida Registon ko'radi); «Barchasi» —
    null, ya'ni umumiy xazina manzarasi.
  */
  const backdropEra = useMemo<string | null>(() => {
    if (filter.startsWith("era:")) return filter.slice(4);
    if (filter.startsWith("hero:")) {
      const hero = heroes.find((h) => h.slug === filter.slice(5));
      const era = hero?.eraId != null ? eraById.get(hero.eraId) : null;
      return era?.code ?? null;
    }
    return null;
  }, [filter, heroes, eraById]);
  useBackdropEra(backdropEra);

  /*
    Bosh sahifadagi «Davom etish» kartasi: davr yoki ajdod filtri tanlanganda
    shu filtr eslab qolinadi. «Barchasi» yozilmaydi — unga qaytishning ma'nosi
    yo'q. Yorliq — faqat davr/ajdod nomi: «Kutubxona» so'zini karta o'zi
    tur sifatida qo'shadi.
  */
  useEffect(() => {
    if (filter.startsWith("era:")) {
      const code = filter.slice(4);
      const era = eras.find((e) => e.code === code);
      if (!era) return;
      rememberLast({
        kind: "library",
        href: `/kutubxona?davr=${encodeURIComponent(code)}`,
        labelUz: eraName(era, "uz"),
        labelRu: eraName(era, "ru"),
      });
    } else if (filter.startsWith("hero:")) {
      const slug = filter.slice(5);
      const hero = heroes.find((h) => h.slug === slug);
      if (!hero) return;
      rememberLast({
        kind: "library",
        href: `/kutubxona?ajdod=${encodeURIComponent(slug)}`,
        labelUz: heroName(hero, "uz"),
        labelRu: heroName(hero, "ru"),
      });
    }
  }, [filter, eras, heroes]);

  return (
    <>
      {/* Kontent torroq (5xl): keng ekranda davr manzarasi ikki chetda ko'rinib turadi */}
      <div className="mx-auto max-w-5xl space-y-12">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} transitionName="tt-gate-title" />

      {status === "error" && (
        <OfflineNotice
          error={catalogError ?? cardsNow?.err}
          onRetry={() => {
            if (heroesError) void refreshHeroes();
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
        <div className="tt-no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {/* Yodlash rejimi — qatorning birinchisi: aylantirmasdan ko'rinadi */}
          {!flashcards && (
            <Button
              variant="zar"
              size="sm"
              className="min-h-[44px] shrink-0"
              onClick={() => setFlashcards(true)}
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              >
                <rect x="3" y="7" width="13" height="13" rx="2" />
                <path d="M8 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-3" />
              </svg>
              {t.flashcards}
            </Button>
          )}
          <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
            {t.all} · {cards.length}
          </FilterChip>
          {heroes.map((h) => (
            <FilterChip
              key={h.slug}
              active={filter === `hero:${h.slug}`}
              onClick={() => setFilter(`hero:${h.slug}`)}
            >
              <span className="flex items-center gap-2">
                <HeroAvatar hero={h} />
                {heroName(h, lang)}
              </span>
            </FilterChip>
          ))}
        </div>
        <div className="tt-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {eras.map((e) => (
            <FilterChip
              key={e.code}
              active={filter === `era:${e.code}`}
              onClick={() => setFilter(`era:${e.code}`)}
            >
              {eraEmoji(e.code)} {eraName(e, lang)}
            </FilterChip>
          ))}
        </div>
      </div>

      {flashcards && (
        <Flashcards
          filteredCards={visible}
          subjectOf={subjectOf}
          linkOf={linkOf}
          filterScope={filter.startsWith("era:") || filter.startsWith("hero:") ? filter : undefined}
          onExit={() => setFlashcards(false)}
        />
      )}

      {status === "loading" && !flashcards && <SkeletonCards />}

      {/* Kartochkalar pergamentda — o'qish zonasi */}
      <div key={filter} className={`grid gap-5 sm:grid-cols-2 ${flashcards ? "hidden" : ""}`}>
        {shownCards.slice(0, limit).map((c, i) => {
          const hero = c.heroId !== null ? heroById.get(c.heroId) : null;
          const era = c.eraId !== null ? eraById.get(c.eraId) : null;
          const target = factTarget(c, heroLookup, eraLookup, lang);
          const text = factCard(c, lang);
          return (
            <article
              key={c.id}
              id={`karta-${c.id}`}
              className={`tt-parchment-surface tt-reveal scroll-mt-24 p-5 sm:p-6 ${
                kartaFound && c.id === kartaId ? "ring-2 ring-zar" : ""
              }`}
              style={{ animationDelay: `${Math.min(i * 35, 450)}ms` }}
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#5f4a12]">
                {hero && (
                  <span className="inline-flex items-center gap-1.5">
                    <HeroAvatar hero={hero} size={18} />
                    {heroName(hero, lang)}
                  </span>
                )}
                {era && `${eraEmoji(era.code)} ${eraName(era, lang)}`}
              </p>
              <h2 className="mt-2 font-display text-base font-bold uppercase leading-snug tracking-[0.05em] text-[#3a2f14]">
                {text.topic}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#2b2415]">{text.fact}</p>

              {/* «Batafsil» — batafsil matn bo'lsa, SHU YERDA ochiladi.
                  Matn yozilmagan kartochkada eski xatti-harakat qoladi:
                  havola qahramon tarjimai holiga yoki davr lentasiga olib boradi. */}
              {text.detail || c.hasDetail ? (
                <div className="mt-3 border-t border-[#7a5f1c]/30 pt-1">
                  <FactDetail
                    detailUz={text.detail}
                    source={c.source}
                    defaultOpen={kartaFound && c.id === kartaId}
                    loadDetail={() =>
                      api<FactCard>(`/api/library/factcards/${c.id}`).then(
                        (full) => factCard(full, lang).detail ?? "",
                      )
                    }
                  />
                </div>
              ) : (
                target && (
                  <div className="mt-3 flex justify-end border-t border-[#7a5f1c]/30 pt-1">
                    <FactLinkParchment target={target} />
                  </div>
                )
              )}

              {/* Bir bosishda O'Z kartaga aylantirish — Flesh-kartalarda mashq qilinadi */}
              <div className="mt-2 flex justify-start">
                <button
                  type="button"
                  onClick={() => addToCards(c)}
                  disabled={adding === c.id || added.has(c.id)}
                  aria-label={t.addCardAria(text.topic)}
                  className="min-h-[44px] rounded-sm border border-[#7a5f1c]/40 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5f4a12] transition-colors hover:border-[#7a5f1c] hover:bg-[#7a5f1c]/10 disabled:cursor-default disabled:opacity-60"
                >
                  {added.has(c.id) ? `✓ ${t.addedCard}` : t.addCard}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {visible.length > limit && !flashcards && (
        <div className="flex justify-center pt-2">
          <Button variant="steel" size="sm" onClick={() => setPaging((p) => ({ ...p, limit: p.limit + PAGE }))}>
            {t.showMore(visible.length - limit)}
          </Button>
        </div>
      )}

      {toast && <Toast message={toast} onDone={closeToast} />}

      {visible.length === 0 && status === "ready" && !flashcards && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="text-sm text-dust">{searching ? t.emptyQuery(deferred.trim()) : t.empty}</p>
        </Panel>
      )}
      </div>
    </>
  );
}
