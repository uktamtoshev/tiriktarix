"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import { NO_ERAS, useEras } from "@/lib/catalog";
import { useCountry } from "@/lib/country";
import { eraName } from "@/lib/content.ru";
import { eraEmoji, formatYear } from "@/lib/eras";
import { useBackdropEra } from "@/lib/backdrop";
import { useLang, useT } from "@/lib/lang";
import {
  GAME_TXT,
  GAME_UI,
  GAMES,
  gameApi,
  GameKind,
  GameMode,
  gameInfo,
  isGameKind,
  RoundDto,
} from "@/lib/games";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import FilterChip from "@/components/ui/FilterChip";
import OfflineNotice from "@/components/ui/OfflineNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";
import { CornerFrame } from "@/components/ui/Ornament";
import Juftlash from "@/components/games/Juftlash";
import Tartibla from "@/components/games/Tartibla";
import QaysiDavr from "@/components/games/QaysiDavr";
import TezkorTakror from "@/components/games/TezkorTakror";
import XaritadaTop from "@/components/games/XaritadaTop";
import Qachon from "@/components/games/Qachon";
import AssignmentGoal from "@/components/games/AssignmentGoal";
import KimBuTeaser from "@/components/kimbu/KimBuTeaser";

type Outcome = { key: string; round?: RoundDto; error?: unknown };

function kindHref(kind: GameKind, era: string | null, projector: boolean): string {
  const q = new URLSearchParams({ kind });
  if (era) q.set("era", era);
  if (projector) q.set("projector", "1");
  return `/oyinlar?${q.toString()}`;
}

/** O'yin-topshiriq id si (B90, `?topshiriq=42`): musbat butun son ≤ 2^31, aks holda null. */
function parseTaskId(raw: string | null): number | null {
  if (!raw || !/^\d{1,10}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= 2 ** 31 ? n : null;
}

/** /oyinlar?kind=&era=&mode=&projector=1 — o'yin tanlash → davr tanlash → o'yin. */
export default function GamesPage() {
  return (
    // Serverda faqat shu zaxira chiziladi: ekran balandligida bo'lmasa futer birinchi kadrda
    // ko'rinib, o'yinlar to'ri kelganda pastga sakrardi (Lighthouse CLS 0,42, W6.7)
    <Suspense
      fallback={
        <div className="min-h-[100dvh]">
          <SkeletonCards count={2} />
        </div>
      }
    >
      <GamesInner />
    </Suspense>
  );
}

function GamesInner() {
  const ui = useT(GAME_UI);
  const gameTxt = useT(GAME_TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const router = useRouter();
  const params = useSearchParams();
  const { data: erasData, error: erasError, refresh: refreshEras } = useEras(country);
  const eras = erasData ?? NO_ERAS;

  const projector = params.get("projector") === "1";
  // O'yin-topshiriq (B90): «O'ynash →» havolasi; «Yana o'ynash» URL ni o'zgartirmaydi — id saqlanadi
  const topshiriq = parseTaskId(params.get("topshiriq"));
  const rawKind = params.get("kind");
  const kind: GameKind | null = isGameKind(rawKind) ? rawKind : null;
  const info = kind ? gameInfo(kind) : null;
  const rawMode = params.get("mode");
  // Rejim faqat o'z o'yinida ma'noli: juftlash — event, xaritada — qiyin
  const mode: GameMode =
    kind === "juftlash" && rawMode === "event" ? "event" : kind === "xaritada" && rawMode === "qiyin" ? "qiyin" : "hero";
  // «Qaysi davr?» davr tanlamaydi — doim barcha davrlar
  const era = info?.allOnly ? "all" : params.get("era");
  // Davrlar ro'yxati yuklanguncha havoladagi davrga ishonamiz (server baribir tekshiradi)
  const eraKnown =
    era === "all" ? !!info?.allowAll : !!era && (erasData ? eras.some((e) => e.code === era) : !erasError);

  // Fon: tanlangan davr manzarasi
  useBackdropEra(era && era !== "all" ? era : null);

  const [attempt, setAttempt] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [expired, setExpired] = useState(false);

  const roundKey = kind && era && eraKnown ? `${kind}|${era}|${mode}|${attempt}` : null;

  useEffect(() => {
    if (!roundKey || !kind || !era) return;
    // Raund kechikib kelsa, yangi tanlovni bosib ketmasin
    let live = true;
    gameApi
      .round(kind, era, kind === "juftlash" || (kind === "xaritada" && mode === "qiyin") ? mode : undefined)
      .then((round) => {
        if (live) setOutcome({ key: roundKey, round });
      })
      .catch((error: unknown) => {
        if (live) setOutcome({ key: roundKey, error });
      });
    return () => {
      live = false;
    };
  }, [roundKey, kind, era, mode]);

  const now = roundKey && outcome?.key === roundKey ? outcome : null;
  const round = now?.round ?? null;

  const go = useCallback(
    (query: Record<string, string | null>) => {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(query)) if (v) q.set(k, v);
      if (projector) q.set("projector", "1");
      const s = q.toString();
      router.push(s ? `/oyinlar?${s}` : "/oyinlar");
      setAttempt(0);
      setExpired(false);
    },
    [router, projector],
  );

  const playAgain = useCallback(() => {
    setExpired(false);
    setOutcome(null);
    setAttempt((a) => a + 1);
  }, []);
  const otherGame = useCallback(() => go({}), [go]);
  const onExpired = useCallback(() => setExpired(true), []);

  const notEnough = now?.error instanceof ApiError && now.error.status === 404;

  // ===== 1-bosqich: o'yinni tanlash =====
  if (!kind || !info) {
    return (
      <div className={projector ? "tt-projector space-y-10" : "space-y-10"}>
        <SectionTitle overline={ui.overline} title={ui.title} subtitle={ui.subtitle} />
        {projector && <Badge tone="zar">{ui.projector}</Badge>}
        {/* «Kim bu?» kun jumbog'i (B47) — proyektorda emas (javob bitta bolaniki) */}
        {!projector && <KimBuTeaser />}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {GAMES.map((g) => (
            <Link
              key={g.kind}
              href={kindHref(g.kind, g.allOnly ? "all" : null, projector)}
              className="group block focus-visible:outline-none"
            >
              <Panel className="tt-game-tile h-full p-6 transition-all duration-500 ease-tt group-hover:-translate-y-1 group-hover:border-zar/50 group-focus-visible:border-zar">
                <CornerFrame />
                <span aria-hidden className="text-3xl">
                  {g.emoji}
                </span>
                <h2 className="mt-3 font-display text-base font-bold uppercase tracking-[0.08em] text-marble">
                  {gameTxt[g.kind].title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-dust">{gameTxt[g.kind].desc}</p>
              </Panel>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  const header = (
    <>
      <Link
        href={projector ? "/oyinlar?projector=1" : "/oyinlar"}
        className="inline-flex min-h-[44px] items-center gap-2 font-display text-[11px] font-semibold uppercase tracking-[0.24em] text-dust transition-colors hover:text-zar"
      >
        <span aria-hidden>←</span> {ui.otherGame}
      </Link>
      <SectionTitle
        overline={`${info.emoji} ${ui.title}`}
        title={gameTxt[kind].title}
        subtitle={gameTxt[kind].desc}
      />
      {projector && <Badge tone="zar">{ui.projector}</Badge>}
    </>
  );

  // ===== 2-bosqich: davrni tanlash =====
  if (!era || !eraKnown) {
    return (
      <div className={projector ? "tt-projector space-y-8" : "space-y-8"}>
        {header}
        {erasError && <OfflineNotice error={erasError} onRetry={() => void refreshEras()} />}
        {info.modes && (
          <div className="flex flex-wrap gap-2.5" role="group">
            {info.modes.map((m) => (
              <FilterChip
                key={m}
                active={mode === m}
                onClick={() => go({ kind, era: params.get("era"), mode: m })}
              >
                {kind === "xaritada" ? ui.mapMode[m as "hero" | "qiyin"] : ui.juftlashMode[m as "hero" | "event"]}
              </FilterChip>
            ))}
          </div>
        )}
        <div>
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90">
            {ui.pickEra}
          </p>
          {!erasData && !erasError && <SkeletonCards count={2} />}
          <div className="mt-3 flex flex-wrap gap-2.5">
            {info.allowAll && (
              <FilterChip
                active={false}
                onClick={() => go({ kind, era: "all", mode: info.modes ? mode : null })}
              >
                {ui.allEras}
              </FilterChip>
            )}
            {eras.map((e) => (
              <FilterChip
                key={e.code}
                active={false}
                onClick={() => go({ kind, era: e.code, mode: info.modes ? mode : null })}
              >
                <span aria-hidden className="me-1.5">
                  {eraEmoji(e.code)}
                </span>
                {eraName(e, lang)}
                <span className="ms-2 hidden text-xs opacity-70 sm:inline">
                  {formatYear(e.yearFrom, lang)}
                </span>
              </FilterChip>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ===== 3-bosqich: o'yin =====
  return (
    <div className={projector ? "tt-projector space-y-8" : "space-y-8"}>
      {header}
      {topshiriq !== null && !projector && <AssignmentGoal assignmentId={topshiriq} kind={kind} era={era} />}
      {!round && !now?.error && (
        <p role="status" className="text-sm text-dust">
          {ui.loading}
        </p>
      )}
      {now?.error !== undefined &&
        (notEnough ? (
          <Panel tone="hollow" className="space-y-4 p-6">
            <p role="alert" className="text-sm text-parchment">
              {ui.notEnough}
            </p>
            <Button
              variant="steel"
              size="sm"
              className="min-h-[44px]"
              onClick={() => go({ kind, mode: info.modes ? mode : null })}
            >
              {ui.pickEra}
            </Button>
          </Panel>
        ) : (
          <OfflineNotice error={now.error} onRetry={playAgain} />
        ))}
      {expired && (
        <Panel tone="hollow" className="flex flex-wrap items-center gap-4 p-5">
          <p role="alert" className="text-sm text-parchment">
            {ui.roundExpired}
          </p>
          <Button variant="zar" size="sm" className="min-h-[44px]" onClick={playAgain}>
            {ui.retry}
          </Button>
        </Panel>
      )}
      {round && !expired && (
        <GameView
          key={round.roundId}
          round={round}
          mode={mode}
          onAgain={playAgain}
          onOther={otherGame}
          onExpired={onExpired}
        />
      )}
    </div>
  );
}

function GameView({
  round,
  mode,
  onAgain,
  onOther,
  onExpired,
}: {
  round: RoundDto;
  mode: GameMode;
  onAgain: () => void;
  onOther: () => void;
  onExpired: () => void;
}) {
  const props = { round, onAgain, onOther, onExpired };
  /* O'yin rejimi (M9.7): telefonda pastki panel va maskot yashiriladi —
     butun ekran o'yinga (globals.css, html[data-game]) */
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-game", "");
    return () => root.removeAttribute("data-game");
  }, []);
  switch (round.kind) {
    case "juftlash":
      return <Juftlash {...props} mode={mode} />;
    case "tartibla":
      return <Tartibla {...props} />;
    case "qaysi-davr":
      return <QaysiDavr {...props} />;
    case "tezkor":
      return <TezkorTakror {...props} />;
    case "xaritada":
      return <XaritadaTop {...props} />;
    case "qachon":
      return <Qachon {...props} />;
    default:
      return null;
  }
}
