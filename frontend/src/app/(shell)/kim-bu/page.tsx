"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api";
import { useBackdropEra } from "@/lib/backdrop";
import { KIMBU_TXT, KimBuDay, kimbuApi } from "@/lib/kimbu";
import { useT } from "@/lib/lang";
import KimBuGame from "@/components/kimbu/KimBuGame";
import OfflineNotice from "@/components/ui/OfflineNotice";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import SignInNotice, { needsSignIn } from "@/components/ui/SignInNotice";
import { SkeletonCards } from "@/components/ui/Skeleton";

type Load =
  | { state: "loading" }
  | { state: "ready"; day: KimBuDay }
  | { state: "none" }
  | { state: "signIn" }
  | { state: "error"; error: unknown };

/**
 * /kim-bu — «Kim bu?» kun jumbog'i (B47). Bir kunda butun mamlakat uchun bitta ajdod;
 * holat serverda, sahifa faqat uni ko'rsatadi. Fon — javob davri (u baribir 1-maslahat).
 */
export default function KimBuPage() {
  const t = useT(KIMBU_TXT);
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let live = true;
    kimbuApi
      .today()
      .then((day) => {
        if (live) setLoad({ state: "ready", day });
      })
      .catch((error: unknown) => {
        if (!live) return;
        if (error instanceof ApiError && error.status === 404) setLoad({ state: "none" });
        // 403: qurilmaning clientId si hisobga bog'langan, bola chiqib ketgan — kirish taklifi
        else if (needsSignIn(error)) setLoad({ state: "signIn" });
        else setLoad({ state: "error", error });
      });
    return () => {
      live = false;
    };
  }, [attempt]);

  useBackdropEra(load.state === "ready" ? load.day.hints.eraCode : null);

  const retry = () => {
    setLoad({ state: "loading" });
    setAttempt((n) => n + 1);
  };

  return (
    <div className="space-y-8">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {load.state === "loading" && <SkeletonCards count={1} />}

      {load.state === "none" && (
        <Panel tone="hollow" className="p-8 text-center">
          <p className="font-display text-sm uppercase tracking-[0.2em] text-marble">{t.none}</p>
        </Panel>
      )}

      {load.state === "signIn" && <SignInNotice title={t.signInTitle} />}

      {load.state === "error" && <OfflineNotice error={load.error} onRetry={retry} />}

      {/* Kun almashganda (yangilash) — yangi holat bilan qaytadan chiziladi */}
      {load.state === "ready" && <KimBuGame key={load.day.date} initial={load.day} />}
    </div>
  );
}
