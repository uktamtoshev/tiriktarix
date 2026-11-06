"use client";

import Image from "next/image";
import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { api, Era, FactCard, Hero } from "@/lib/api";
import { eraEmoji } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import FilterChip from "@/components/ui/FilterChip";
import Button from "@/components/ui/Button";
import Flashcards from "@/components/Flashcards";
import { factTarget, FactLinkParchment } from "@/components/ui/FactLink";
import FactDetail from "@/components/ui/FactDetail";
import { useLang, useT } from "@/lib/lang";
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
    showMore: (rest: number) => `Показать ещё (осталось ${rest})`,
    offline: "Нет связи с сервером. Проверьте, запущен ли бэкенд.",
    all: "Все",
    empty: "По этому фильтру карточек не найдено.",
    searchPlaceholder: "Поиск по теме или слову…",
    searchAria: "Поиск по библиотеке",
    clear: "Очистить",
    found: (n: number) => `Найдено: ${n}`,
    emptyQuery: (q: string) => `По запросу «${q}» карточек не найдено.`,
  },
  uz: {
    overline: "Darvoza VI",
    title: "Xazina",
    subtitle:
      "Barcha fakt kartochkalari — har biri tekshirilgan. Aynan shu kartochkalar ajdodlar javoblari, test savollari va film stsenariylarining asosi.",
    flashcards: "Flesh-kartalar",
    showMore: (rest: number) => `Yana ko'rsatish (${rest} ta qoldi)`,
    offline: "Server bilan aloqa yo'q. Backend ishga tushganini tekshiring.",
    all: "Barchasi",
    empty: "Bu filtr bo'yicha kartochka topilmadi.",
    searchPlaceholder: "Mavzu yoki so'z bo'yicha qidir…",
    searchAria: "Kutubxonada qidirish",
    clear: "Tozalash",
    found: (n: number) => `Topildi: ${n}`,
    emptyQuery: (q: string) => `«${q}» bo'yicha kartochka topilmadi.`,
  },
  uk: {
    overline: "Брама VI",
    title: "Скарбниця",
    subtitle:
      "Усі картки фактів — кожну перевірено. Саме ці картки лежать в основі відповідей предків, питань випробувань і сценаріїв фільмів.",
    flashcards: "Флеш-картки",
    showMore: (rest: number) => `Показати ще (залишилось ${rest})`,
    offline: "Немає зв'язку із сервером. Перевірте, чи запущено бекенд.",
    all: "Усі",
    empty: "За цим фільтром карток не знайдено.",
    searchPlaceholder: "Пошук за темою або словом…",
    searchAria: "Пошук у бібліотеці",
    clear: "Очистити",
    found: (n: number) => `Знайдено: ${n}`,
    emptyQuery: (q: string) => `За запитом «${q}» карток не знайдено.`,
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

export default function LibraryPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const [heroes, setHeroes] = useState<Hero[]>([]);
  const [eras, setEras] = useState<Era[]>([]);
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
  const [typed, setTyped] = useState<string | null>(null);
  const query = typed ?? urlQ;
  const deferred = useDeferredValue(query);
  const [error, setError] = useState(false);
  // Flesh-kartalar — sahifa ustidagi qatlam. Oddiy Xazina ko'rinishi tegilmaydi.
  const [flashcards, setFlashcards] = useState(false);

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
    api<Hero[]>(`/api/heroes${countryQuery(country)}`)
      .then(keep(setHeroes))
      .catch(keep(() => setError(true)));
    api<Era[]>(`/api/eras${countryQuery(country)}`)
      .then(keep(setEras))
      .catch(keep(() => setError(true)));
    api<FactCard[]>(`/api/library/factcards${countryQuery(country)}`)
      .then(keep(setCards))
      .catch(keep(() => setError(true)));
    return () => {
      live = false;
    };
  }, [country]);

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
          [c.topicUz, c.factUz, c.questionUz, c.topicRu, c.factRu, c.questionRu],
          deferred,
        );
      }),
    [cards, filter, deferred, heroById, eraById],
  );
  const searching = deferred.trim() !== "";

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
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {/* Yodlash rejimiga kirish — sarlavha blokining ostida */}
      {!flashcards && (
        <div className="-mt-6 text-center">
          <Button
            variant="steel"
            size="sm"
            className="min-h-[44px]"
            onClick={() => setFlashcards(true)}
          >
            {t.flashcards}
          </Button>
        </div>
      )}

      {error && (
        <Panel tone="hollow" className="p-5 text-center">
          <p className="text-sm text-[#e8a99f]">{t.offline}</p>
        </Panel>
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
        <div className="tt-no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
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
          onExit={() => setFlashcards(false)}
        />
      )}

      {/* Kartochkalar pergamentda — o'qish zonasi */}
      <div key={filter} className={`grid gap-5 sm:grid-cols-2 ${flashcards ? "hidden" : ""}`}>
        {visible.slice(0, limit).map((c, i) => {
          const hero = c.heroId !== null ? heroById.get(c.heroId) : null;
          const era = c.eraId !== null ? eraById.get(c.eraId) : null;
          const target = factTarget(c, heroLookup, eraLookup, lang);
          const text = factCard(c, lang);
          return (
            <article
              key={c.id}
              className="tt-parchment-surface tt-reveal p-5 sm:p-6"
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

      {visible.length === 0 && !error && !flashcards && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="text-sm text-dust">{searching ? t.emptyQuery(deferred.trim()) : t.empty}</p>
        </Panel>
      )}
      </div>
    </>
  );
}
