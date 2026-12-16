"use client";

import { type ReactNode, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { getClientId } from "@/lib/api";
import {
  isFinished,
  KIMBU_TXT,
  KimBuCache,
  KimBuDay,
  kimbuApi,
  readKimbuCache,
  tashkentToday,
} from "@/lib/kimbu";
import { useT } from "@/lib/lang";
import { ButtonLink } from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";
import Container from "@/components/ui/Container";

/** Kesh kaliti o'zgarmaydigan satr sifatida o'qiladi — useSyncExternalStore uchun barqaror qiymat. */
function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function cacheSnapshot(): string | null {
  try {
    const value = readKimbuCache(getClientId(), tashkentToday());
    return value ? JSON.stringify(value) : null;
  } catch {
    return null;
  }
}

/**
 * «Kim bu?» tizeri (B47) — bosh sahifada va /oyinlar da. Bugun o'ynab bo'lgan bola natijani
 * darhol (localStorage dan) ko'radi, keyin server holati keladi. API xato bersa yoki bugun
 * jumboq bo'lmasa (404) — hech narsa chizilmaydi: sahifa usiz ishlaydi.
 */
export default function KimBuTeaser({ asSection = false }: { asSection?: boolean } = {}) {
  const t = useT(KIMBU_TXT);
  const raw = useSyncExternalStore(subscribe, cacheSnapshot, () => null);
  const cached = useMemo(() => (raw ? (JSON.parse(raw) as KimBuCache) : null), [raw]);
  const [day, setDay] = useState<KimBuDay | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    kimbuApi
      .today()
      .then((d) => {
        if (live) setDay(d);
      })
      .catch(() => {
        if (live) setFailed(true);
      });
    return () => {
      live = false;
    };
  }, []);

  if (failed) return null;
  const status = day?.status ?? (cached && cached.status !== "PLAYING" ? cached.status : null);
  // O'yinlar zalida (asSection=false) server javobini kutayotganda joy oldindan band:
  // aks holda tizer keyin paydo bo'lib, o'yinlar to'rini ~200 px pastga surardi (CLS, W6.7).
  if (!status && !day && !asSection) {
    return (
      <Panel tone="steel" corners className="p-6">
        <div aria-hidden className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-base font-bold uppercase tracking-[0.08em] text-marble">{t.teaserTitle}</p>
            <div className="mt-3 h-3.5 w-56 max-w-full rounded-sm bg-steel-2/60" />
          </div>
          <div className="h-[44px] w-40 shrink-0 rounded-md bg-steel-2/40" />
        </div>
      </Panel>
    );
  }
  if (!status) return null;
  const attempts = day ? day.attemptsUsed : (cached?.attemptsUsed ?? 0);
  const done = day ? isFinished(day) : status !== "PLAYING";
  const wrong = day?.wrong.length ?? 0;

  let line: string;
  let action: string;
  if (done) {
    line = status === "SOLVED" ? t.teaserDone(attempts) : t.teaserFailed;
    action = t.teaserResult;
  } else {
    line = t.teaserText;
    action = wrong > 0 ? t.teaserContinue(Math.min(wrong + 1, 4)) : t.teaserGo;
  }

  const panel: ReactNode = (
    <Panel tone="steel" corners className="p-6">
      <div data-testid="kimbu-teaser" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-bold uppercase tracking-[0.08em] text-marble">
            {t.teaserTitle}
          </h2>
          <p className={`mt-2 text-sm ${done && status === "SOLVED" ? "text-feruza-bright" : "text-dust"}`}>{line}</p>
        </div>
        <ButtonLink href="/kim-bu" variant={done ? "steel" : "zar"} size="sm" className="min-h-[44px] shrink-0">
          {action}
        </ButtonLink>
      </div>
    </Panel>
  );
  // Bosh sahifa: bo'lim (bo'shliq va langar) faqat tizer chizilganda — aks holda 80 px bo'sh polosa qolardi
  if (!asSection) return panel;
  return (
    <section id="kim-bu" className="relative scroll-mt-24 py-10">
      <Container>{panel}</Container>
    </section>
  );
}
