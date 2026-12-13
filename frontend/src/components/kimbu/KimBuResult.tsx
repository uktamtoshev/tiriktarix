"use client";

import { useEffect, useRef, useState } from "react";
import { KIMBU_TXT, KimBuDay, shareGrid, shareText, telegramShareUrl } from "@/lib/kimbu";
import { useLang, useT, useUz } from "@/lib/lang";
import Badge from "@/components/ui/Badge";
import Button, { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";

/** Ulashish havolasi uchun sayt manzili (serverda — ishlab chiqarish manzili). */
function siteOrigin(): string {
  return typeof window === "undefined" ? "https://tiriktarix.uz" : window.location.origin;
}

/**
 * «Kim bu?» natijasi (B47): kim edi, kvadratchalar qatori, «Bugun N% topdi», XP,
 * albom eslatmasi va ulashish (Telegram havolasi + nusxa). Ulashish matnida ajdod
 * nomi YO'Q — boshqalar uchun spoyler bo'lmasin.
 */
export default function KimBuResult({ day }: { day: KimBuDay }) {
  const t = useT(KIMBU_TXT);
  const { lang } = useLang();
  const uz = useUz();
  const [copied, setCopied] = useState(false);
  const headRef = useRef<HTMLHeadingElement>(null);

  // Natija paydo bo'lganda fokus sarlavhaga — ekran o'quvchi darhol eshitadi
  useEffect(() => {
    headRef.current?.focus({ preventScroll: true });
  }, []);

  const solved = day.status === "SOLVED";
  const answer = day.options.find((o) => o.slug === day.answerSlug);
  const name = answer ? (lang === "ru" ? answer.nameRu || answer.nameUz : uz(answer.nameUz)) : "";
  const text = shareText(day, lang);
  const pct = day.stats?.solvedPct;

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // Brauzer ruxsat bermadi — tugma o'zgarmaydi, bola Telegram havolasidan foydalanadi
    }
  }

  return (
    <Panel corners girih className="p-6 text-center sm:p-8">
      <div data-testid="kimbu-result">
        <h3
          ref={headRef}
          tabIndex={-1}
          className="font-display text-lg font-bold uppercase tracking-[0.06em] text-marble outline-none sm:text-xl"
        >
          {solved ? t.solved(name) : t.failed(name)}
        </h3>

        <p aria-hidden className="mt-5 text-3xl tracking-[0.2em] sm:text-4xl">
          {shareGrid(day.status, day.attemptsUsed)}
        </p>
        <p className="mt-2 font-display text-sm font-semibold uppercase tracking-[0.16em] text-zar-bright">
          {t.title} · {solved ? t.attempts(day.attemptsUsed) : t.attemptsFailed}
        </p>
        <p className="mt-3 font-quote text-lg italic text-parchment">
          {pct !== null && pct !== undefined ? t.pct(pct) : t.first}
        </p>

        {day.xpEarned !== null && day.xpEarned > 0 && (
          <Badge tone="zar" className="mt-4">
            +{day.xpEarned} XP
          </Badge>
        )}

        {solved && (
          <Panel tone="hollow" className="mx-auto mt-5 flex max-w-md flex-wrap items-center justify-center gap-3 p-4">
            <p className="text-sm text-parchment">{t.album}</p>
            <ButtonLink href="/albom" variant="steel" size="sm" className="min-h-[44px]">
              {t.openAlbum}
            </ButtonLink>
          </Panel>
        )}

        <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <ButtonLink
            href={telegramShareUrl(`${siteOrigin()}/kim-bu`, text)}
            target="_blank"
            rel="noopener noreferrer"
            variant="zar"
            size="sm"
            className="min-h-[44px]"
          >
            {t.shareTg}
          </ButtonLink>
          <Button variant="steel" size="sm" className="min-h-[44px]" onClick={() => void copy()}>
            {copied ? t.copied : t.copy}
          </Button>
          {day.answerSlug && (
            <ButtonLink href={`/qahramonlar/${day.answerSlug}`} variant="ghost" size="sm" className="min-h-[44px]">
              {t.talk(name)}
            </ButtonLink>
          )}
        </div>
        <p aria-live="polite" className="sr-only">
          {copied ? t.copied : ""}
        </p>

        <p className="mt-5 text-xs text-dust">{t.tomorrow}</p>
      </div>
    </Panel>
  );
}
