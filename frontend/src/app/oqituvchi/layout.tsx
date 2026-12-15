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
import BottomSheet from "@/components/ui/BottomSheet";

const TXT = {
  uz: { loading: "Yuklanmoqda…", platform: "O'qituvchi platformasi", classes: "Sinflar", stats: "Statistika", battle: "Sinf jangi", guide: "Qo'llanma", profile: "Profil", signOut: "Chiqish", menu: "Menyu", close: "Yopish" },
  ru: { loading: "Загрузка…", platform: "Платформа учителя", classes: "Классы", stats: "Статистика", battle: "Битва класса", guide: "Памятка", profile: "Профиль", signOut: "Выйти", menu: "Меню", close: "Закрыть" },
  en: { loading: "Loading…", platform: "Teacher platform", classes: "Classes", stats: "Statistics", battle: "Class battle", guide: "Guide", profile: "Profile", signOut: "Sign out", menu: "Menu", close: "Close" },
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
  /** Telefonda (M11.1) bo'limlar pastdan chiquvchi varaqda — sarlavha bir qatorda qoladi. */
  const [menuOpen, setMenuOpen] = useState(false);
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
  if (!ready) return <div className="grid min-h-dvh place-items-center"><Spinner label={t.loading} /></div>;

  const links = [
    { href: "/oqituvchi", label: t.classes, active: pathname === "/oqituvchi" || pathname.startsWith("/oqituvchi/dars") || pathname.startsWith("/oqituvchi/sinf") },
    { href: "/oqituvchi/statistika", label: t.stats, active: pathname === "/oqituvchi/statistika" },
    { href: "/oqituvchi/jang", label: t.battle, active: pathname.startsWith("/oqituvchi/jang") },
    { href: "/oqituvchi/qollanma", label: t.guide, active: pathname.startsWith("/oqituvchi/qollanma") },
    { href: "/oqituvchi/profil", label: t.profile, active: pathname.startsWith("/oqituvchi/profil") },
  ];
  const signOut = () => {
    teacherSignOut();
    router.replace("/oqituvchi/kirish");
  };

  return (
    <div className="tt-print-bg min-h-dvh bg-obsidian text-parchment">
      <header className="tt-no-print print:hidden border-b border-zar/20 bg-basalt/70">
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-3">
          <Link href="/oqituvchi" className="flex items-center gap-3">
            <Logo size="sm" />
            <span className="hidden font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90 sm:block">
              {t.platform}
            </span>
          </Link>
          <nav className="ml-auto hidden flex-wrap items-center justify-end gap-x-3 text-[11px] font-semibold uppercase tracking-[0.2em] sm:gap-x-4 md:flex">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={`${NAV_LINK} ${l.active ? "text-zar-bright" : "text-dust hover:text-marble"}`}>
                {l.label}
              </Link>
            ))}
            <LangSwitch />
            <span className="hidden text-dust/70 sm:inline">{name}</span>
            <button onClick={signOut} className={`${NAV_LINK} text-dust hover:text-marble`}>{t.signOut}</button>
          </nav>
          {/* Qo'ng'iroqcha bitta (so'rovlar ikki marta ketmasin); telefonda yonida menyu tugmasi */}
          <div className="ml-auto flex items-center gap-2 md:ml-0">
            <NotificationBell mode="teacher" />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-zar/30 px-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-zar-bright md:hidden"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />
              </svg>
              {t.menu}
            </button>
          </div>
        </div>
      </header>
      <BottomSheet open={menuOpen} onClose={() => setMenuOpen(false)} title={name || t.platform} closeLabel={t.close}>
        <ul className="grid gap-2">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={() => setMenuOpen(false)}
                aria-current={l.active ? "page" : undefined}
                className={`flex min-h-12 items-center rounded-sm border px-4 text-sm font-medium ${
                  l.active ? "border-zar/50 bg-zar/12 text-zar-bright" : "border-steel-2 bg-steel/50 text-parchment"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-center gap-2 border-t border-steel-2 pt-4">
          <LangSwitch />
          <button onClick={signOut} className="min-h-11 flex-1 rounded-sm border border-steel-2 text-xs font-semibold uppercase tracking-[0.18em] text-dust">
            {t.signOut}
          </button>
        </div>
      </BottomSheet>
      <main className="mx-auto max-w-6xl px-4 py-8 print:max-w-none print:px-0 print:py-0">{children}</main>
    </div>
  );
}
