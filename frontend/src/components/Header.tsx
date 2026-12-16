"use client";

import Link from "next/link";
import { isViewTransitionRunning, useTransitionLinkClick, wasViewTransitionNavigation } from "@/lib/viewTransition";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { fetchTodo, getClientId, getRole, getToken, isTeacherApplicant, logout, Role } from "@/lib/api";
import { useAvatar, useMyClass, useProfile } from "@/lib/catalog";
import { useMotionLevel } from "@/lib/lite";
import { useOnline } from "@/lib/online";
import { invalidate } from "@/lib/cache";
import CharacterLazy from "@/components/art/CharacterLazy";
import Logo from "@/components/ui/Logo";
import NavSunburst from "@/components/ui/NavSunburst";
import { isMenuTransition, sectionOf } from "@/lib/nav";
import LangSwitch from "@/components/ui/LangSwitch";
import MascotImage from "@/components/mascots/MascotImage";
import { isMascot } from "@/lib/mascots";
import { Star } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import StreakBanner from "@/components/StreakBanner";
import NotificationBell from "@/components/NotificationBell";
import { badgeCount, readBadgeCache, writeBadgeCache } from "@/lib/todo";
import { rankText } from "@/lib/pickText";

/**
 * Bo'limlar tartibi. Yozuvlar TXT dan olinadi — manzillar esa hech qachon
 * tarjima qilinmaydi: havolalar ulashiladi va ular ikkala tilda bir xil.
 */
const NAV = [
  "/qahramonlar",
  "/voqealar",
  "/xaritalar",
  "/filmlar",
  "/testlar",
  "/bellashuv",
  "/kutubxona",
  "/qurolxona",
] as const;

const TXT = {
  ru: {
    tagline: "Живая история",
    home: "Главная",
    homeAria: "Tirik tarix, Живая история — главная",
    nav: {
      "/qahramonlar": "Предки",
      "/voqealar": "События",
      "/xaritalar": "Карты",
      "/filmlar": "Фильмы",
      "/testlar": "Испытания",
      "/bellashuv": "Дуэли",
      "/kutubxona": "Библиотека",
      "/qurolxona": "Оружейная",
    } as Record<string, string>,
    achievements: "Достижения",
    myClass: "Мой класс",
    todo: "Задания",
    todoAria: (n: number) => (n > 0 ? `Задания — ${n}` : "Задания"),
    letters: "Письма учителя",
    lettersAria: (n: number) => `Письма от учителя: ${n}`,
    teacherPanel: "Панель учителя",
    days: "дн.",
    streakAria: (n: number) => `Серия: ${n} дн.`,
    shieldsAria: (n: number) => `Щитов: ${n}`,
    streakToday: "Сегодня ты занимался — серия сохранена",
    streakNotYet: "Сегодня ты ещё не занимался",
    level: (n: number) => `${n}-й уровень`,
    myHero: "Мой герой",
    signOut: "Выйти",
    signIn: "Войти",
    signUp: "Регистрация",
    openMenu: "Открыть меню",
    closeMenu: "Закрыть меню",
    offline: "Без интернета",
    offlineShort: "Офлайн",
  },
  en: {
    tagline: "Living History",
    home: "Home",
    homeAria: "Tirik tarix, Living History — home",
    nav: {
      "/qahramonlar": "Ancestors",
      "/voqealar": "Events",
      "/xaritalar": "Maps",
      "/filmlar": "Films",
      "/testlar": "Challenges",
      "/bellashuv": "Duels",
      "/kutubxona": "Library",
      "/qurolxona": "Armoury",
    } as Record<string, string>,
    achievements: "Achievements",
    myClass: "My class",
    todo: "Assignments",
    todoAria: (n: number) => (n > 0 ? `Assignments — ${n}` : "Assignments"),
    letters: "Teacher's letters",
    lettersAria: (n: number) => `Letters from the teacher: ${n}`,
    teacherPanel: "Teacher panel",
    days: "d.",
    streakAria: (n: number) => `Streak: ${n} d.`,
    shieldsAria: (n: number) => `Shields: ${n}`,
    streakToday: "You practised today — the streak is saved",
    streakNotYet: "You have not practised today yet",
    level: (n: number) => `Level ${n}`,
    myHero: "My hero",
    signOut: "Sign out",
    signIn: "Sign in",
    signUp: "Sign up",
    openMenu: "Open the menu",
    closeMenu: "Close the menu",
    offline: "No internet",
    offlineShort: "Offline",
  },
  uz: {
    tagline: "Jonli tarix",
    home: "Bosh sahifa",
    homeAria: "Tirik tarix, Jonli tarix — bosh sahifa",
    nav: {
      "/qahramonlar": "Ajdodlar",
      "/voqealar": "Voqealar",
      "/xaritalar": "Xaritalar",
      "/filmlar": "Filmlar",
      "/testlar": "Sinovlar",
      "/bellashuv": "Bellashuv",
      "/kutubxona": "Kutubxona",
      "/qurolxona": "Qurolxona",
    } as Record<string, string>,
    achievements: "Yutuqlar",
    myClass: "Mening sinfim",
    todo: "Vazifalar",
    todoAria: (n: number) => (n > 0 ? `Vazifalar — ${n} ta` : "Vazifalar"),
    letters: "Ustoz xatlari",
    lettersAria: (n: number) => `Ustozdan xatlar: ${n} ta`,
    teacherPanel: "O'qituvchi paneli",
    days: "kun",
    streakAria: (n: number) => `Seriya: ${n} kun`,
    shieldsAria: (n: number) => `Qalqon: ${n} ta`,
    streakToday: "Bugun shug'ullanding — seriya saqlandi",
    streakNotYet: "Bugun hali shug'ullanmading",
    level: (n: number) => `${n}-daraja`,
    myHero: "Mening qahramonim",
    signOut: "Chiqish",
    signIn: "Kirish",
    signUp: "Ro'yxatdan o'tish",
    openMenu: "Menyuni ochish",
    closeMenu: "Menyuni yopish",
    offline: "Internetsiz rejim",
    offlineShort: "Oflayn",
  },
  uk: {
    tagline: "Жива історія",
    home: "Головна",
    homeAria: "Tirik tarix, Жива історія — головна",
    nav: {
      "/qahramonlar": "Предки",
      "/voqealar": "Події",
      "/xaritalar": "Карти",
      "/filmlar": "Фільми",
      "/testlar": "Випробування",
      "/bellashuv": "Дуелі",
      "/kutubxona": "Бібліотека",
      "/qurolxona": "Зброярня",
    } as Record<string, string>,
    achievements: "Досягнення",
    myClass: "Мій клас",
    todo: "Завдання",
    todoAria: (n: number) => (n > 0 ? `Завдання — ${n}` : "Завдання"),
    letters: "Листи вчителя",
    lettersAria: (n: number) => `Листи від вчителя: ${n}`,
    teacherPanel: "Панель учителя",
    days: "дн.",
    streakAria: (n: number) => `Серія: ${n} дн.`,
    shieldsAria: (n: number) => `Щитів: ${n}`,
    streakToday: "Сьогодні ти займався — серію збережено",
    streakNotYet: "Сьогодні ти ще не займався",
    level: (n: number) => `${n}-й рівень`,
    myHero: "Мій герой",
    signOut: "Вийти",
    signIn: "Увійти",
    signUp: "Реєстрація",
    openMenu: "Відкрити меню",
    closeMenu: "Закрити меню",
    offline: "Без інтернету",
    offlineShort: "Офлайн",
  },
};

function isActive(href: string, pathname: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** Medalyon aylanish vaqti — globals.css dagi tt-vault-spin bilan bir xil. */
const VAULT_SPIN_MS = 900;
/** O'rtacha Android uchun qisqartirilgan aylanish — globals.css dagi tt-vault-spin-short bilan bir xil. */
const VAULT_SPIN_SHORT_MS = 450;

/** O'tish pardasining uzunligi — globals.css dagi tt-nav-* bilan bir xil. */
const SUN_BURST_MS = 1700;

/** Sarlavhadagi tugmalar — bir xil o'lcham, ikki xil ohang. */
const HEADER_BTN =
  // W6.4 dan istisno: 1280 px da sakkiz bo'lim + tugmalar bir qatorga sig'ishi uchun 10 px qoldi
  // (bular faqat keng ekranda; Lighthouse o'qilishi telefon ko'rinishini o'lchaydi).
  "shrink-0 whitespace-nowrap rounded-sm px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] transition";
const HEADER_BTN_QUIET =
  "border border-steel-2 bg-steel/70 text-dust hover:border-zar/50 hover:text-marble";
const HEADER_BTN_GOLD =
  "border border-zar bg-[linear-gradient(160deg,#c8a247,#7a5f1c)] font-bold text-obsidian shadow-[0_8px_20px_-10px_rgba(200,162,71,0.95)] hover:brightness-110";

export default function Header() {
  const t = useT(TXT);
  const { lang } = useLang();
  const pathname = usePathname();
  const onNav = useTransitionLinkClick();
  const router = useRouter();
  // Profil va avatar umumiy keshdan (lib/catalog.tsx): sahifa almashganda qayta so'ralmaydi
  const profileData = useProfile().data ?? null;
  const avatar = useAvatar().data ?? null;
  const motionLevel = useMotionLevel();
  /** Internet bormi (B38): yo'q bo'lsa XP/seriya o'rniga «Internetsiz rejim» belgisi. */
  const online = useOnline();
  /** O'qituvchilik arizasi bergan hisob (hali USER): bolalar mexanikasi yashiriladi. */
  const [applicant, setApplicant] = useState(false);
  const profile = applicant ? null : profileData;
  /*
    «Ro'yxatdan o'tish» (B34): XP si yo'q mehmon qisqa «Boshlash» oqimiga (birinchi g'alaba, keyin
    taxallus va parol) boradi; XP to'plagan mehmon — odatiy to'liq shaklga. Profil hali kelmagan
    bo'lsa ham odatiy shakl: noma'lum holatda bolani yo'ldan adashtirmaymiz.
  */
  const signUpHref = profile && profile.xp === 0 ? "/boshlash" : "/royxat";
  const [menuOpen, setMenuOpen] = useState(false);
  /* M4.7: burger menyu ochiq — orqa fon aylanmaydi (menyuning o'zi aylanadi) */
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);
  const [scrolled, setScrolled] = useState(false);
  // Telefonda (M4.6) pastga aylantirilganda sarlavha yashirinadi, yuqoriga — qaytadi
  const [tucked, setTucked] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  /* Sarlavhaning ko'rinadigan balandligi `--header-h` (M8.2): yopishqoq qatorlar
     (test progressi) sarlavha qaytganda uning ostiga kirib qolmasin. Yashirilganda 0. */
  useEffect(() => {
    const root = document.documentElement;
    const hidden = tucked && !menuOpen && window.matchMedia?.("(max-width: 767px)")?.matches;
    root.style.setProperty("--header-h", hidden ? "0px" : `${headerRef.current?.offsetHeight ?? 0}px`);
  }, [tucked, menuOpen, scrolled]);
  useEffect(() => () => void document.documentElement.style.removeProperty("--header-h"), []);
  /** Hisobga kirganmi — «Chiqish» yoki «Ro'yxatdan o'tish» ko'rsatiladi. */
  const [signedIn, setSignedIn] = useState(false);
  /** Sessiya roli — TEACHER/ADMIN bo'lsa «O'qituvchi paneli» havolasi (B51). Faqat ko'rsatish uchun. */
  const [role, setRole] = useState<Role>("USER");
  const prevXp = useRef(0);
  const [xpBumped, setXpBumped] = useState(false);
  const [vaultSpinning, setVaultSpinning] = useState(false);
  const vaultTimer = useRef<number | null>(null);
  const [navBurst, setNavBurst] = useState(false);
  const burstTimer = useRef<number | null>(null);
  /** «Vazifalar» belgisidagi son (B28): muddati o'tgan + yaqin topshiriqlar + topishmoq + seriya. */
  const [todoCount, setTodoCount] = useState(0);
  /** Qo'ng'iroqchadagi o'qilmaganlar: telefonda belgi bo'lmagani uchun burgerda nuqta ko'rsatiladi. */
  const [bellUnread, setBellUnread] = useState(0);

  /*
    Internet qaytganda profil qayta so'raladi (B38): oflayn paytda eskirgan XP/seriya
    ekranda qolmasin. Birinchi chizilishda (hali oflayn bo'lmagan) kesh tegilmaydi.
  */
  const wasOffline = useRef(false);
  useEffect(() => {
    if (!online) {
      wasOffline.current = true;
    } else if (wasOffline.current) {
      wasOffline.current = false;
      invalidate("profile:");
    }
  }, [online]);

  /*
    Sinfga bog'liq bo'limlar («Mening sinfim», «Vazifalar») faqat sinfdagi bolaga ko'rinadi:
    maktabsiz, oddiy hisobga ular kerak emas. Sinfga qo'shilish — o'qituvchi havolasi/QR
    (/sinfim?kod=…) orqali; sahifaning o'zi manzil bo'yicha ochiq qoladi.
  */
  const { inClass } = useMyClass(signedIn && role === "USER" && !applicant);

  /** Ochilmagan o'qituvchi xatlari (B30): profil javobidan; kirmagan mehmonda yo'q. */
  const unseenAwards = signedIn ? (profile?.unseenAwards ?? 0) : 0;

  useEffect(() => {
    return () => {
      if (vaultTimer.current) window.clearTimeout(vaultTimer.current);
      if (burstTimer.current) window.clearTimeout(burstTimer.current);
    };
  }, []);

  /*
    «Quyosh pardasi» faqat bosh menyuga qaytilganda ochiladi:
    belgi aylanib kattalashadi, so'ng oq quyosh butun ekranni yoritadi
    (NavSunburst). Qaror qoidasi — `lib/nav.ts` da, u yerda sinovi ham bor.
  */
  const section = sectionOf(pathname);
  const prevSection = useRef<string | null>(null);
  // Effekt faqat bo'lim o'zgarganda ishlaydi — daraja uchun ref (bog'liqlikka qo'shilmasin)
  const motionLevelRef = useRef(motionLevel);
  useEffect(() => {
    motionLevelRef.current = motionLevel;
  }, [motionLevel]);

  useEffect(() => {
    const from = prevSection.current;
    prevSection.current = section;
    if (!isMenuTransition(from, section)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // View transition ketayotgan bo'lsa — mazmun o'zi silliq almashadi, ikkinchi effekt kerak emas (W6.1)
    if (isViewTransitionRunning() || wasViewTransitionNavigation(window.location.pathname)) return;
    // «Quyosh pardasi» faqat to'liq harakat darajasida (sust va o'rtacha qurilmada yo'q)
    if (motionLevelRef.current !== "full") return;
    // setState taymer ichida — effekt tanasida sinxron chaqirilmasin
    const start = window.setTimeout(() => setNavBurst(true), 0);
    burstTimer.current = window.setTimeout(() => setNavBurst(false), SUN_BURST_MS);
    return () => {
      window.clearTimeout(start);
      if (burstTimer.current) window.clearTimeout(burstTimer.current);
    };
  }, [section]);

  /** Gerb — seyf eshigi: avval shturval aylanadi, keyin bosh sahifa «ochiladi». */
  const openVault = (e: React.MouseEvent) => {
    setMenuOpen(false);
    // Harakat qisqartirilgan yoki engil rejimda animatsiyasiz — Link o'zi o'tadi
    if (motionLevel === "none" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (vaultSpinning) return;
    setVaultSpinning(true);
    vaultTimer.current = window.setTimeout(() => {
      setVaultSpinning(false);
      if (pathname !== "/") {
        router.push("/");
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }, motionLevel === "short" ? VAULT_SPIN_SHORT_MS : VAULT_SPIN_MS);
  };

  /*
    Sessiya belgilari (kirdimi, roli, ariza berganmi) — localStorage'dan, so'rovsiz.
    Sahifa almashganda va XP voqeasida qayta o'qiladi: kirish/chiqish shu orqali ko'rinadi.
    Profil va avatar esa umumiy keshdan keladi (useProfile/useAvatar) — o'tishlarda tarmoq yo'q.
  */
  useEffect(() => {
    const sync = () => {
      setSignedIn(Boolean(getToken()));
      setRole(getRole());
      setApplicant(isTeacherApplicant());
    };
    // setState mikrovazifada — effekt tanasida sinxron chaqirilmasin
    let live = true;
    void Promise.resolve().then(() => {
      if (live) sync();
    });
    window.addEventListener("tirik-xp", sync);
    return () => {
      live = false;
      window.removeEventListener("tirik-xp", sync);
    };
  }, [pathname]);

  /* XP oshganda belgi sakraydi (avval har so'rovdan keyin edi; endi kesh yangilanganda). */
  const xpNow = profileData?.xp;
  useEffect(() => {
    if (xpNow === undefined) return;
    const bumped = xpNow > prevXp.current && prevXp.current > 0;
    prevXp.current = xpNow;
    if (!bumped) return;
    window.setTimeout(() => setXpBumped(true), 0);
    window.setTimeout(() => setXpBumped(false), 1200);
  }, [xpNow]);

  /*
    «Vazifalar» belgisi (B28). Bola uchun: kesh (sessionStorage) darhol chizadi va 5 daqiqadan
    ko'p so'ralmaydi; XP / bildirishnoma voqeasi esa keshni chetlab qayta so'raydi. Sahifa
    o'zi ma'lumot olganda 'tirik-vazifa' voqeasi bilan sonni yuboradi (ikkinchi so'rov kerak emas).
  */
  useEffect(() => {
    let alive = true;
    const apply = (n: number) => {
      if (!alive) return;
      setTodoCount(n);
      // Telefon pastki paneli (BottomNav) ham shu sonni ko'rsatadi
      window.dispatchEvent(new CustomEvent("tt-badge", { detail: n }));
    };
    const load = (force: boolean) => {
      // Sinfda bo'lmagan bolada «Vazifalar» yo'q — belgi uchun so'rov ham ketmaydi
      if (!inClass || !getToken() || getRole() !== "USER" || isTeacherApplicant()) {
        apply(0);
        return;
      }
      const uid = getClientId();
      const cached = readBadgeCache(uid);
      if (cached) apply(cached.count);
      if (cached?.fresh && !force) return;
      fetchTodo(force)
        .then((board) => {
          const n = badgeCount(board);
          writeBadgeCache(uid, n);
          apply(n);
        })
        .catch(() => {
          // tarmoq yo'q — belgi eski holatida qoladi
        });
    };
    const first = window.setTimeout(() => load(false), 0);
    const reload = () => load(true);
    const onCount = (e: Event) => {
      const n = (e as CustomEvent<unknown>).detail;
      if (typeof n === "number") apply(n);
    };
    window.addEventListener("tirik-xp", reload);
    window.addEventListener("tirik-notify", reload);
    window.addEventListener("tirik-vazifa", onCount);
    return () => {
      alive = false;
      window.clearTimeout(first);
      window.removeEventListener("tirik-xp", reload);
      window.removeEventListener("tirik-notify", reload);
      window.removeEventListener("tirik-vazifa", onCount);
    };
  }, [pathname, inClass]);

  /**
   * Chiqish. Token o'chadi, bola esa o'z clientId si bilan MEHMON bo'lib
   * qoladi — XP va seriya yo'qolmaydi, keyin qaytib kirsa hammasi joyida.
   * Sahifa to'liq qayta yuklanadi: eski profil ma'lumoti ekranda qolmasin.
   */
  function signOut() {
    logout();
    setMenuOpen(false);
    window.location.href = "/";
  }

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - lastY) > 8) {
        setTucked(y > lastY && y > 160);
        lastY = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* O'tish pardasi — sarlavhaning TASHQARISIDA: sarlavha aylantirilganda
          backdrop-blur qo'yadi, u esa fixed elementni o'z ichiga qamab qo'yadi
          va parda butun ekranni egallamay qolardi. */}
      {navBurst && motionLevel === "full" && <NavSunburst />}

      <header
      ref={headerRef}
      // W6.1: sahifalar orasida sarlavha joyida turadi — faqat mazmun almashadi
      style={{ viewTransitionName: "tt-header" }}
      className={`pt-safe sticky top-0 z-40 transition-all duration-500 ease-tt ${
        tucked && !menuOpen ? "max-md:-translate-y-full" : ""
      } ${
        scrolled
          ? "border-b border-zar/25 bg-obsidian/85 shadow-[0_10px_40px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      {/* Sarlavha qatori sahifa mazmunidan KENGROQ (max-w-7xl emas): sakkizta
          bo'lim, belgi va hisob tugmalari 1280 px ga sig'masdi va bir-birining
          ustiga chiqib ketardi. */}
      <div className="mx-auto flex w-full max-w-[1600px] items-center gap-2 px-4 py-3 sm:gap-4 sm:px-6">
        {/* Telefonda (375 px) nom + XP + seriya + menyu sig'ishi uchun oraliqlar va harf
            oralig'i qisqartirilgan; 360 px dan tor ekranda sarlavha ham kichrayadi. */}
        <Link
          href="/"
          onClick={openVault}
          className="group flex shrink-0 items-center gap-2 pe-0 sm:gap-3 sm:pe-2"
          aria-label={t.homeAria}
        >
          <motion.span
            className="block"
            whileHover={vaultSpinning ? undefined : { rotate: [0, -8, 8, 0], scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            transition={{ duration: 0.6 }}
          >
            <Logo size="md" spinning={vaultSpinning ? (motionLevel === "short" ? "short" : true) : false} />
          </motion.span>
          <span className="leading-none whitespace-nowrap">
            <span className="block font-display text-base font-bold uppercase tracking-[0.14em] text-marble max-[359px]:text-sm max-[359px]:tracking-[0.1em] sm:text-lg sm:tracking-[0.22em]">
              Tirik tarix
            </span>
            <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.24em] text-zar/90 sm:tracking-[0.38em]">
              {t.tagline}
            </span>
          </span>
        </Link>

        {/*
          Sakkizta bo'lim, belgi va hisob tugmalari bitta qatorga zo'rg'a sig'adi.
          min-w-0 — ro'yxat qatorni kengaytirib yubormasin (tugmalar ekrandan
          chiqib ketardi); overflow-x-auto — joy yetmagan tor ekranda ro'yxat
          ustma-ust tushmasin, balki gorizontal siljisin.
        */}
        <nav className="tt-no-scrollbar hidden min-w-0 flex-1 gap-0 overflow-x-auto [justify-content:safe_center] lg:flex">
          {NAV.map((href) => {
            const active = isActive(href, pathname);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNav}
                /*
                  Oraliq va harflar orasi 2xl gacha ataylab tor: ruscha
                  yozuvlar o'zbekchasidan uzunroq va til tanlagich ham joy
                  oladi — keng variantda sakkizta bo'lim 1280 px ga sig'may,
                  oxirgisi («Оружейная») qirqilib qolardi. 1536 px dan boshlab
                  joy yetarli va monumental oraliq qaytadi.
                */
                className={`relative whitespace-nowrap px-1.5 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.04em] transition-colors 2xl:px-3 2xl:text-[11px] 2xl:tracking-[0.16em] ${
                  active ? "text-zar-bright" : "text-dust hover:text-marble"
                }`}
              >
                <span className="relative z-10">{t.nav[href]}</span>
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    className="absolute inset-x-2 -bottom-px h-px bg-gradient-to-r from-transparent via-zar to-transparent"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="ms-auto flex shrink-0 items-center gap-2 lg:ms-0">
          {/* Mehmonda «0 XP» belgisi ko'rsatilmaydi: u hech narsa demaydi, joyni
              esa egallaydi — o'sha joy «Kirish» tugmasiga kerak. XP birinchi
              ochkolar bilan yoki hisobga kirgach paydo bo'ladi. */}
          {!online && (
            <span
              role="status"
              aria-label={t.offline}
              title={t.offline}
              data-testid="offline-pill"
              className="flex min-h-11 items-center gap-1.5 rounded-sm border border-qon/45 bg-qon/12 px-2 py-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-[#e8a99f] sm:px-3 sm:tracking-[0.12em]"
            >
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-qon" />
              <span className="sm:hidden">{t.offlineShort}</span>
              <span className="hidden sm:inline">{t.offline}</span>
            </span>
          )}

          {/* O'qituvchi va administratorda qahramon, XP va reyting yo'q: «0 XP» ularda hech narsa
              demaydi — faqat o'quvchi hisobida ko'rsatiladi (ariza berganda profil allaqachon null). */}
          {online && profile && role === "USER" && (signedIn || profile.xp > 0) && (
            <>
              <motion.span animate={xpBumped ? { scale: [1, 1.28, 1] } : {}}>
                <Link
                  href="/profil"
                  onClick={() => setMenuOpen(false)}
                  title={`${profile.rankEmoji} ${rankText(lang, profile.rankUz, profile.rankRu)} — ${t.level(profile.level)}`}
                  className="flex min-h-11 items-center gap-1.5 rounded-sm border border-zar/40 bg-zar/10 px-2 py-1.5 text-[11px] font-bold uppercase tracking-[0.04em] text-zar-bright transition hover:border-zar/70 hover:bg-zar/20 sm:px-3 sm:tracking-[0.12em]"
                >
                  <Star className="h-3 w-3" />
                  {profile.xp} XP
                </Link>
              </motion.span>
              {/* Seriya telefonda ham ko'rinadi: faqat raqam (3 xonali qiymat ham
                  sig'adi), «kun» so'zi — sm..lg va 2xl dan (lg..2xl da nav siqilmasin).
                  Faqat tirik seriya: bugun shug'ullangan yoki hali saqlab qolish
                  mumkin (streakAtRisk); uzilgan seriya belgisi ko'rsatilmaydi.
                  Bugun shug'ullanmagan bo'lsa olovcha kulrang: ogohlantiradi. */}
              {(profile.activeToday || profile.streakAtRisk) && (
                <Link
                  href="/profil"
                  onClick={() => setMenuOpen(false)}
                  aria-label={`${t.streakAria(profile.streakDays)} — ${profile.activeToday ? t.streakToday : t.streakNotYet}${
                    profile.streakShields > 0 ? `. ${t.shieldsAria(profile.streakShields)}` : ""
                  }`}
                  title={profile.activeToday ? t.streakToday : t.streakNotYet}
                  className={`flex min-h-11 items-center gap-1 rounded-sm border px-1.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition sm:gap-1.5 sm:px-3 sm:tracking-[0.12em] ${
                    profile.activeToday
                      ? "border-qon/45 bg-qon/12 text-[#e8a99f] hover:border-qon/70"
                      : "border-steel-2 bg-steel/50 text-dust hover:border-zar/40 [&>span]:opacity-60 [&>span]:grayscale"
                  }`}
                >
                  <span aria-hidden>🔥</span>
                  {profile.streakDays}
                  <span className="hidden sm:inline lg:hidden 2xl:inline">{t.days}</span>
                  {profile.streakShields > 0 && (
                    <span aria-hidden className="hidden text-xs normal-case tracking-normal sm:inline">
                      ·🛡️{profile.streakShields}
                    </span>
                  )}
                </Link>
              )}
            </>
          )}

          {/* O'qituvchi xati (B30): ochilmagan maqtovlar soni. sm (640) dan past joy yo'q —
              u yerda menyuda (belgi bilan). Qo'ng'iroqcha ham xabar beradi, lekin konvert
              xat ochilguncha turadi (qo'ng'iroqcha «o'qildi» bo'lsa ham). */}
          {signedIn && unseenAwards > 0 && (
            <Link
              href="/profil#maqtovlar"
              aria-label={t.lettersAria(unseenAwards)}
              title={t.letters}
              data-testid="letters-link"
              onClick={() => setMenuOpen(false)}
              className="hidden min-h-11 shrink-0 items-center gap-1 rounded-sm border border-zar/40 bg-steel/70 px-2.5 text-[11px] font-bold text-zar-bright transition hover:border-zar sm:flex"
            >
              <span aria-hidden className="text-base leading-none">💌</span>
              {unseenAwards > 99 ? "99+" : unseenAwards}
            </Link>
          )}

          {/* «Vazifalar» (B28): faqat sinfdagi bolaga; md (768) dan past joy yo'q —
              u yerda menyuda (belgi bilan) */}
          {inClass && (
            <Link
              href="/vazifalar"
              aria-label={t.todoAria(todoCount)}
              title={t.todo}
              data-testid="todo-link"
              onClick={() => setMenuOpen(false)}
              className={`relative hidden h-10 w-10 shrink-0 place-items-center rounded-full border bg-steel/70 text-zar transition hover:border-zar md:grid ${
                pathname.startsWith("/vazifalar") ? "border-zar" : "border-zar/40"
              }`}
            >
              <svg viewBox="0 0 24 24" aria-hidden className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6.5l1.6 1.6L8.5 5" />
                <path d="M4 12.5l1.6 1.6 2.9-3.1" />
                <path d="M4 18.5l1.6 1.6 2.9-3.1" />
                <path d="M12 7h8M12 13h8M12 19h8" />
              </svg>
              {todoCount > 0 && (
                <span
                  data-testid="todo-badge"
                  aria-hidden
                  className="absolute -end-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-qon px-1 text-[11px] font-bold leading-none text-white"
                >
                  {todoCount > 99 ? "99+" : todoCount}
                </span>
              )}
            </Link>
          )}

          {/* Qo'ng'iroqcha (B29): kirgan hisobga; md (768) dan past joy yo'q — u yerda menyuda.
              Yashirin nusxa ham so'raydi: o'qilmaganlar soni burgerdagi nuqta uchun kerak. */}
          {signedIn && (
            <div className="hidden md:block">
              <NotificationBell mode="pupil" onUnread={setBellUnread} />
            </div>
          )}

          {avatar && (
            <Link
              href="/profil"
              aria-label={t.myHero}
              className="relative hidden h-10 w-10 shrink-0 overflow-hidden rounded-full border border-zar/50 bg-steel/70 transition hover:border-zar sm:block"
            >
              <span className="absolute inset-0 grid place-items-center">
                {isMascot(avatar.mascot) ? (
                  <MascotImage code={avatar.mascot} size={34} />
                ) : (
                  <CharacterLazy
                    gender={avatar.gender}
                    archetype={avatar.archetype}
                    equipped={avatar.equipped}
                    size={40}
                    crop="head"
                  />
                )}
              </span>
            </Link>
          )}

          {/* O'qituvchi/admin hisobida — panelga havola; bolaga ko'rinmaydi (B51) */}
          {role !== "USER" && (
            <Link
              href="/oqituvchi"
              aria-label={t.teacherPanel}
              title={t.teacherPanel}
              className={`${HEADER_BTN} ${HEADER_BTN_QUIET} hidden lg:block`}
            >
              {/* 1024–1280 px da navigatsiya siqilmasin: faqat belgi, matn — xl dan */}
              <span aria-hidden className="xl:hidden">🎓</span>
              <span className="hidden xl:inline">{t.teacherPanel}</span>
            </Link>
          )}

          {/* Til tanlagich — UZ | RU; telefonda va planshetda (md–lg, burger bor) menyuning
              ichida: 768 px da sarlavha qatori sig'maydi (M12.6) */}
          <LangSwitch className="hidden sm:flex md:max-lg:hidden" />

          {/* Kirgan bo'lsa — chiqish; bo'lmasa — kirish va ro'yxatdan o'tish.
              Ro'yxatdan o'tish ASOSIY amal, shuning uchun zar tugma. */}
          {signedIn ? (
            <button onClick={signOut} className={`${HEADER_BTN} ${HEADER_BTN_QUIET} hidden sm:block md:max-lg:hidden`}>
              {t.signOut}
            </button>
          ) : online ? (
            <>
              <Link
                href="/kirish"
                className={`${HEADER_BTN} ${HEADER_BTN_QUIET} hidden md:block`}
              >
                {t.signIn}
              </Link>
              <Link href={signUpHref} className={`${HEADER_BTN} ${HEADER_BTN_GOLD} hidden sm:block`}>
                {t.signUp}
              </Link>
            </>
          ) : null}

          <button
            aria-label={menuOpen ? t.closeMenu : t.openMenu}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(!menuOpen)}
            // Telefonda (< md) menyu pastki paneldagi «Menyu»da (BottomNav) — burger faqat planshetda
            className="relative hidden h-10 w-10 place-items-center rounded-sm border border-zar/30 bg-steel/70 transition active:scale-90 md:grid lg:hidden"
          >
            <span
              className={`absolute h-px w-5 bg-zar transition-all duration-300 ${
                menuOpen ? "rotate-45" : "-translate-y-[6px]"
              }`}
            />
            <span className={`absolute h-px w-5 bg-zar transition-all duration-300 ${menuOpen ? "opacity-0" : ""}`} />
            {/* Telefonda «Vazifalar» va qo'ng'iroqcha menyuda — yopiq menyuda nuqta bilan ko'rsatamiz */}
            {!menuOpen && signedIn && ((todoCount > 0 && role === "USER") || bellUnread > 0 || unseenAwards > 0) && (
              <span aria-hidden data-testid="menu-dot" className="absolute -end-1 -top-1 h-2.5 w-2.5 rounded-full bg-qon md:hidden" />
            )}
            <span
              className={`absolute h-px w-5 bg-zar transition-all duration-300 ${
                menuOpen ? "-rotate-45" : "translate-y-[6px]"
              }`}
            />
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="tt-girih tt-girih-fine relative max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-zar/20 bg-obsidian/[0.97] backdrop-blur-xl lg:hidden">
          <div className="relative z-10 mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6">
            {([
              { href: "/", label: t.home },
              ...NAV.map((href) => ({ href, label: t.nav[href] })),
              { href: "/profil", label: t.achievements },
              // «Mening sinfim» va «Vazifalar» (B28, son belgisi bilan): faqat sinfdagi bolaga
              ...(inClass ? [{ href: "/sinfim", label: t.myClass }, { href: "/vazifalar", label: t.todo, count: todoCount }] : []),
              // Ustoz xati (B30): ochilmagan maqtov bo'lsa, son belgisi bilan
              ...(signedIn && unseenAwards > 0 ? [{ href: "/profil#maqtovlar", label: t.letters, count: unseenAwards }] : []),
              // Panel havolasi faqat o'qituvchi/admin hisobida (B51)
              ...(role !== "USER" ? [{ href: "/oqituvchi", label: t.teacherPanel }] : []),
            ] as { href: string; label: string; count?: number }[]).map((item, i) => {
              const active = isActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`tt-reveal flex items-center justify-between rounded-sm border px-4 py-3 font-display text-xs font-semibold uppercase tracking-[0.18em] transition ${
                    active
                      ? "border-zar/50 bg-zar/12 text-zar-bright"
                      : "border-steel-2 bg-steel/50 text-dust hover:border-zar/40 hover:text-marble"
                  }`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <span className="flex items-center gap-2">
                    {item.label}
                    {item.count ? (
                      <span className="grid h-5 min-w-5 place-items-center rounded-full bg-qon px-1 text-[11px] font-bold leading-none text-white">
                        {item.count > 99 ? "99+" : item.count}
                      </span>
                    ) : null}
                  </span>
                  <span aria-hidden className="text-zar/60">
                    →
                  </span>
                </Link>
              );
            })}

            {/* Qo'ng'iroqcha (B29): telefonda menyu ichida, ro'yxat qator ostida ochiladi */}
            {signedIn && (
              <div className="md:hidden">
                <NotificationBell mode="pupil" variant="row" onUnread={setBellUnread} />
              </div>
            )}

            {/* Hisob amallari — telefonda ular faqat shu yerda ko'rinadi */}
            <div className="flex items-center gap-2 border-t border-steel-2 pt-3">
              <LangSwitch className="sm:max-md:hidden" />
              {signedIn ? (
                <button onClick={signOut} className={`${HEADER_BTN} ${HEADER_BTN_QUIET} flex-1 py-3`}>
                  {t.signOut}
                </button>
              ) : online ? (
                <>
                  <Link
                    href="/kirish"
                    onClick={() => setMenuOpen(false)}
                    className={`${HEADER_BTN} ${HEADER_BTN_QUIET} flex-1 py-3 text-center`}
                  >
                    {t.signIn}
                  </Link>
                  <Link
                    href={signUpHref}
                    onClick={() => setMenuOpen(false)}
                    className={`${HEADER_BTN} ${HEADER_BTN_GOLD} flex-1 py-3 text-center`}
                  >
                    {t.signUp}
                  </Link>
                </>
              ) : null}
            </div>
          </div>
        </nav>
      )}
      </header>
      <StreakBanner profile={profile} />
    </>
  );
}
