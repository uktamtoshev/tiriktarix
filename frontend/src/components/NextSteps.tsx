"use client";

import { MouseEvent, useEffect, useState } from "react";
import Link from "next/link";
import { api, fetchNextSteps, getClientId, getToken, NextStep, Profile } from "@/lib/api";
import Panel from "@/components/ui/Panel";
import Badge from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Star } from "@/components/ui/Ornament";
import { useLang, useT, useUz } from "@/lib/lang";
import { useLite } from "@/lib/lite";

/**
 * «Keyingi qadam» — katalog emas, aynan shu bolaga mos 3–5 qadam (B07).
 *
 * Tavsiyalarni server qoidalar bo'yicha tuzadi (o'qituvchi topshirig'i, zaif
 * mavzu, «ustagacha», keyingi davr, ajdod, film). Komponent faqat ko'rsatadi:
 *  - home    — bosh sahifada «Davom etish» tagida; kirgan yoki XP si bor bolaga;
 *  - profile — profil sahifasida unvon lavhasi ostida;
 *  - result  — sinov natijasi ostida, ixcham lenta (joriy sinov havolasi chiqmaydi).
 * Ro'yxat bo'sh yoki so'rov xato bo'lsa — hech narsa chizilmaydi. Engil rejimda
 * Panel va animatsiyasiz oddiy havolalar ro'yxati.
 */
const TXT = {
  uz: {
    title: "Keyingi qadam",
    subtitle: "Katalog emas — aynan senga mos qadam",
    resultTitle: "Senga mos keyingi qadamlar",
    go: "Boshlash →",
    kind: {
      ASSIGNMENT: "O'qituvchi topshirig'i",
      WEAK_TOPIC: "Qaytadan urinib ko'r",
      MASTER: "Ustagacha",
      NEXT_ERA: "Keyingi davr",
      HERO_TALK: "Ajdod bilan suhbat",
      FILM: "Film",
    } as Record<string, string>,
    xp: (n: number) => `+${n} XP gacha`,
  },
  ru: {
    title: "Следующий шаг",
    subtitle: "Не каталог, а шаг именно для тебя",
    resultTitle: "Следующие шаги для тебя",
    go: "Начать →",
    kind: {
      ASSIGNMENT: "Задание учителя",
      WEAK_TOPIC: "Повтори тему",
      MASTER: "До мастера",
      NEXT_ERA: "Следующая эпоха",
      HERO_TALK: "Беседа с предком",
      FILM: "Фильм",
    } as Record<string, string>,
    xp: (n: number) => `до +${n} XP`,
  },
  en: {
    title: "Next step",
    subtitle: "Not a catalogue, but a step just for you",
    resultTitle: "Next steps for you",
    go: "Start →",
    kind: {
      ASSIGNMENT: "Teacher's assignment",
      WEAK_TOPIC: "Review the topic",
      MASTER: "Toward master",
      NEXT_ERA: "Next era",
      HERO_TALK: "Chat with an ancestor",
      FILM: "Film",
    } as Record<string, string>,
    xp: (n: number) => `up to +${n} XP`,
  },
};

/** Tur belgisi — bezak (ekran o'quvchisi uchun yashirin). Noma'lum tur uchun umumiy belgi. */
const ICON: Record<string, string> = {
  ASSIGNMENT: "📜",
  WEAK_TOPIC: "⚔️",
  MASTER: "✅",
  NEXT_ERA: "🏛️",
  HERO_TALK: "🗣️",
  FILM: "🎬",
};

type Props = {
  variant: "home" | "profile" | "result";
  /** Ko'pi bilan nechta kartochka (standart: bosh sahifa 3, profil 5, natija 3). */
  limit?: number;
  /** O'zgarganda tavsiyalar qayta so'raladi (masalan, yangi sinov natijasi). */
  refreshKey?: unknown;
  /** Shu havolali kartochka chiqmaydi (natija ekranida — hozirgi sinov). */
  excludeHref?: string;
  /** Shu turdagi kartochkalar chiqmaydi (bosh sahifada topshiriq — alohida AssignmentCard da). */
  hideKinds?: string[];
};

const DEFAULT_LIMIT = { home: 3, profile: 5, result: 3 } as const;

/**
 * Havola hozirgi sahifaning o'zida (faqat «?davr=» / «?film=» boshqacha) bo'lsa, Next
 * holatni tozalamaydi va sahifa manzildan tanlovni qayta o'qimaydi (/testlar, /filmlar
 * uni faqat ochilganda o'qiydi). Shunda sahifa to'liq yuklanadi; qolgan hollarda — oddiy
 * o'tish. Ctrl/Cmd/Shift bosilgan (yangi oyna) bosish tegilmaydi.
 */
function reloadIfSamePage(e: MouseEvent<HTMLElement>, href: string) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  try {
    if (new URL(href, window.location.origin).pathname === window.location.pathname) {
      e.preventDefault();
      window.location.assign(href);
    }
  } catch {
    /* noto'g'ri havola — oddiy o'tish */
  }
}

export default function NextSteps({ variant, limit, refreshKey, excludeHref, hideKinds }: Props) {
  const t = useT(TXT);
  const { lang } = useLang();
  const uz = useUz();
  const lite = useLite();
  const [steps, setSteps] = useState<NextStep[] | null>(null);

  useEffect(() => {
    let live = true;
    /* Bosh sahifada yangi mehmonga (token yo'q, XP 0) blok chizilmaydi va tavsiya so'ralmaydi —
       DailyQuests dagi shart bilan bir xil. */
    const gate =
      variant !== "home" || getToken()
        ? Promise.resolve(true)
        : api<Profile>(`/api/profile/${getClientId()}`).then((p) => p.xp > 0);
    gate
      .then((allowed) => (allowed ? fetchNextSteps() : null))
      .then((list) => {
        if (live) setSteps(list);
      })
      // Tarmoq xatosi — blok chizilmaydi, sahifa buzilmaydi
      .catch(() => {
        if (live) setSteps(null);
      });
    return () => {
      live = false;
    };
  }, [variant, refreshKey]);

  const shown = (steps ?? [])
    .filter((s) => s.href !== excludeHref && !hideKinds?.includes(s.kind))
    .slice(0, limit ?? DEFAULT_LIMIT[variant]);
  if (shown.length === 0) return null;

  const titleOf = (s: NextStep) =>
    lang === "ru" && s.titleRu ? s.titleRu : lang === "en" && s.titleEn ? s.titleEn : uz(s.titleUz);
  const hintOf = (s: NextStep) =>
    lang === "ru" && s.hintRu ? s.hintRu : lang === "en" && s.hintEn ? s.hintEn : uz(s.hintUz);
  const kindOf = (s: NextStep) => t.kind[s.kind] ?? "";
  const heading = variant === "result" ? t.resultTitle : t.title;

  const wrap = variant === "home" ? "py-10" : "";

  /* Engil rejim: oddiy ro'yxat, Panel va animatsiyasiz */
  if (lite) {
    return (
      <section data-testid="next-steps" aria-label={t.title} className={wrap}>
        <h2 className="font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">{heading}</h2>
        <ul className="mt-2">
          {shown.map((s) => (
            <li key={s.href}>
              <Link
                href={s.href}
                onClick={(e) => reloadIfSamePage(e, s.href)}
                className="flex min-h-[44px] items-center gap-1.5 py-1 text-sm text-parchment underline-offset-2 hover:text-marble hover:underline"
              >
                <span aria-hidden>→</span>
                <span>
                  <span className="font-semibold">{titleOf(s)}</span>
                  <span className="text-dust"> · {hintOf(s)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }

  /* Natija ekrani: ixcham gorizontal lenta */
  if (variant === "result") {
    return (
      <section data-testid="next-steps" aria-label={t.title}>
        <Panel tone="hollow" className="p-4 sm:p-5">
          <h2 className="font-display text-[11px] font-bold uppercase tracking-[0.24em] text-zar/85">{heading}</h2>
          <div className="mt-3 flex flex-wrap gap-3">
            {shown.map((s, i) => (
              <ButtonLink
                key={s.href}
                href={s.href}
                onClick={(e) => reloadIfSamePage(e, s.href)}
                variant={i === 0 ? "zar" : "steel"}
                size="sm"
                className="min-h-[44px] w-full sm:w-auto"
                aria-label={`${kindOf(s)}: ${titleOf(s)}. ${hintOf(s)}`}
              >
                <span aria-hidden>{ICON[s.kind] ?? "➤"}</span>
                <span className="normal-case tracking-normal">{titleOf(s)}</span>
              </ButtonLink>
            ))}
          </div>
        </Panel>
      </section>
    );
  }

  return (
    <section data-testid="next-steps" aria-label={t.title} className={wrap}>
      <h2 className="flex items-center gap-2.5 font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">
        <Star className="h-3.5 w-3.5" />
        {heading}
      </h2>
      <p className="mt-1.5 text-sm text-dust">{t.subtitle}</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((s, i) => (
          <Panel key={s.href} corners className="tt-reveal flex h-full flex-col p-5">
            <div className="flex items-start gap-3">
              <span
                aria-hidden
                className="grid h-11 w-11 shrink-0 place-items-center rounded-md border border-zar/40 bg-zar/10 text-xl"
              >
                {ICON[s.kind] ?? "➤"}
              </span>
              <div className="min-w-0">
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
                  {kindOf(s)}
                </p>
                <h3 className="mt-1 font-display text-base font-bold leading-snug text-marble">{titleOf(s)}</h3>
              </div>
            </div>
            <p className="mt-3 flex-1 text-sm leading-relaxed text-parchment">{hintOf(s)}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {s.xpHint > 0 ? <Badge tone="zar">{t.xp(s.xpHint)}</Badge> : <span />}
              <ButtonLink
                href={s.href}
                onClick={(e) => reloadIfSamePage(e, s.href)}
                variant={i === 0 ? "zar" : "steel"}
                size="sm"
                className="min-h-[44px]"
                aria-label={`${t.go.replace(" →", "")}: ${titleOf(s)}`}
              >
                {t.go}
              </ButtonLink>
            </div>
          </Panel>
        ))}
      </div>
    </section>
  );
}
