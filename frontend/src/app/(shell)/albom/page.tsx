"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { getClientId, getToken } from "@/lib/api";
import {
  Album,
  albumSections,
  fetchAlbum,
  markSeen,
  pickCelebrations,
  RARITY_STYLE,
  RARITY_TXT,
  readSeen,
  TIER_ORDER,
  tierCounts,
} from "@/lib/album";
import { useBackdropEra } from "@/lib/backdrop";
import { NO_ERAS, NO_HEROES, useEras, useHeroes } from "@/lib/catalog";
import { eraName } from "@/lib/content.ru";
import { COUNTRY_EMPTY, useCountry } from "@/lib/country";
import { eraEmoji } from "@/lib/eras";
import { useLang, useT } from "@/lib/lang";
import AlbumCard from "@/components/album/AlbumCard";
import Badge from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import FilterChip from "@/components/ui/FilterChip";
import OfflineNotice from "@/components/ui/OfflineNotice";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import SignInNotice, { needsSignIn } from "@/components/ui/SignInNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";

const TXT = {
  uz: {
    overline: "Kolleksiya",
    title: "Ajdodlar albomi",
    subtitle:
      "Har bir ajdod — bitta karta. Ajdod bilan gaplash, uning 2 ta savoliga to'g'ri javob ber yoki «Kim bu?» jumbog'ida top — karta ochiladi. Davrni to'liq yig'sang, zar hoshiya olasan.",
    collected: "karta yig'ildi",
    filterAria: "Ko'rinish",
    filterAll: "Barchasi",
    filterOpen: "Ochilgan",
    filterLocked: "Yopiq",
    rarityAria: "Kamyoblik bo'yicha",
    newBanner: (n: number) => `Yangi kartalar: ${n}!`,
    eraDone: "👑 Davr to'liq yig'ildi!",
    other: "Boshqa ajdodlar",
    guest: "Ro'yxatdan o'tsang, albom hisobingda saqlanadi",
    signUp: "Ro'yxatdan o'tish",
    signInTitle: "Albomni ko'rish uchun hisobingga kir",
    nothing: "Bu ko'rinishda karta yo'q.",
    sectionCount: (o: number, n: number) => `${o}/${n}`,
  },
  ru: {
    overline: "Коллекция",
    title: "Альбом предков",
    subtitle:
      "Каждый предок — карточка. Поговори с предком, верно ответь на 2 его вопроса или угадай его в «Kim bu?» — карточка откроется. Собери эпоху целиком — получишь золотую рамку.",
    collected: "карточек собрано",
    filterAria: "Показ",
    filterAll: "Все",
    filterOpen: "Открытые",
    filterLocked: "Закрытые",
    rarityAria: "По редкости",
    newBanner: (n: number) => `Новых карточек: ${n}!`,
    eraDone: "👑 Эпоха собрана!",
    other: "Другие предки",
    guest: "Зарегистрируйся — альбом сохранится в аккаунте",
    signUp: "Регистрация",
    signInTitle: "Войди в аккаунт, чтобы увидеть альбом",
    nothing: "В этом показе карточек нет.",
    sectionCount: (o: number, n: number) => `${o}/${n}`,
  },
  en: {
    overline: "Collection",
    title: "Album of ancestors",
    subtitle:
      "Every ancestor is a card. Talk to an ancestor, answer 2 of their questions correctly or guess them in \"Kim bu?\" — the card opens. Collect a whole era — you get a golden frame.",
    collected: "cards collected",
    filterAria: "View",
    filterAll: "All",
    filterOpen: "Opened",
    filterLocked: "Locked",
    rarityAria: "By rarity",
    newBanner: (n: number) => `New cards: ${n}!`,
    eraDone: "👑 Era collected!",
    other: "Other ancestors",
    guest: "Sign up — the album will be saved in your account",
    signUp: "Sign up",
    signInTitle: "Sign in to see the album",
    nothing: "No cards in this view.",
    sectionCount: (o: number, n: number) => `${o}/${n}`,
  },
  uk: {
    overline: "Колекція",
    title: "Альбом предків",
    subtitle:
      "Кожен предок — картка. Поговори з предком, правильно дай відповідь на 2 його питання або вгадай його в «Kim bu?» — картка відкриється. Збери епоху повністю — отримаєш золоту рамку.",
    collected: "карток зібрано",
    filterAria: "Показ",
    filterAll: "Усі",
    filterOpen: "Відкриті",
    filterLocked: "Закриті",
    rarityAria: "За рідкісністю",
    newBanner: (n: number) => `Нових карток: ${n}!`,
    eraDone: "👑 Епоху зібрано!",
    other: "Інші предки",
    guest: "Зареєструйся — альбом збережеться в акаунті",
    signUp: "Реєстрація",
    signInTitle: "Увійди в акаунт, щоб побачити альбом",
    nothing: "У цьому показі карток немає.",
    sectionCount: (o: number, n: number) => `${o}/${n}`,
  },
};

type Filter = "all" | "open" | "locked";

/** Albom javobi + shu yuklashdagi «ko'rilgan» surati (bayramlar shundan hisoblanadi). */
type Loaded = {
  key: string;
  album?: Album;
  error?: unknown;
  /** Yuklashdan OLDINGI ko'rilganlar: null — birinchi tashrif. */
  seen: string[] | null;
  celebrations: string[];
};

const NO_SUBSCRIBE = () => () => {};
const isGuestNow = () => !getToken();
const serverGuest = () => false;

/**
 * «Ajdodlar albomi» (B48): barcha ajdodlarning kartalari davrlar bo'yicha.
 * Hech narsa yozilmaydi — server suhbat va javoblardan hisoblaydi; «ko'rilgan»
 * kartalar faqat shu qurilmada (localStorage) eslab qolinadi.
 */
export default function AlbumPage() {
  const t = useT(TXT);
  const rarity = useT(RARITY_TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const erasRes = useEras(country);
  const heroesRes = useHeroes(country);
  const eras = erasRes.data ?? NO_ERAS;
  const heroes = heroesRes.data ?? NO_HEROES;
  const guest = useSyncExternalStore(NO_SUBSCRIBE, isGuestNow, serverGuest);
  const [filter, setFilter] = useState<Filter>("all");
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useBackdropEra(null);

  const loadKey = `${country}|${attempt}`;

  useEffect(() => {
    let live = true;
    fetchAlbum(country)
      .then((album) => {
        if (!live) return;
        const clientId = getClientId();
        const seen = readSeen(clientId);
        const openedSlugs = Object.values(album.cards).filter((c) => c.opened).map((c) => c.slug);
        setLoaded({ key: loadKey, album, seen, celebrations: pickCelebrations(openedSlugs, seen) });
        // Qayta kirilganda bayram takrorlanmasin: surat state da qoldi, xotira yangilanadi
        markSeen(clientId, openedSlugs);
      })
      .catch((error: unknown) => {
        if (live) setLoaded({ key: loadKey, error, seen: null, celebrations: [] });
      });
    return () => {
      live = false;
    };
  }, [country, loadKey]);

  const current = loaded?.key === loadKey ? loaded : null;
  const album = current?.album ?? null;
  const albumError = current && !current.album ? current.error : undefined;
  const failed = albumError !== undefined || (!heroesRes.data && heroesRes.error !== undefined);
  const signIn = needsSignIn(albumError);
  // Davrlar yiqilsa ham albom ochiladi (hammasi «Boshqa» bo'limida); kelguncha kutamiz —
  // aks holda kartalar avval «Boshqa»da, keyin davrlarga sakrab o'tardi
  const erasSettled = erasRes.data !== undefined || erasRes.error !== undefined;
  const ready = album !== null && heroesRes.data !== undefined && erasSettled;

  const sections = useMemo(() => albumSections(eras, heroes, album), [eras, heroes, album]);
  const counts = useMemo(() => tierCounts(sections.flatMap((s) => s.entries)), [sections]);

  const seen = current?.seen ?? null;
  const celebrations = current?.celebrations ?? [];
  const isNew = (slug: string) => seen !== null && !seen.includes(slug);
  const newCount =
    seen === null
      ? celebrations.length
      : Object.values(album?.cards ?? {}).filter((c) => c.opened && isNew(c.slug)).length;

  const retry = () => {
    if (!heroesRes.data) void heroesRes.refresh();
    if (!erasRes.data) void erasRes.refresh();
    setAttempt((n) => n + 1);
  };

  const visibleEntries = (entries: (typeof sections)[number]["entries"]) =>
    filter === "all" ? entries : entries.filter((e) => (filter === "open" ? e.card.opened : !e.card.opened));

  const shownSections = sections
    .map((s) => ({ section: s, entries: visibleEntries(s.entries) }))
    .filter((x) => x.entries.length > 0);

  return (
    <div className="space-y-10">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {/* 403: qurilmaning clientId si hisobga bog'langan, bola esa chiqib ketgan — qayta
          urinish yordam bermaydi, kirish taklif qilinadi (begona albom baribir berilmaydi) */}
      {signIn && <SignInNotice title={t.signInTitle} />}

      {failed && !signIn && <OfflineNotice error={albumError ?? heroesRes.error} onRetry={retry} />}

      {!failed && !ready && <SkeletonCards />}

      {ready && heroes.length === 0 && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="font-display text-sm uppercase tracking-[0.2em] text-marble">
            {COUNTRY_EMPTY[lang].title}
          </p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-dust">
            {COUNTRY_EMPTY[lang].hint}
          </p>
        </Panel>
      )}

      {ready && heroes.length > 0 && album && (
        <>
          {celebrations.length > 0 && (
            <div aria-live="polite">
              <Panel className="border border-zar/50 p-4 text-center">
                <p className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-zar-bright">
                  ✨ {t.newBanner(newCount)}
                </p>
              </Panel>
            </div>
          )}

          {/* ============ Umumiy hisob va kamyoblik afsonasi ============ */}
          <Panel corners className="p-5 sm:p-6">
            <p className="flex flex-wrap items-baseline justify-center gap-x-2 text-center">
              <span className="tt-gold-text font-display text-3xl font-bold">
                {album.opened}/{album.total}
              </span>
              <span className="text-sm text-dust">{t.collected}</span>
            </p>
            <ul aria-label={t.rarityAria} className="mt-4 flex flex-wrap justify-center gap-2">
              {TIER_ORDER.map((tier) => (
                <li key={tier}>
                  <Badge tone={RARITY_STYLE[tier].badge} className={`border-2 ${RARITY_STYLE[tier].frame}`}>
                    {rarity[tier]} {counts[tier].opened}/{counts[tier].total}
                  </Badge>
                </li>
              ))}
            </ul>
          </Panel>

          {guest && (
            <Panel tone="hollow" className="flex flex-col items-center gap-3 p-5 text-center sm:flex-row sm:justify-between sm:text-left">
              <p className="text-sm leading-relaxed text-dust">{t.guest}</p>
              <ButtonLink href="/royxat" variant="steel" size="sm" className="min-h-[44px] shrink-0">
                {t.signUp}
              </ButtonLink>
            </Panel>
          )}

          <div role="group" aria-label={t.filterAria} className="flex flex-wrap gap-2">
            {(
              [
                ["all", t.filterAll],
                ["open", t.filterOpen],
                ["locked", t.filterLocked],
              ] as const
            ).map(([mode, label]) => (
              <FilterChip key={mode} active={filter === mode} onClick={() => setFilter(mode)}>
                {label}
              </FilterChip>
            ))}
          </div>

          {shownSections.length === 0 && (
            <Panel tone="hollow" className="p-6 text-center">
              <p className="text-sm text-dust">{t.nothing}</p>
            </Panel>
          )}

          {shownSections.map(({ section, entries }) => {
            const title = section.era
              ? `${eraEmoji(section.era.code)} ${eraName(section.era, lang)}`
              : t.other;
            return (
              <section
                key={section.era?.code ?? "other"}
                aria-label={title}
                className={`space-y-4 ${section.complete ? "tt-album-gold p-3 sm:p-4" : ""}`}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold uppercase tracking-[0.2em] text-marble">
                    {title}
                  </h2>
                  <span className="font-display text-sm font-semibold text-zar">
                    {t.sectionCount(section.opened, section.total)}
                  </span>
                </div>
                {section.complete && (
                  <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-zar-bright">
                    {t.eraDone}
                  </p>
                )}
                {/* Telefonda (M6.6) har davr — gorizontal javon: oxirgi karta chetda kesilib,
                    «yana bor» deb ko'rsatadi; sahifa balandligi bir necha marta qisqaradi */}
                <div className="tt-no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
                  {entries.map((entry) => {
                    const flipAt = celebrations.indexOf(entry.hero.slug);
                    return (
                      <div key={entry.hero.slug} className="w-[42%] shrink-0 snap-start sm:w-auto">
                        <AlbumCard
                          entry={entry}
                          isNew={entry.card.opened && isNew(entry.hero.slug)}
                          celebrate={flipAt >= 0}
                          delayIndex={Math.max(flipAt, 0)}
                        />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}
