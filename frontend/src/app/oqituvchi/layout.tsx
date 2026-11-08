"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { adoptSiteSession, fetchTeacherName, getTeacherName, getTeacherToken, teacherApi, TeacherApiError, teacherSignOut } from "@/lib/teacher";
import { useT } from "@/lib/lang";
import Logo from "@/components/ui/Logo";
import LangSwitch from "@/components/ui/LangSwitch";
import NotificationBell from "@/components/NotificationBell";
import { Spinner } from "@/components/admin/ui";

const TXT = {
  uz: { loading: "Yuklanmoqda…", platform: "O'qituvchi platformasi", classes: "Sinflar", stats: "Statistika", battle: "Sinf jangi", guide: "Qo'llanma", profile: "Profil", signOut: "Chiqish" },
  ru: { loading: "Загрузка…", platform: "Платформа учителя", classes: "Классы", stats: "Статистика", battle: "Битва класса", guide: "Памятка", profile: "Профиль", signOut: "Выйти" },
};

/**
 * O'qituvchi platformasining qobig'i (V320).
 *
 * Bolalar saytidan ATAYLAB ajratilgan — xuddi /admin kabi: maskot, o'yin
 * navigatsiyasi va darvozalar yo'q. Bu ish quroli: sinflar va o'quvchilar
 * haqida ma'lumot. Sessiya shu yerda tekshiriladi: token yaroqsiz bo'lsa,
 * hamma sahifadan /oqituvchi/kirish ga qaytariladi.
 *
 * Sayt sarlavhasi bu yerda yo'q, shuning uchun til tanlagich (UZ | RU)
 * o'z sarlavhasida turadi — saytdagi bilan bitta saqlangan tanlov (V335).
 */
/** Nav havolasi: tap-zona >= 44 px, matn bo'linmaydi (ruscha nomlar uzun). */
const NAV_LINK = "inline-flex min-h-[44px] items-center whitespace-nowrap";

export default function OqituvchiLayout({ children }: { children: ReactNode }) {
  const t = useT(TXT);
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const isLogin = pathname === "/oqituvchi/kirish";

  useEffect(() => {
    if (isLogin) return;
    if (!getTeacherToken()) {
      // Panel tokeni yo'q, lekin saytga o'qituvchi/admin hisobi bilan
      // kirilgan — o'sha sessiya qarz olinadi, login formasi ko'rsatilmaydi (B51).
      if (!adoptSiteSession()) {
        router.replace("/oqituvchi/kirish");
        return;
      }
      // Ism alohida so'raladi; ADMIN da profil yo'q — bo'sh qoladi
      fetchTeacherName().then((n) => {
        if (n) setName(n);
      });
    }
    // Token bor — hali yaroqlimi? Sinflar ro'yxati eng arzon tekshiruv.
    teacherApi("/api/teacher/classes")
      .then(() => {
        setName(getTeacherName() || "");
        setReady(true);
      })
      .catch((e) => {
        if (e instanceof TeacherApiError && e.unauthorized) {
          // Yaroqsiz token qarz olingan bo'lsa, sayt sessiyasi ham yopiladi —
          // aks holda /oqituvchi/kirish uni qayta qarz olib, sikl bo'lardi
          teacherSignOut();
          router.replace("/oqituvchi/kirish");
        } else {
          setReady(true);
        }
      });
  }, [isLogin, pathname, router]);

  if (isLogin) return <>{children}</>;
  if (!ready) return <div className="grid min-h-screen place-items-center"><Spinner label={t.loading} /></div>;

  const signOut = () => {
    teacherSignOut();
    router.replace("/oqituvchi/kirish");
  };

  return (
    <div className="tt-print-bg min-h-screen bg-obsidian text-parchment">
      <header className="tt-no-print print:hidden border-b border-zar/20 bg-basalt/70">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3">
          <Link href="/oqituvchi" className="flex items-center gap-3">
            <Logo size="sm" />
            <span className="hidden font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90 sm:block">
              {t.platform}
            </span>
          </Link>
          <nav className="ml-auto flex flex-wrap items-center justify-end gap-x-3 sm:gap-x-4 text-[11px] font-semibold uppercase tracking-[0.2em]">
            <Link href="/oqituvchi" className={`${NAV_LINK} ${pathname === "/oqituvchi" || pathname.startsWith("/oqituvchi/dars") ? "text-zar-bright" : "text-dust hover:text-marble"}`}>
              {t.classes}
            </Link>
            <Link
              href="/oqituvchi/statistika"
              className={`${NAV_LINK} ${pathname === "/oqituvchi/statistika" ? "text-zar-bright" : "text-dust hover:text-marble"}`}
            >
              {t.stats}
            </Link>
            <Link
              href="/oqituvchi/jang"
              className={`${NAV_LINK} ${pathname.startsWith("/oqituvchi/jang") ? "text-zar-bright" : "text-dust hover:text-marble"}`}
            >
              {t.battle}
            </Link>
            <Link
              href="/oqituvchi/qollanma"
              className={`${NAV_LINK} ${pathname.startsWith("/oqituvchi/qollanma") ? "text-zar-bright" : "text-dust hover:text-marble"}`}
            >
              {t.guide}
            </Link>
            <Link
              href="/oqituvchi/profil"
              className={`${NAV_LINK} ${pathname.startsWith("/oqituvchi/profil") ? "text-zar-bright" : "text-dust hover:text-marble"}`}
            >
              {t.profile}
            </Link>
            <NotificationBell mode="teacher" />
            <LangSwitch />
            <span className="hidden text-dust/70 sm:inline">{name}</span>
            <button onClick={signOut} className={`${NAV_LINK} text-dust hover:text-marble`}>{t.signOut}</button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 print:max-w-none print:px-0 print:py-0">{children}</main>
    </div>
  );
}
