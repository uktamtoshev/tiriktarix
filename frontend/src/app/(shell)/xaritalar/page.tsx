"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { MapFeature } from "@/lib/api";
import { NO_ERAS, useEras } from "@/lib/catalog";
import CentralAsiaBase from "@/components/art/CentralAsiaBase";
import EraTimeline from "@/components/maps/EraTimeline";
import EraEventsStrip from "@/components/maps/EraEventsStrip";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { Star } from "@/components/ui/Ornament";
import { useBackdropEra } from "@/lib/backdrop";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { useMotionTier } from "@/lib/motionTier";
import { usePinchZoom } from "@/lib/usePinchZoom";
import OfflineNotice from "@/components/ui/OfflineNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { useCountry } from "@/lib/country";
import { eraName, mapFeature } from "@/lib/content.ru";
import {
  AUTO_STEP_MS,
  autoStartIndex,
  initialEraIndex,
  nextAutoIndex,
  prefetchEra,
  useEraLayers,
} from "@/lib/eraTimeline";

const TXT = {
  ru: {
    kind: { TERRITORY: "Территория", CITY: "Город", ROUTE: "Путь" },
    overline: "Врата III",
    title: "Карты эпох",
    subtitle:
      "Двигай шкалу или нажми «Авто» — границы сдвигаются, города загораются, прочерчиваются пути походов. Нажми на слой, чтобы прочитать его описание.",
    mapAria: (era: string) => `Карта: ${era}`,
    zoomIn: "Приблизить",
    zoomOut: "Отдалить",
    zoomReset: "Вся карта",
    era: "Эпоха",
    schematic: "Схематично",
    loadingLayers: "Слои загружаются…",
    pickLayer: "Нажми на территорию, город или путь на карте — описание появится здесь.",
    layersOf: (era: string) => `Слои: ${era}`,
    noLayers: "Для этой эпохи слои ещё не добавлены.",
    draftTitle: "Схематичные границы.",
    draftText:
      "Точные границы средневековых государств в документах расходятся. Поэтому слои территорий и путей нарисованы приблизительно и ждут подтверждения методиста-историка. Города поставлены по настоящим координатам.",
  },
  en: {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    zoomReset: "Whole map",
    kind: { TERRITORY: "Territory", CITY: "City", ROUTE: "Route" },
    overline: "Gate III",
    title: "Maps of eras",
    subtitle:
      "Move the scale or press \"Auto\" — borders shift, cities light up, campaign routes are traced. Tap a layer to read its description.",
    mapAria: (era: string) => `Map: ${era}`,
    era: "Era",
    schematic: "Schematic",
    loadingLayers: "Loading the layers…",
    pickLayer: "Tap a territory, city or route on the map — the description will appear here.",
    layersOf: (era: string) => `Layers: ${era}`,
    noLayers: "No layers have been added for this era yet.",
    draftTitle: "Schematic borders.",
    draftText:
      "The exact borders of medieval states differ across documents. So the layers of territories and routes are drawn approximately and await a history methodologist's confirmation. Cities are placed at their real coordinates.",
  },
  uz: {
    kind: { TERRITORY: "Hudud", CITY: "Shahar", ROUTE: "Yo'l" },
    overline: "Darvoza III",
    title: "Zamon xaritalari",
    subtitle:
      "Shkalani sur yoki «Avto»ni bos — chegaralar siljiydi, shaharlar yonadi, yurishlar yo'li chiziladi. Qatlamga bosib, uning tavsifini ko'r.",
    mapAria: (era: string) => `${era} xaritasi`,
    zoomIn: "Yaqinlashtirish",
    zoomOut: "Uzoqlashtirish",
    zoomReset: "Butun xarita",
    era: "Davr",
    schematic: "Sxematik",
    loadingLayers: "Qatlamlar yuklanmoqda…",
    pickLayer: "Xaritadagi hudud, shahar yoki yo'lga bos — tavsifi shu yerda chiqadi.",
    layersOf: (era: string) => `${era} qatlamlari`,
    noLayers: "Bu davr uchun qatlam hali qo'shilmagan.",
    draftTitle: "Sxematik chegaralar.",
    draftText:
      "O'rta asr davlatlarining aniq chegarasi hujjatlarda bir xil emas. Shu sababli hudud va yo'l qatlamlari taqribiy chizilgan va metodist-tarixchi tasdig'ini kutmoqda. Shaharlar haqiqiy koordinatalarga qo'yilgan.",
  },
  uk: {
    kind: { TERRITORY: "Територія", CITY: "Місто", ROUTE: "Шлях" },
    overline: "Брама III",
    title: "Карти епох",
    subtitle:
      "Посунь шкалу або натисни «Авто» — кордони зсуваються, міста спалахують, прокладаються шляхи походів. Натисни на шар, щоб прочитати його опис.",
    mapAria: (era: string) => `Карта: ${era}`,
    zoomIn: "Наблизити",
    zoomOut: "Віддалити",
    zoomReset: "Уся мапа",
    era: "Епоха",
    schematic: "Схематично",
    loadingLayers: "Шари завантажуються…",
    pickLayer: "Натисни на територію, місто або шлях на карті — опис з'явиться тут.",
    layersOf: (era: string) => `Шари: ${era}`,
    noLayers: "Для цієї епохи шари ще не додано.",
    draftTitle: "Схематичні кордони.",
    draftText:
      "Точні кордони середньовічних держав у документах розходяться. Тому шари територій і шляхів намальовано приблизно й вони чекають підтвердження методиста-історика. Міста поставлено за справжніми координатами.",
  },
};

/** Hudud qatlamlari navbat bilan shu ranglarni oladi. */
const TERRITORY_COLORS = ["#c8a247", "#2e8a87", "#5a7fbe"] as const;

/* ?davr=<kod> — o'qituvchi proyektorda xaritani kerakli davrda ochishi uchun
   (voqealar/page.tsx dagi kabi). Parametr yo'q — null. */
const NO_SUBSCRIBE = () => () => {};

function readEraFromUrl(): string | null {
  return new URLSearchParams(window.location.search).get("davr");
}

function serverEra(): string | null {
  return null;
}

const NO_FEATURES: MapFeature[] = [];

/** Bir vaqtda ko'pi bilan shuncha karvon (W5.3). */
const MAX_CARAVANS = 3;
/** Karvon yo'lni bir marta bosib o'tish vaqti. */
const CARAVAN_SECONDS = 11;
const routePathId = (id: number) => `tt-route-path-${id}`;

/** Ekranda turgan qatlamlar: yangi davr qatlamlari kelguncha eskisi qoladi (xarita bo'shab qolmasin). */
type Shown = { code: string; features: MapFeature[] };

export default function XaritalarPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const lite = useLite();
  // SMIL (karvon) CSS dagi engil/kam harakat qoidalariga bo'ysunmaydi — JSX da tekshiriladi
  const tier = useMotionTier();
  const zoom = usePinchZoom({ w: 1000, h: 700 });
  // Davrlar umumiy keshdan (lib/catalog.tsx)
  const { data: erasData, error: erasError, refresh: refreshEras } = useEras(country);
  const eras = erasData ?? NO_ERAS;
  const last = eras.length - 1;

  // Davr indeks bo'yicha tanlanadi: qo'lda tanlangan → ?davr= → birinchi davr
  const urlEra = useSyncExternalStore(NO_SUBSCRIBE, readEraFromUrl, serverEra);
  const [picked, setPicked] = useState<number | null>(null);
  const index = Math.max(0, Math.min(picked ?? initialEraIndex(eras, urlEra), last));
  const era = eras[index] ?? null;
  const eraCode = era?.code ?? null;
  const atEnd = index === last;

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [auto, setAuto] = useState(false);
  /** «Avto» boshlangan davr: aylanish paytida fon manzarasi shu davrda qotib turadi. */
  const [autoFrom, setAutoFrom] = useState<string | null>(null);
  // Fon: joriy davr manzarasi (lib/backdrop.tsx). «Avto» paytida har 3 soniyada
  // og'ir manzara almashmasin — pauzadan keyin fon joriy davrga yetib oladi.
  useBackdropEra(auto ? autoFrom : eraCode);

  // Qatlamlar umumiy keshdan (10 daqiqa): davrga qaytilganda yangi so'rov ketmaydi
  const layers = useEraLayers(eraCode);
  const [shown, setShown] = useState<Shown | null>(null);
  const [outgoing, setOutgoing] = useState<Shown | null>(null);
  if (eraCode && layers.data && (shown?.code !== eraCode || shown.features !== layers.data)) {
    // Hosila holat renderda (React: «storing information from previous renders»).
    // Shart yangi qiymatdan keyin yolg'on bo'ladi — cheksiz qayta render yo'q.
    setOutgoing(!lite && shown && shown.code !== eraCode ? shown : null);
    setShown({ code: eraCode, features: layers.data });
  }
  const features = shown?.features ?? NO_FEATURES;
  const layersReady = !!eraCode && layers.data !== undefined;
  const layersErr = layers.error && !layers.data ? layers.error : undefined;
  // Qatlamlar yuklanmasa «Avto» to'xtaydi (aks holda xato ustida aylanib turardi)
  if (auto && layersErr) setAuto(false);

  const failedErr: unknown = erasError ?? layersErr;
  const status: "loading" | "ready" | "error" = failedErr
    ? "error"
    : erasData && (eraCode === null || layersReady)
      ? "ready"
      : "loading";

  /** Davrni tanlash. Qo'lda qilingan har qanday harakat «Avto»ni to'xtatadi. */
  const pick = (i: number, fromAuto = false) => {
    if (!fromAuto) setAuto(false);
    if (i === index || i < 0 || i > last) return;
    setSelectedId(null);
    setPicked(i);
  };

  const toggleAuto = () => {
    if (auto) {
      setAuto(false);
      return;
    }
    const start = autoStartIndex(index, eras.length);
    if (start !== index) pick(start, true);
    setAutoFrom(eras[start]?.code ?? null);
    setAuto(true);
  };

  /** Qatlamni tanlash: «Avto» avval to'xtaydi, aks holda tanlov 3 soniyada yo'qolardi. */
  const selectLayer = (id: number | null) => {
    setAuto(false);
    setSelectedId(id);
  };

  /* «Avto» taymeri: bitta setTimeout. Keyingi qadam joriy davr qatlamlari
     TAYYOR bo'lgan paytdan sanaladi — sust aloqada xarita yuklanmagan
     davrlardan sakrab o'tib ketmaydi. Keyingi davr oldindan yuklab qo'yiladi. */
  useEffect(() => {
    if (!auto || !layersReady) return;
    const next = nextAutoIndex(index, eras.length);
    if (next !== null) prefetchEra(eras[next].code);
    const id = window.setTimeout(() => {
      if (next === null) {
        setAuto(false);
        return;
      }
      setSelectedId(null);
      setPicked(next);
    }, AUTO_STEP_MS);
    return () => window.clearTimeout(id);
  }, [auto, layersReady, index, eras]);

  // Boshqa varaqqa o'tilsa «Avto» pauzaga turadi
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) setAuto(false);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Sug'urta: animationend kelmasa ham (fon varaqda) ketayotgan qatlam olib tashlanadi
  useEffect(() => {
    if (!outgoing) return;
    const id = window.setTimeout(() => setOutgoing(null), 800);
    return () => window.clearTimeout(id);
  }, [outgoing]);

  const territories = useMemo(() => features.filter((f) => f.kind === "TERRITORY"), [features]);
  const routes = useMemo(() => features.filter((f) => f.kind === "ROUTE"), [features]);
  const cities = useMemo(() => features.filter((f) => f.kind === "CITY"), [features]);
  const outTerritories = outgoing?.features.filter((f) => f.kind === "TERRITORY") ?? NO_FEATURES;
  const outRoutes = outgoing?.features.filter((f) => f.kind === "ROUTE") ?? NO_FEATURES;
  const selected = features.find((f) => f.id === selectedId) ?? null;
  const hasDraft = features.some((f) => !f.verified);
  const selectedFeature = selected ? mapFeature(selected, lang) : null;
  /** «Avto»da kirish animatsiyalari tezlashadi — 3 soniyalik qadamga ulgursin. */
  const pace = auto ? 0.5 : 1;
  /** W5.3 Karvon: tanlangan yo'lda yoki birinchi uchtasida; «Avto» paytida yo'q. */
  const caravanRoutes =
    tier !== "full" || auto
      ? []
      : routes.some((f) => f.id === selectedId)
        ? routes.filter((f) => f.id === selectedId)
        : routes.slice(0, MAX_CARAVANS);

  return (
    <div className="space-y-10">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} transitionName="tt-gate-title" />

      {status === "error" && (
        <OfflineNotice
          error={failedErr}
          onRetry={() => {
            if (erasError) void refreshEras();
            if (eraCode) void layers.refresh();
          }}
        />
      )}
      {!erasData && eras.length === 0 && <SkeletonCards count={2} />}

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        {/* ============================ Xarita ============================ */}
        <Panel corners className="overflow-hidden p-2 sm:p-3">
          {/* Balandlik cheklangan: xarita shkala bilan birga bir ekranga sig'ishi kerak */}
          <svg
            viewBox={zoom.viewBox}
            preserveAspectRatio="xMidYMid meet"
            style={{ touchAction: zoom.touchAction }}
            {...zoom.handlers}
            className="h-[min(56dvh,640px)] w-full rounded-sm"
            role="img"
            aria-label={t.mapAria(era ? eraName(era, lang) : t.era)}
          >
            <CentralAsiaBase />

            {/* Ketayotgan davr hududlari va yo'llari sekin so'nadi (faqat to'liq rejimda) */}
            {!lite && outgoing && (
              <g className="tt-map-out" aria-hidden onAnimationEnd={() => setOutgoing(null)}>
                {outTerritories.map((f, i) => {
                  const color = TERRITORY_COLORS[i % TERRITORY_COLORS.length];
                  return (
                    <path
                      key={f.id}
                      d={f.geometry}
                      fill={color}
                      fillOpacity={0.18}
                      stroke={color}
                      strokeOpacity={0.75}
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />
                  );
                })}
                <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                  {outRoutes.map((f) => (
                    <path key={f.id} d={f.geometry} stroke="#f3d98b" strokeOpacity={0.8} strokeWidth={3} />
                  ))}
                </g>
              </g>
            )}

            {/* Hududlar — davr almashganda qayta chiziladi */}
            <g key={`terr-${shown?.code}`}>
              {territories.map((f, i) => {
                const color = TERRITORY_COLORS[i % TERRITORY_COLORS.length];
                const active = f.id === selectedId;
                return (
                  <path
                    key={f.id}
                    d={f.geometry}
                    fill={color}
                    fillOpacity={active ? 0.34 : 0.18}
                    stroke={color}
                    strokeOpacity={active ? 1 : 0.75}
                    strokeWidth={active ? 3 : 2}
                    strokeLinejoin="round"
                    className={`cursor-pointer ${lite ? "" : "tt-rise transition-all duration-300"}`}
                    style={lite ? undefined : { animationDelay: `${i * 120 * pace}ms` }}
                    onClick={() => {
                      // Surish/chimchilashdan keyin kelgan click — tanlash emas
                      if (!zoom.wasGesture()) selectLayer(active ? null : f.id);
                    }}
                  >
                    <title>{mapFeature(f, lang).name}</title>
                  </path>
                );
              })}
            </g>

            {/* Yurish yo'llari — chizib chiqiladi (engil rejimda darhol to'liq) */}
            <g key={`route-${shown?.code}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {routes.map((f, i) => {
                const active = f.id === selectedId;
                return (
                  <g key={f.id} className="cursor-pointer" onClick={() => {
                      // Surish/chimchilashdan keyin kelgan click — tanlash emas
                      if (!zoom.wasGesture()) selectLayer(active ? null : f.id);
                    }}>
                    {/* Qalin shaffof chiziq — bosish maydonini kengaytiradi */}
                    <path d={f.geometry} stroke="transparent" strokeWidth="22" />
                    <path
                      id={routePathId(f.id)}
                      d={f.geometry}
                      pathLength={1}
                      stroke="#f3d98b"
                      strokeOpacity={active ? 1 : 0.8}
                      strokeWidth={active ? 4.5 : 3}
                      className={lite ? undefined : "tt-route"}
                      style={
                        lite
                          ? undefined
                          : {
                              animationDelay: `${(400 + i * 300) * pace}ms`,
                              animationDuration: auto ? "1.2s" : undefined,
                            }
                      }
                    >
                      <title>{mapFeature(f, lang).name}</title>
                    </path>
                  </g>
                );
              })}
            </g>

            {/* W5.3 Karvon: yo'l chizib bo'lingach chiqadi va yo'l bo'ylab yuradi.
                Uch munchoq — yo'nalishga qarab buriladi, g'arbga ham teskari ko'rinmaydi.
                Bosishni olmaydi: tanlash yo'lning keng shaffof chizig'ida. */}
            <g key={`caravan-${shown?.code}`} pointerEvents="none" aria-hidden>
              {caravanRoutes.map((f) => {
                const i = routes.indexOf(f);
                return (
                  <g
                    key={f.id}
                    data-caravan={f.id}
                    className="tt-caravan"
                    style={{ animationDelay: `${400 + i * 300 + 2400}ms` }}
                  >
                    <g>
                      {/* Xarita 1000 birlik — telefonda ~0,35 px/birlik: munchoqlar ko'rinadigan bo'lsin */}
                      <circle r="17" fill="#f3d98b" opacity="0.28" />
                      <circle r="8" fill="#fff4c9" stroke="#7a5f1c" strokeWidth="2" />
                      <circle cx="-17" r="6" fill="#e7c065" stroke="#7a5f1c" strokeWidth="1.6" />
                      <circle cx="-31" r="4.8" fill="#c8a247" stroke="#7a5f1c" strokeWidth="1.6" />
                      <animateMotion dur={`${CARAVAN_SECONDS + i * 2}s`} repeatCount="indefinite" rotate="auto">
                        <mpath href={`#${routePathId(f.id)}`} />
                      </animateMotion>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* Shaharlar — davr kaliti YO'Q: ikki davrda ham bor shahar (Samarqand,
                Buxoro…) qayta yaratilmaydi va miltillamaydi, yangilari paydo bo'ladi */}
            <g>
              {cities.map((f, i) => {
                const [cx, cy] = f.geometry.split(",").map(Number);
                if (Number.isNaN(cx) || Number.isNaN(cy)) return null;
                const active = f.id === selectedId;
                return (
                  <g
                    key={f.id}
                    className={`cursor-pointer ${lite ? "" : "tt-rise"}`}
                    style={lite ? undefined : { animationDelay: `${(300 + i * 60) * pace}ms` }}
                    onClick={() => {
                      // Surish/chimchilashdan keyin kelgan click — tanlash emas
                      if (!zoom.wasGesture()) selectLayer(active ? null : f.id);
                    }}
                  >
                    <circle cx={cx} cy={cy} r="16" fill="transparent" />
                    {/* W5.4: davr almashganda shaharlar navbat bilan «yonadi» */}
                    {!lite && (
                      <circle
                        key={`ignite-${shown?.code}`}
                        cx={cx}
                        cy={cy}
                        r="13"
                        fill="#f3d98b"
                        className="tt-city-ignite"
                        style={{ animationDelay: `${(300 + i * 90) * pace}ms` }}
                      />
                    )}
                    {active && (
                      <circle cx={cx} cy={cy} r="12" fill="none" stroke="#f3d98b" strokeOpacity="0.6" strokeWidth="1.5" />
                    )}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={active ? 6 : 4.5}
                      fill="#f3d98b"
                      stroke="#0a0d13"
                      strokeWidth="1.5"
                      className={lite ? undefined : "transition-all duration-300"}
                    />
                    <text
                      x={cx + 11}
                      y={cy + 5}
                      fill={active ? "#f7f2e6" : "#ede2c8"}
                      fillOpacity={active ? 1 : 0.85}
                      fontSize="15"
                      fontWeight="600"
                      fontFamily="var(--font-inter), sans-serif"
                      style={{ paintOrder: "stroke", stroke: "#0a0d13", strokeWidth: 3.5 }}
                    >
                      {mapFeature(f, lang).name}
                    </text>
                    <title>{mapFeature(f, lang).name}</title>
                  </g>
                );
              })}
            </g>
          </svg>
          {/* Masshtab (M9.3): ikki barmoq yoki tugmalar — mayda yozuvlar o'qiladigan bo'ladi */}
          <div className="absolute end-3 top-3 flex flex-col gap-1.5">
            {[
              { label: t.zoomIn, sign: "+", act: zoom.zoomIn },
              { label: t.zoomOut, sign: "−", act: zoom.zoomOut },
              { label: t.zoomReset, sign: "⟲", act: zoom.reset },
            ].map(({ label, sign, act }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={act}
                className="grid h-11 w-11 place-items-center rounded-md border border-zar/40 bg-obsidian/85 text-lg font-bold text-zar backdrop-blur-sm"
              >
                {sign}
              </button>
            ))}
          </div>

          {/* ===================== Davrlar shkalasi (B87) ===================== */}
          {eras.length > 0 && (
            <EraTimeline
              eras={eras}
              index={index}
              onPick={pick}
              auto={auto}
              atEnd={atEnd}
              onToggleAuto={toggleAuto}
              lite={lite}
            />
          )}
        </Panel>

        {/* ========================= Yon panel ========================= */}
        <div className="space-y-4">
          {/* Shu davr voqealari — mobilda shkaladan darhol keyin */}
          {era && <EraEventsStrip era={era} />}

          {/* Tanlangan qatlam */}
          <Panel tone={selected ? "steel" : "hollow"} corners={!!selected} className="p-5">
            {selected ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={selected.kind === "CITY" ? "zar" : selected.kind === "ROUTE" ? "feruza" : "nil"}>
                    {t.kind[selected.kind]}
                  </Badge>
                  {!selected.verified && <Badge tone="dust">{t.schematic}</Badge>}
                </div>
                <h3 className="mt-3 font-display text-base font-bold uppercase leading-snug tracking-[0.06em] text-marble">
                  {selectedFeature?.name}
                </h3>
                {selectedFeature?.description && (
                  <p className="mt-2.5 text-sm leading-relaxed text-dust">
                    {selectedFeature.description}
                  </p>
                )}
                <p className="mt-4 flex items-start gap-2 border-t border-steel-2 pt-3 text-xs leading-relaxed text-dust/85">
                  <Star className="mt-0.5 h-3 w-3 shrink-0 text-zar" />
                  {selected.source}
                </p>
              </>
            ) : (
              <p className="text-sm leading-relaxed text-dust">
                {!layersReady ? t.loadingLayers : t.pickLayer}
              </p>
            )}
          </Panel>

          {/* Davr qatlamlari ro'yxati — klaviatura bilan ham yuriladi */}
          <Panel tone="hollow" className="p-5">
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-zar/90">
              {t.layersOf(era ? eraName(era, lang) : t.era)}
            </p>
            <ul className="mt-3 space-y-1">
              {/* Yangi davr qatlamlari yuklanguncha ro'yxat bo'sh: sarlavha yangi davrniki, eski davr
                  qatlamlari uning ostida ko'rinmasin (xaritaning o'zi silliq o'tish uchun eskisini saqlaydi) */}
              {(layersReady && shown?.code === eraCode ? features : NO_FEATURES).map((f) => {
                const active = f.id === selectedId;
                return (
                  <li key={f.id}>
                    <button
                      type="button"
                      onClick={() => {
                      // Surish/chimchilashdan keyin kelgan click — tanlash emas
                      if (!zoom.wasGesture()) selectLayer(active ? null : f.id);
                    }}
                      className={`flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-sm ${
                        lite ? "" : "transition-colors"
                      } ${active ? "bg-zar/12 text-marble" : "text-dust hover:bg-steel/60 hover:text-marble"}`}
                    >
                      <span
                        aria-hidden
                        className={`h-2 w-2 shrink-0 ${
                          f.kind === "CITY"
                            ? "rounded-full bg-zar-bright"
                            : f.kind === "ROUTE"
                              ? "rounded-full bg-feruza-bright"
                              : "rounded-sm bg-nil"
                        }`}
                      />
                      <span className="truncate">{mapFeature(f, lang).name}</span>
                    </button>
                  </li>
                );
              })}
              {status === "ready" && features.length === 0 && (
                <li className="px-2.5 py-2 text-sm text-dust">{t.noLayers}</li>
              )}
            </ul>
          </Panel>

          {/* Ishonchlilik izohi */}
          {hasDraft && (
            <Panel tone="hollow" className="p-5">
              <p className="text-xs leading-relaxed text-dust">
                <span className="font-semibold text-zar/90">{t.draftTitle}</span> {t.draftText}
              </p>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
