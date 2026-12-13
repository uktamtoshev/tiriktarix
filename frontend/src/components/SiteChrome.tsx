"use client";

import { ReactNode, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api, getClientId, isTeacherApplicant, Profile } from "@/lib/api";
import StreakMilestone from "@/components/StreakMilestone";

/**
 * Seriya bosqichi kuzatuvchisi (B05): sahifa ochilganda va «tirik-xp» voqeasida
 * (sinov, film, sandiq) profilni so'raydi; bayrami ko'rilmagan bosqich bo'lsa,
 * «muhr» ekranini ko'rsatadi. Yopilgan bosqich shu sessiyada qayta chiqmaydi —
 * server javobi kechiksa ham.
 */
export function StreakMilestoneWatcher() {
  const [milestone, setMilestone] = useState(0);
  const [dismissed, setDismissed] = useState(0);

  useEffect(() => {
    // Ariza bergan o'qituvchida seriya bayrami yo'q
    if (isTeacherApplicant()) return;
    let cancelled = false;
    const check = () =>
      api<Profile>(`/api/profile/${getClientId()}`)
        .then((p) => {
          if (!cancelled && p.pendingMilestone > 0) setMilestone(p.pendingMilestone);
        })
        .catch(() => {});
    check();
    window.addEventListener("tirik-xp", check);
    return () => {
      cancelled = true;
      window.removeEventListener("tirik-xp", check);
    };
  }, []);

  if (milestone <= 0 || milestone <= dismissed) return null;
  return (
    <StreakMilestone
      key={milestone}
      milestone={milestone}
      onClose={() => {
        setDismissed(milestone);
        setMilestone(0);
      }}
    />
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
      {milestones && <StreakMilestoneWatcher />}
    </>
  );
}
