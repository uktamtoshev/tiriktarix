"use client";

import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import confetti from "canvas-confetti";
import { ApiError, getClientId, tellMascot } from "@/lib/api";
import {
  centuryLabel,
  formatDay,
  isFinished,
  KIMBU_MAX,
  KIMBU_TXT,
  KimBuDay,
  kimbuApi,
  KimBuOption,
  saveKimbuCache,
} from "@/lib/kimbu";
import { useLang, useT, useUz } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import Button from "@/components/ui/Button";
import HeroMedallion, { MedallionAccent } from "@/components/ui/HeroMedallion";
import OfflineNotice from "@/components/ui/OfflineNotice";
import Panel from "@/components/ui/Panel";
import KimBuResult from "@/components/kimbu/KimBuResult";

const ACCENTS: MedallionAccent[] = ["zar", "feruza", "nil", "qon"];

/** Hero.accent → medalyon nuri (noma'lum qiymat — zar). */
export function accentOf(accent: string | null | undefined): MedallionAccent {
  return ACCENTS.includes(accent as MedallionAccent) ? (accent as MedallionAccent) : "zar";
}

/** Salyut — zar ranglarida (GameResult dagi bilan bir xil). */
function fireConfetti() {
  const defaults = {
    spread: 70,
    ticks: 90,
    gravity: 0.9,
    scalar: 1.1,
    colors: ["#f3d98b", "#c8a247", "#7a5f1c", "#ede2c8"],
  };
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.3, y: 0.7 }, angle: 60 });
  confetti({ ...defaults, particleCount: 80, origin: { x: 0.7, y: 0.7 }, angle: 120 });
}

/**
 * «Kim bu?» o'yini (B47): yuqorida navbatma-navbat ochiladigan 4 maslahat, pastda olti
 * medalyon (portretsiz). Tanlash — tap, tasdiqlash — «Javob: …». Server javobi holatni
 * butunlay almashtiradi; tugaganda natija (KimBuResult) chiqadi.
 */
export default function KimBuGame({ initial }: { initial: KimBuDay }) {
  const t = useT(KIMBU_TXT);
  const { lang } = useLang();
  const uz = useUz();
  const lite = useLite();
  const [day, setDay] = useState<KimBuDay>(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [stale, setStale] = useState(false);
  const busyRef = useRef(false);
  const hintsRef = useRef<HTMLHeadingElement>(null);

  const finished = isFinished(day);
  const nameOf = useCallback(
    (o: Pick<KimBuOption, "nameUz" | "nameRu">) => (lang === "ru" ? o.nameRu || o.nameUz : uz(o.nameUz)),
    [lang, uz],
  );

  // Sahifa ochilganda o'yin allaqachon tugagan bo'lsa ham tizer keshini yangilaymiz
  useEffect(() => {
    if (isFinished(initial)) {
      saveKimbuCache(getClientId(), initial.date, {
        status: initial.status,
        attemptsUsed: initial.attemptsUsed,
        answerSlug: initial.answerSlug,
      });
    }
  }, [initial]);

  const onFinish = useCallback(
    (next: KimBuDay) => {
      saveKimbuCache(getClientId(), next.date, {
        status: next.status,
        attemptsUsed: next.attemptsUsed,
        answerSlug: next.answerSlug,
      });
      // Sarlavhadagi XP/seriya yangilansin (useGameFinish dagidek)
      window.dispatchEvent(new Event("tirik-xp"));
      if (next.status === "SOLVED") {
        if (!lite) {
          fireConfetti();
          tellMascot("celebrate", t.mascotWin);
        }
      } else {
        tellMascot("sad", t.mascotLose);
      }
    },
    [lite, t],
  );

  const submit = useCallback(async () => {
    if (!selected || busyRef.current || finished) return;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const next = await kimbuApi.guess(day.date, selected);
      setDay(next);
      setSelected(null);
      if (isFinished(next)) onFinish(next);
      else hintsRef.current?.focus({ preventScroll: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setStale(true);
      } else if (err instanceof ApiError && err.status === 400) {
        // Variant allaqachon tanlangan (boshqa oynada) — holatni serverdan qayta olamiz
        try {
          const fresh = await kimbuApi.today();
          setDay(fresh);
          setSelected(null);
          // Boshqa oynada o'yin tugagan bo'lsa — natija shu yerda ham saqlansin (kesh, XP hodisasi)
          if (isFinished(fresh)) onFinish(fresh);
        } catch (again) {
          setError(again);
        }
      } else {
        setError(err);
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [selected, finished, day.date, onFinish]);

  const refresh = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const next = await kimbuApi.today();
      setDay(next);
      setSelected(null);
      setStale(false);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const toggle = (slug: string) => {
    if (busyRef.current || finished) return;
    setSelected((cur) => (cur === slug ? null : slug));
  };

  const h = day.hints;
  const open = finished ? KIMBU_MAX : h.open;
  const eraName = lang === "ru" ? h.eraNameRu || h.eraNameUz : uz(h.eraNameUz);
  const title = lang === "ru" ? h.titleRu || h.titleUz : uz(h.titleUz);
  const answer = day.answerSlug ? day.options.find((o) => o.slug === day.answerSlug) : undefined;
  const selectedOption = selected ? day.options.find((o) => o.slug === selected) : undefined;
  const attemptNo = Math.min(day.wrong.length + 1, KIMBU_MAX);

  const hintRow = (n: number) => {
    if (n > open) {
      return (
        <li key={n} className="flex min-h-[44px] items-center gap-2 rounded-md border border-steel-2/60 px-3 py-2 text-sm text-dust/80">
          <span aria-hidden>🔒</span>
          {t.hintLocked(n)}
        </li>
      );
    }
    let body: ReactNode = null;
    if (n === 1) {
      body = (
        <>
          <span aria-hidden>🏛</span> <b className="text-zar-bright">{t.hintEra}:</b> {eraName ?? "—"}
        </>
      );
    } else if (n === 2) {
      body = (
        <>
          <span aria-hidden>⏳</span> <b className="text-zar-bright">{t.hintCentury}:</b>{" "}
          {h.century === null ? "—" : lang === "ru" || lang === "en" ? centuryLabel(h.century, lang) : uz(centuryLabel(h.century, "uz"))}
        </>
      );
    } else if (n === 3) {
      body = (
        <>
          <span aria-hidden>👑</span> <b className="text-zar-bright">{t.hintTitle}:</b> {title ?? "—"}
        </>
      );
    } else {
      body = (
        <div className="flex flex-col gap-3">
          <span>
            <span aria-hidden>🖼</span> <b className="text-zar-bright">{t.hintPortrait}</b>
          </span>
          {h.portraitUrl &&
            (finished ? (
              <HeroMedallion
                size="lg"
                emoji={answer?.portraitEmoji || "👤"}
                portraitUrl={h.portraitUrl}
                alt={answer ? nameOf(answer) : ""}
                accent={accentOf(answer?.accent)}
                className="self-center"
              />
            ) : (
              <span className="block h-40 w-40 self-center overflow-hidden rounded-md border border-zar/30 bg-obsidian">
                <Image
                  src={h.portraitUrl}
                  alt={t.mosaicAlt}
                  width={16}
                  height={16}
                  sizes="16px"
                  data-testid="kimbu-mosaic"
                  className={`tt-kimbu-mosaic h-40 w-40 object-cover object-top ${lite ? "" : "tt-kimbu-mosaic-soft"}`}
                />
              </span>
            ))}
        </div>
      );
    }
    return (
      <li key={n} className="rounded-md border border-zar/25 bg-basalt/50 px-3 py-2 text-sm leading-relaxed text-parchment">
        {body}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <Panel tone="steel" corners className="p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold uppercase tracking-[0.08em] text-marble">
            {t.title} · {formatDay(day.date)}
          </h2>
          <p aria-live="polite" className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-zar/90">
            {finished ? "" : t.attempt(attemptNo)}
          </p>
        </div>

        <h3 ref={hintsRef} tabIndex={-1} className="sr-only">
          {t.hintsTitle}
        </h3>
        <ol aria-live="polite" className="mt-4 space-y-2" data-testid="kimbu-hints">
          {[1, 2, 3, 4].map(hintRow)}
        </ol>
      </Panel>

      {stale && (
        <Panel tone="hollow" className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p role="alert" className="text-sm text-parchment">
            {t.stale}
          </p>
          <Button variant="zar" size="sm" className="min-h-[44px]" onClick={() => void refresh()} disabled={busy}>
            {t.refresh}
          </Button>
        </Panel>
      )}

      <ul aria-label={t.optionsLabel} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {day.options.map((o) => {
          const name = nameOf(o);
          const isWrong = day.wrong.includes(o.slug);
          const isAnswer = finished && o.slug === day.answerSlug;
          const isSelected = selected === o.slug;
          const frame = isAnswer
            ? "border-feruza bg-feruza/10"
            : isSelected
              ? "border-zar bg-zar/10"
              : "border-steel-2 bg-basalt/60";
          return (
            <li key={o.slug}>
              <button
                type="button"
                aria-pressed={isSelected}
                aria-label={isWrong ? t.wrong(name) : undefined}
                disabled={isWrong || finished}
                onClick={() => toggle(o.slug)}
                className={`relative flex min-h-[96px] w-full flex-col items-center justify-center gap-1 rounded-lg border-2 px-2 py-2 text-center ${frame} ${isWrong ? "opacity-40" : ""} ${lite ? "" : "transition-colors"} disabled:cursor-default`}
              >
                <HeroMedallion size="sm" emoji={o.portraitEmoji || "👤"} accent={accentOf(o.accent)} />
                <span className="text-sm font-semibold leading-tight text-marble">{name}</span>
                {isWrong && (
                  <span aria-hidden className="absolute right-2 top-1 text-2xl font-bold text-qon">
                    ✕
                  </span>
                )}
                {isAnswer && (
                  <span aria-hidden className="absolute right-2 top-1 text-xl font-bold text-feruza-bright">
                    ✓
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {!finished && (
        <div className="space-y-3">
          {error !== null && !stale && (
            <OfflineNotice error={error} onRetry={() => void submit()} retrying={busy} />
          )}
          <Button
            variant="zar"
            className="min-h-[48px] w-full sm:w-auto"
            disabled={!selected || busy}
            onClick={() => void submit()}
          >
            {busy ? t.sending : selectedOption ? t.answer(nameOf(selectedOption)) : t.pick}
          </Button>
        </div>
      )}

      {finished && <KimBuResult day={day} />}
    </div>
  );
}
