"use client";

/**
 * Ota-ona sahifasi (B50): tiriktarix.uz/ota-ona/{token}.
 *
 * Kirish va ro'yxatdan o'tish yo'q — havolaning o'zi kalit. Sahifa bolaning so'nggi
 * 7 kunini ko'rsatadi (ParentWeekCard). `?preview=1` — bolaning o'zi «Kartani ko'rish»
 * bilan ochgan: ko'rishlar soni oshmaydi va tepada «Ko'rinish» belgisi turadi.
 *
 * Holatlar: noto'g'ri shakldagi token (so'rovsiz) / yuklanmoqda / havola ishlamaydi (404) /
 * juda ko'p urinish (429) / aloqa yo'q / karta.
 */

import { Suspense, use, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ApiError } from "@/lib/api";
import { Texts, useT } from "@/lib/lang";
import { fetchParentCard, isTokenShape, type ParentCard } from "@/lib/parentLink";
import ParentWeekCard from "@/components/parent/ParentWeekCard";
import Badge from "@/components/ui/Badge";
import LangSwitch from "@/components/ui/LangSwitch";
import Logo from "@/components/ui/Logo";
import OfflineNotice from "@/components/ui/OfflineNotice";
import Panel from "@/components/ui/Panel";
import { SkeletonCards } from "@/components/ui/Skeleton";

const TXT: Texts<{
  loading: string;
  deadLink: string;
  deadHint: string;
  tooMany: string;
  preview: string;
}> = {
  uz: {
    loading: "Yuklanmoqda…",
    deadLink: "Havola ishlamaydi",
    deadHint: "Havola o'chirilgan yoki eskirgan. Farzandingizdan yangisini so'rang.",
    tooMany: "Juda ko'p urinish. Birozdan so'ng qayta oching.",
    preview: "Ko'rinish: ota-onang shunday ko'radi",
  },
  ru: {
    loading: "Загрузка…",
    deadLink: "Ссылка не работает",
    deadHint: "Ссылку отключили или заменили. Попросите у ребёнка новую.",
    tooMany: "Слишком много попыток. Откройте чуть позже.",
    preview: "Предпросмотр: так видят родители",
  },
  en: {
    loading: "Loading…",
    deadLink: "The link does not work",
    deadHint: "The link was turned off or replaced. Ask your child for a new one.",
    tooMany: "Too many attempts. Open it a little later.",
    preview: "Preview: this is how parents see it",
  },
  uk: {
    loading: "Завантаження…",
    deadLink: "Посилання не працює",
    deadHint: "Посилання вимкнули або замінили. Попросіть у дитини нове.",
    tooMany: "Забагато спроб. Відкрийте трохи пізніше.",
    preview: "Попередній перегляд: так бачать батьки",
  },
};

type Phase =
  | { kind: "loading" }
  | { kind: "dead" }
  | { kind: "tooMany" }
  | { kind: "network"; error: unknown }
  | { kind: "ready"; card: ParentCard };

/** Yuqori qator: belgi, nom va til tanlagich (UZ / ЎЗ / ÖZ / RU). */
function TopBar() {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <span className="flex min-w-0 items-center gap-2.5">
        <Logo size="sm" />
        <span className="truncate font-display text-sm font-bold uppercase tracking-[0.14em] text-marble">
          Tirik tarix
        </span>
      </span>
      <LangSwitch />
    </div>
  );
}

function DeadLink({ title, hint }: { title: string; hint?: string }) {
  return (
    <Panel corners className="p-6 text-center sm:p-8">
      <p aria-hidden className="text-4xl">
        🔒
      </p>
      <h1 className="mt-3 font-display text-xl font-bold text-marble sm:text-2xl">{title}</h1>
      {hint && <p className="mt-2 text-sm leading-relaxed text-parchment/85">{hint}</p>}
    </Panel>
  );
}

function ParentPage({ token }: { token: string }) {
  const t = useT(TXT);
  const preview = useSearchParams().get("preview") === "1";
  const valid = isTokenShape(token);
  const [phase, setPhase] = useState<Phase>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!valid) return;
    let cancelled = false;
    fetchParentCard(token, preview)
      .then((card) => {
        if (!cancelled) setPhase({ kind: "ready", card });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const status = error instanceof ApiError ? error.status : undefined;
        if (status === 404) setPhase({ kind: "dead" });
        else if (status === 429) setPhase({ kind: "tooMany" });
        else setPhase({ kind: "network", error });
      });
    return () => {
      cancelled = true;
    };
  }, [token, preview, valid, attempt]);

  function retry() {
    setPhase({ kind: "loading" });
    setAttempt((n) => n + 1);
  }

  let body;
  if (!valid || phase.kind === "dead") body = <DeadLink title={t.deadLink} hint={t.deadHint} />;
  else if (phase.kind === "tooMany") body = <DeadLink title={t.tooMany} />;
  else if (phase.kind === "network") body = <OfflineNotice error={phase.error} onRetry={retry} />;
  else if (phase.kind === "ready") body = <ParentWeekCard card={phase.card} />;
  else body = <SkeletonCards count={3} label={t.loading} />;

  return (
    <>
      <TopBar />
      {preview && valid && (
        <div className="mb-4">
          <Badge tone="dust">{t.preview}</Badge>
        </div>
      )}
      {body}
    </>
  );
}

export default function OtaOnaPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  return (
    <Suspense fallback={null}>
      <ParentPage token={token} />
    </Suspense>
  );
}
