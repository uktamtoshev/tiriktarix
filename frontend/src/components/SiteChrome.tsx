"use client";

import { ComponentType, lazy, ReactNode, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { api, getClientId, isTeacherApplicant, Profile, ProfileStats, Rank } from "@/lib/api";
import { read } from "@/lib/cache";
import { diffMedals, diffRank, loadBaseline, saveBaseline } from "@/lib/rewards";
import type { RewardItem } from "@/components/RewardCeremony";

/**
 * Marosim ekrani alohida bo'lak — faqat mukofot bo'lganda yuklanadi.
 * Bo'lak yuklanmasa (oflayn yoki deploydan keyin eski xesh), xato butun
 * sahifani yiqitmasin: marosim jim o'tkazib yuboriladi.
 */
const RewardCeremony = lazy<ComponentType<{ item: RewardItem; onClose: () => void }>>(() =>
  import("@/components/RewardCeremony").catch(() => ({ default: CeremonySkipped })),
);

function CeremonySkipped({ onClose }: { onClose: () => void }) {
  // StrictMode effektni ikki marta chaqiradi — navbatdan bittadan ortiq tushmasin
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    onClose();
  }, [onClose]);
  return null;
}

const RANKS_TTL_MS = 3_600_000;
/** Bir nechta «tirik-xp» ketma-ket kelsa, /stats bir marta so'raladi. */
const STATS_DEBOUNCE_MS = 1200;

function itemKey(i: RewardItem): string {
  if (i.kind === "streak") return `streak:${i.milestone}`;
  if (i.kind === "rank") return `rank:${i.rank.minLevel}`;
  return `medal:${i.medal.code}`;
}

/**
 * Mukofotlar kuzatuvchisi (B05, W4). Sahifa ochilganda va «tirik-xp» voqeasida
 * (sinov, film, sandiq) profilni so'raydi va uch manbani bitta navbatga yig'adi:
 *
 * - seriya bosqichi — serverdagi `pendingMilestone`;
 * - yangi unvon — oxirgi ko'rilgan unvon bilan farq (lib/rewards.ts);
 * - yangi medal — /stats dagi olingan nishonlar farqi; faqat XP rostdan oshganda.
 *
 * Bir vaqtda bitta marosim (avval seriya). Voqea marosim navbatga tushganda
 * «ko'rildi» deb yoziladi — bir voqea ikki marta chiqmaydi.
 */
export function RewardWatcher() {
  const [queue, setQueue] = useState<RewardItem[]>([]);
  const shown = useRef(new Set<string>());

  useEffect(() => {
    // Ariza bergan o'qituvchida bolalar mukofotlari yo'q
    if (isTeacherApplicant()) return;
    let cancelled = false;
    let lastXp: number | null = null;
    let statsTimer = 0;

    const push = (items: RewardItem[]) => {
      const fresh = items.filter((i) => !shown.current.has(itemKey(i)));
      if (fresh.length === 0 || cancelled) return;
      fresh.forEach((i) => shown.current.add(itemKey(i)));
      // Seriya — birinchi
      setQueue((q) => {
        // Ochiq marosim (q[0]) o'z joyida qoladi; kutayotganlar ichida seriya oldinda
        const [open, ...waiting] = q;
        const rest = [...waiting, ...fresh];
        const ordered = [...rest.filter((i) => i.kind === "streak"), ...rest.filter((i) => i.kind !== "streak")];
        return open ? [open, ...ordered] : ordered;
      });
    };

    const checkMedals = (clientId: string) => {
      api<ProfileStats>(`/api/profile/${clientId}/stats`)
        .then((stats) => {
          if (cancelled) return;
          const base = loadBaseline(clientId);
          const { fresh, medals } = diffMedals(base.medals, stats.achievements ?? []);
          saveBaseline(clientId, { ...loadBaseline(clientId), medals });
          if (fresh.length > 0) push([{ kind: "medal", medal: fresh[0], more: fresh.length - 1 }]);
        })
        .catch(() => {});
    };

    const check = () => {
      const clientId = getClientId();
      api<Profile>(`/api/profile/${clientId}`)
        .then(async (p) => {
          if (cancelled) return;
          const items: RewardItem[] = [];
          if (p.pendingMilestone > 0) items.push({ kind: "streak", milestone: p.pendingMilestone });

          const ranks = await read<Rank[]>("ranks", () => api<Rank[]>("/api/ranks"), RANKS_TTL_MS).catch(() => []);
          if (cancelled) return;
          const base = loadBaseline(clientId);
          const { promoted, rankMin } = diffRank(base.rankMin, ranks, p.level);
          if (rankMin !== base.rankMin) saveBaseline(clientId, { ...base, rankMin });
          if (promoted) items.push({ kind: "rank", rank: promoted, level: p.level });
          push(items);

          // Medallar: birinchi ko'rishda — jim asos; keyin faqat XP oshganda
          const xpGrew = lastXp !== null && p.xp > lastXp;
          lastXp = p.xp;
          if (base.medals === undefined || xpGrew) {
            window.clearTimeout(statsTimer);
            statsTimer = window.setTimeout(() => checkMedals(clientId), base.medals === undefined ? 0 : STATS_DEBOUNCE_MS);
          }
        })
        .catch(() => {});
    };

    check();
    window.addEventListener("tirik-xp", check);
    return () => {
      cancelled = true;
      window.clearTimeout(statsTimer);
      window.removeEventListener("tirik-xp", check);
    };
  }, []);

  const next = useCallback(() => setQueue((q) => q.slice(1)), []);
  const current = queue[0];
  if (!current) return null;
  return (
    <Suspense fallback={null}>
      <RewardCeremony key={itemKey(current)} item={current} onClose={next} />
    </Suspense>
  );
}

/**
 * Sayt qobig'ining ko'rinishini boshqaradi: boshqaruv paneli (/admin) va
 * o'qituvchi platformasi (/oqituvchi) o'z qobig'iga ega, shuning uchun u
 * yerda sayt sarlavhasi, maskot va futer ko'rsatilmaydi. Bolalar interfeysi
 * va kattalar ish quroli aralashmasligi kerak.
 *
 * {@code milestones} — shu qobiq ichida seriya bosqichi ekranini ham o'rnatadi
 * (layout'da faqat maskot yonidagi qobiqda; sarlavha qobig'ida emas).
 */
export default function SiteChrome({
  children,
  milestones = false,
}: {
  children: ReactNode;
  milestones?: boolean;
}) {
  const pathname = usePathname();
  // ota-ona sahifasi (B50) — kattalar uchun: bolalar sarlavhasi, maskot, o'rnatish banneri yo'q.
  // Header ham chizilmaydi — ota-ona brauzeri o'ziga bolalar profilini ochmaydi.
  if (pathname.startsWith("/admin") || pathname.startsWith("/oqituvchi") || pathname.startsWith("/ota-ona")) {
    return null;
  }
  return (
    <>
      {children}
      {milestones && <RewardWatcher />}
    </>
  );
}
