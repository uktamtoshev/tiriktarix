"use client";

import Link from "next/link";
import { useTransitionLinkClick } from "@/lib/viewTransition";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { getClientId, getRole, getToken, isTeacherApplicant, logout, Role } from "@/lib/api";
import { useMyClass } from "@/lib/catalog";
import { useT } from "@/lib/lang";
import { useOnline } from "@/lib/online";
import { readBadgeCache } from "@/lib/todo";
import { useFocusIntoView, useKeyboardInset } from "@/lib/viewport";
import { bottomTabs, isTabActive, MORE_LINKS, type TabKey } from "@/lib/bottomNav";
import BottomSheet from "@/components/ui/BottomSheet";
import LangSwitch from "@/components/ui/LangSwitch";
import NotificationBell from "@/components/NotificationBell";

/**
 * Telefondagi pastki panel (M4.2–M4.4, Material 3 «navigation bar»).
 *
 * Faqat `md` dan tor ekranda: bosh barmoq yuqori o'ngdagi menyuga yetmaydi.
 * Beshta bo'lim — belgi + yozuv, faol bo'lim «pilyula» bilan. Beshinchisi
 * «Menyu»: qolgan bo'limlar, til, kirish/chiqish pastdan chiquvchi varaqda.
 *
 * Panel ostida joy ajratuvchi (spacer) turadi — sahifaning oxirgi qatori
 * panel ostida qolib ketmaydi. Ekran klaviaturasi ochilganda panel yashirinadi
 * (aks holda u klaviatura ustiga chiqib, yozuv maydonini to'sardi).
 */

const TXT = {
  uz: {
    navAria: "Asosiy bo'limlar",
    tab: {
      home: "Bosh sahifa",
      heroes: "Ajdodlar",
      tests: "Sinovlar",
      todo: "Vazifalar",
      profile: "Yutuqlar",
      menu: "Menyu",
    } as Record<TabKey | "menu", string>,
    more: {
      "/voqealar": "Voqealar",
      "/xaritalar": "Xaritalar",
      "/filmlar": "Filmlar",
      "/oyinlar": "O'yinlar",
      "/kim-bu": "Kun jumbog'i",
      "/bellashuv": "Bellashuv",
      "/kutubxona": "Kutubxona",
      "/albom": "Ajdodlar albomi",
      "/leaderboard": "Reyting",
      "/qurolxona": "Qurolxona",
      "/profil": "Yutuqlar",
      "/sinfim": "Mening sinfim",
      "/vazifalar": "Vazifalar",
    } as Record<string, string>,
    menuTitle: "Barcha bo'limlar",
    teacherPanel: "O'qituvchi paneli",
    signIn: "Kirish",
    signUp: "Ro'yxatdan o'tish",
    signOut: "Chiqish",
    close: "Yopish",
    todoAria: (n: number) => `Vazifalar — ${n} ta`,
  },
  ru: {
    navAria: "Основные разделы",
    tab: {
      home: "Главная",
      heroes: "Предки",
      tests: "Испытания",
      todo: "Задания",
      profile: "Достижения",
      menu: "Меню",
    } as Record<TabKey | "menu", string>,
    more: {
      "/voqealar": "События",
      "/xaritalar": "Карты",
      "/filmlar": "Фильмы",
      "/oyinlar": "Игры",
      "/kim-bu": "Загадка дня",
      "/bellashuv": "Дуэли",
      "/kutubxona": "Библиотека",
      "/albom": "Альбом предков",
      "/leaderboard": "Рейтинг",
      "/qurolxona": "Оружейная",
      "/profil": "Достижения",
      "/sinfim": "Мой класс",
      "/vazifalar": "Задания",
    } as Record<string, string>,
    menuTitle: "Все разделы",
    teacherPanel: "Панель учителя",
    signIn: "Войти",
    signUp: "Регистрация",
    signOut: "Выйти",
    close: "Закрыть",
    todoAria: (n: number) => `Задания — ${n}`,
  },
  en: {
    navAria: "Main sections",
    tab: {
      home: "Home",
      heroes: "Ancestors",
      tests: "Challenges",
      todo: "Assignments",
      profile: "Achievements",
      menu: "Menu",
    } as Record<TabKey | "menu", string>,
    more: {
      "/voqealar": "Events",
      "/xaritalar": "Maps",
      "/filmlar": "Films",
      "/oyinlar": "Games",
      "/kim-bu": "Riddle of the day",
      "/bellashuv": "Duels",
      "/kutubxona": "Library",
      "/albom": "Ancestors' album",
      "/leaderboard": "Leaderboard",
      "/qurolxona": "Armoury",
      "/profil": "Achievements",
      "/sinfim": "My class",
      "/vazifalar": "Assignments",
    } as Record<string, string>,
    menuTitle: "All sections",
    teacherPanel: "Teacher panel",
    signIn: "Sign in",
    signUp: "Sign up",
    signOut: "Sign out",
    close: "Close",
    todoAria: (n: number) => `Assignments — ${n}`,
  },
};

const ICONS: Record<TabKey | "menu", ReactNode> = {
  home: <path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h5v-5.5h3V20h5V9.5" />,
  heroes: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6" />
    </>
  ),
  tests: <path d="M14.5 4 20 9.5 10 19.5H4.5V14L14.5 4ZM12.5 6l5.5 5.5" />,
  todo: (
    <>
      <rect x="5" y="4" width="14" height="16" rx="1.5" />
      <path d="m8.5 10 1.6 1.6L13 8.7M8.5 15.5h7" />
    </>
  ),
  profile: <path d="M12 3.5 14.4 9l5.9.5-4.5 3.9 1.4 5.8L12 16.1 6.8 19.2l1.4-5.8L3.7 9.5 9.6 9 12 3.5Z" />,
  menu: <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />,
};

function Icon({ name }: { name: TabKey | "menu" }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      {ICONS[name]}
    </svg>
  );
}

const PILL = "flex h-8 w-14 items-center justify-center rounded-full transition-colors";

export default function BottomNav() {
  const t = useT(TXT);
  const pathname = usePathname();
  const onNav = useTransitionLinkClick();
  const online = useOnline();
  const keyboard = useKeyboardInset();
  // Fokusdagi maydon klaviatura ortida qolmasin (M5.5) — panel har sahifada turadi
  useFocusIntoView();
  // Panel bor — yopishqoq elementlar uning ustida (globals.css, html[data-bnav])
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-bnav", "");
    return () => root.removeAttribute("data-bnav");
  }, []);
  // Klaviatura ochiq — panel yashirin: yopishqoq maydonlar pastga tushadi (globals.css, --bottom-nav)
  useEffect(() => {
    const root = document.documentElement;
    if (keyboard > 0) root.setAttribute("data-kb", "");
    else root.removeAttribute("data-kb");
    return () => root.removeAttribute("data-kb");
  }, [keyboard]);
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<{ signedIn: boolean; role: Role | null; applicant: boolean }>({
    signedIn: false,
    role: null,
    applicant: false,
  });
  const [todo, setTodo] = useState(0);
  const { inClass } = useMyClass();

  // Sessiya belgilari localStorage'da: sahifa almashganda qayta o'qiladi (Header kabi)
  useEffect(() => {
    let live = true;
    void Promise.resolve().then(() => {
      if (live) setSession({ signedIn: Boolean(getToken()), role: getRole(), applicant: isTeacherApplicant() });
    });
    return () => {
      live = false;
    };
  }, [pathname]);

  // Vazifalar belgisi: Header so'rab keshga yozadi va «tt-badge» voqeasini yuboradi
  useEffect(() => {
    const fromCache = () => setTodo(readBadgeCache(getClientId())?.count ?? 0);
    const first = window.setTimeout(fromCache, 0);
    const onBadge = (e: Event) => {
      const n = (e as CustomEvent<unknown>).detail;
      if (typeof n === "number") setTodo(n);
    };
    window.addEventListener("tt-badge", onBadge);
    return () => {
      window.clearTimeout(first);
      window.removeEventListener("tt-badge", onBadge);
    };
  }, [pathname]);

  // Bo'lim almashganda varaq yopiladi
  useEffect(() => {
    const id = window.setTimeout(() => setOpen(false), 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  const pupil = session.role === null || session.role === "USER";
  const tabs = bottomTabs(inClass && pupil && !session.applicant);
  const tabHrefs = new Set(tabs.map((tab) => tab.href));
  const more = MORE_LINKS.filter((href) => !tabHrefs.has(href) && (inClass || (href !== "/sinfim" && href !== "/vazifalar")));
  const showTodoOnMenu = inClass && todo > 0 && !tabHrefs.has("/vazifalar");
  const signUpHref = "/royxat";

  function signOut() {
    logout();
    window.location.href = "/";
  }

  return (
    <>
      {/* Panel balandligiga teng joy — sahifa oxiri panel ostida qolmasin */}
      <div aria-hidden data-bnav-spacer className="h-[calc(4rem+env(safe-area-inset-bottom))] md:hidden" />
      <nav
        aria-label={t.navAria}
        data-testid="bottom-nav"
        // W6.1: pastki panel sahifalar orasida joyida turadi
        style={{ viewTransitionName: "tt-bnav" }}
        className={`tt-steel-surface fixed inset-x-0 bottom-0 z-40 border-t border-zar/25 pb-safe shadow-[0_-12px_32px_-16px_rgba(0,0,0,0.9)] transition-transform duration-200 md:hidden ${
          keyboard > 0 ? "translate-y-full" : ""
        }`}
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {tabs.map((tab) => {
            const active = isTabActive(tab.key, pathname);
            const badge = tab.key === "todo" && todo > 0 ? todo : 0;
            return (
              <li key={tab.key} className="min-w-0">
                <Link
                  href={tab.href}
                  onClick={onNav}
                  aria-current={active ? "page" : undefined}
                  aria-label={badge ? t.todoAria(badge) : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold leading-none ${
                    active ? "text-zar-bright" : "text-dust"
                  }`}
                >
                  <span className={`relative ${PILL} ${active ? "bg-zar/20" : ""}`}>
                    <Icon name={tab.key} />
                    {badge > 0 && (
                      <span className="absolute -top-1 end-2 grid h-4 min-w-4 place-items-center rounded-full bg-qon px-1 text-[10px] font-bold text-white">
                        {badge > 9 ? "9+" : badge}
                      </span>
                    )}
                  </span>
                  <span className="max-w-full truncate px-0.5">{t.tab[tab.key]}</span>
                </Link>
              </li>
            );
          })}
          <li className="min-w-0">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-expanded={open}
              aria-haspopup="dialog"
              className={`flex h-full w-full flex-col items-center justify-center gap-0.5 text-[11px] font-semibold leading-none ${
                open ? "text-zar-bright" : "text-dust"
              }`}
            >
              <span className={`relative ${PILL} ${open ? "bg-zar/20" : ""}`}>
                <Icon name="menu" />
                {showTodoOnMenu && <span aria-hidden data-testid="menu-dot" className="absolute -top-0.5 end-3 h-2.5 w-2.5 rounded-full bg-qon" />}
              </span>
              <span className="max-w-full truncate px-0.5">{t.tab.menu}</span>
            </button>
          </li>
        </ul>
      </nav>

      <BottomSheet open={open} onClose={() => setOpen(false)} title={t.menuTitle} closeLabel={t.close}>
        <ul className="grid grid-cols-2 gap-2">
          {more.map((href) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-12 items-center justify-between gap-2 rounded-sm border px-3 py-2 text-sm font-medium transition ${
                    active ? "border-zar/50 bg-zar/12 text-zar-bright" : "border-steel-2 bg-steel/50 text-parchment hover:border-zar/40"
                  }`}
                >
                  <span className="min-w-0">{t.more[href]}</span>
                  {href === "/vazifalar" && todo > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-qon px-1 text-[11px] font-bold text-white">{todo}</span>
                  )}
                </Link>
              </li>
            );
          })}
          {!pupil && (
            <li className="col-span-2">
              <Link href="/oqituvchi" className="flex min-h-12 items-center rounded-sm border border-zar/40 bg-zar/10 px-3 text-sm font-medium text-zar-bright">
                🎓 {t.teacherPanel}
              </Link>
            </li>
          )}
        </ul>

        {session.signedIn && (
          <div className="mt-3">
            <NotificationBell mode="pupil" variant="row" />
          </div>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-steel-2 pt-4">
          <LangSwitch />
          {session.signedIn ? (
            <button onClick={signOut} className="min-h-11 flex-1 rounded-sm border border-steel-2 px-4 text-xs font-semibold uppercase tracking-[0.18em] text-dust">
              {t.signOut}
            </button>
          ) : online ? (
            <div className="flex w-full gap-2">
              <Link href="/kirish" onClick={() => setOpen(false)} className="flex min-h-11 flex-1 items-center justify-center rounded-sm border border-steel-2 text-xs font-semibold uppercase tracking-[0.1em] text-marble">
                {t.signIn}
              </Link>
              <Link href={signUpHref} onClick={() => setOpen(false)} className="flex min-h-11 flex-1 items-center justify-center rounded-sm bg-zar text-xs font-semibold uppercase tracking-[0.1em] text-obsidian">
                {t.signUp}
              </Link>
            </div>
          ) : null}
        </div>
      </BottomSheet>
    </>
  );
}
