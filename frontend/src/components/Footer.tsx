"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import Logo from "@/components/ui/Logo";
import { Divider } from "@/components/ui/Ornament";
import { useT } from "@/lib/lang";
import { LiteSetting, useLite, useLiteSetting } from "@/lib/lite";
import { canVibrate, useHapticsSetting } from "@/lib/haptics";

const noSubscribe = () => () => {};
import { useMyClass } from "@/lib/catalog";
import { getRole } from "@/lib/api";

/** Ustunlar tuzilishi — yozuvlarsiz: ular TXT dan tilga qarab olinadi. */
const COLUMNS: { key: "gates" | "knowledge"; hrefs: string[] }[] = [
  { key: "gates", hrefs: ["/qahramonlar", "/voqealar", "/xaritalar", "/filmlar"] },
  { key: "knowledge", hrefs: ["/testlar", "/oyinlar", "/kim-bu", "/albom", "/kutubxona", "/profil", "/sinfim"] },
];

const TXT = {
  ru: {
    columns: { gates: "Врата", knowledge: "Знание" },
    links: {
      "/qahramonlar": "Беседа с предками",
      "/voqealar": "Исторические события",
      "/xaritalar": "Карты эпох",
      "/filmlar": "Документальные фильмы",
      "/testlar": "Испытания",
      "/oyinlar": "Игры",
      "/kim-bu": "Загадка дня",
      "/albom": "Альбом предков",
      "/kutubxona": "Сокровищница — библиотека",
      "/profil": "Зал достижений",
      "/sinfim": "Мой класс",
    } as Record<string, string>,
    motto: "«Искусственный интеллект создаёт форму — за правду отвечают люди.»",
    lead:
      "Каждый ответ, вопрос и событие опирается на карточку факта, проверенную методистом-историком.",
    social: "Социальный проект · Узбекистан 🇺🇿",
    admin: "🔑 Админ-панель",
    lite: "Лёгкий режим",
    liteHint: "Без анимаций и размытий — для слабых телефонов. «Авто» включает его сам на слабом устройстве.",
    liteNow: "сейчас включён",
    liteOpts: { auto: "Авто", on: "Вкл", off: "Выкл" },
    vibro: "Вибрация",
    vibroOpts: { on: "Вкл", off: "Выкл" },
  },
  en: {
    columns: { gates: "Gates", knowledge: "Knowledge" },
    links: {
      "/qahramonlar": "Chat with ancestors",
      "/voqealar": "Historical events",
      "/xaritalar": "Maps of eras",
      "/filmlar": "Documentary films",
      "/testlar": "Challenges",
      "/oyinlar": "Games",
      "/kim-bu": "Riddle of the day",
      "/albom": "Album of ancestors",
      "/kutubxona": "Treasury — the library",
      "/profil": "Hall of achievements",
      "/sinfim": "My class",
    } as Record<string, string>,
    motto: "\"Artificial intelligence creates the form — people answer for the truth.\"",
    lead:
      "Every answer, question and event rests on a fact card checked by a history methodologist.",
    social: "A social project · Uzbekistan 🇺🇿",
    admin: "🔑 Admin panel",
    lite: "Lite mode",
    liteHint: "No animations or blur — for weak phones. \"Auto\" turns it on by itself on a weak device.",
    liteNow: "currently on",
    liteOpts: { auto: "Auto", on: "On", off: "Off" },
    vibro: "Vibration",
    vibroOpts: { on: "On", off: "Off" },
  },
  uz: {
    columns: { gates: "Darvozalar", knowledge: "Bilim" },
    links: {
      "/qahramonlar": "Ajdodlar bilan suhbat",
      "/voqealar": "Tarixiy voqealar",
      "/xaritalar": "Zamon xaritalari",
      "/filmlar": "Hujjatli filmlar",
      "/testlar": "Sinovlar",
      "/oyinlar": "O'yinlar",
      "/kim-bu": "Kun jumboqi",
      "/albom": "Ajdodlar albomi",
      "/kutubxona": "Xazina — kutubxona",
      "/profil": "Yutuqlar zali",
      "/sinfim": "Mening sinfim",
    } as Record<string, string>,
    motto: "«Sun'iy intellekt shaklni yaratadi — haqiqat uchun odamlar javob beradi.»",
    lead:
      "Har bir javob, savol va voqea metodist-tarixchi tasdiqlagan fakt kartochkasiga tayanadi.",
    social: "Ijtimoiy loyiha · O'zbekiston 🇺🇿",
    admin: "🔑 Boshqaruv paneli",
    lite: "Engil rejim",
    liteHint: "Animatsiya va xiralashtirishsiz — sust telefonlar uchun. «Avto» sust qurilmada o'zi yonadi.",
    liteNow: "hozir yoqilgan",
    liteOpts: { auto: "Avto", on: "Yoq", off: "O'chir" },
    vibro: "Titrash",
    vibroOpts: { on: "Yoq", off: "O'chir" },
  },
  uk: {
    columns: { gates: "Брами", knowledge: "Знання" },
    links: {
      "/qahramonlar": "Бесіда з предками",
      "/voqealar": "Історичні події",
      "/xaritalar": "Карти епох",
      "/filmlar": "Документальні фільми",
      "/testlar": "Випробування",
      "/oyinlar": "Ігри",
      "/kim-bu": "Загадка дня",
      "/albom": "Альбом предків",
      "/kutubxona": "Скарбниця — бібліотека",
      "/profil": "Зала досягнень",
      "/sinfim": "Мій клас",
    } as Record<string, string>,
    motto: "«Штучний інтелект створює форму — за правду відповідають люди.»",
    lead:
      "Кожна відповідь, питання і подія спирається на картку факту, перевірену методистом-істориком.",
    social: "Соціальний проєкт · Узбекистан 🇺🇿",
    admin: "🔑 Адмінпанель",
    lite: "Легкий режим",
    liteHint: "Без анімацій і розмиття — для слабких телефонів. «Авто» вмикає його сам на слабкому пристрої.",
    liteNow: "зараз увімкнено",
    liteOpts: { auto: "Авто", on: "Увімк", off: "Вимк" },
    vibro: "Вібрація",
    vibroOpts: { on: "Увімк", off: "Вимк" },
  },
};

/** Qal'a poydevori — sahifaning tosh asosi. */
export default function Footer() {
  const t = useT(TXT);
  const { setting, setSetting } = useLiteSetting();
  /* W4.6: titrash tugmasi faqat titray oladigan qurilmada (iOS da yo'q) */
  const vibrates = useSyncExternalStore(noSubscribe, canVibrate, () => false);
  const [vibro, setVibro] = useHapticsSetting();
  const lite = useLite();
  const LITE_OPTIONS: LiteSetting[] = ["auto", "on", "off"];
  const { inClass } = useMyClass();
  // Boshqaruv paneli havolasi — faqat xodimga (bola ko'rmasin); panelga to'g'ridan /admin dan kiriladi.
  const [staff, setStaff] = useState(false);
  useEffect(() => {
    queueMicrotask(() => {
      let adminToken = false;
      try {
        adminToken = !!window.localStorage.getItem("tirik-tarix-admin-token");
      } catch {
        /* xotira yopiq */
      }
      setStaff(getRole() === "ADMIN" || adminToken);
    });
  }, []);

  return (
    <footer className="tt-girih tt-grain relative mt-24 border-t border-zar/25 bg-[linear-gradient(180deg,#0a0d13,#05070b)]">
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <p className="flex items-center gap-3 font-display text-lg font-bold uppercase tracking-[0.22em] text-marble">
              <Logo size="md" />
              Tirik tarix
            </p>
            <p className="mt-4 max-w-md font-quote text-lg italic leading-relaxed text-zar/85">
              {t.motto}
            </p>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-dust">{t.lead}</p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.key}>
              <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
                {t.columns[col.key]}
              </p>
              <ul className="mt-4 space-y-2.5">
                {/* «Mening sinfim» — faqat sinfdagi bolaga (maktabsiz hisobga kerak emas) */}
                {col.hrefs.filter((href) => href !== "/sinfim" || inClass).map((href) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="text-sm text-dust transition-colors hover:text-marble"
                    >
                      {t.links[href]}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <Divider className="mt-12" />

        <div className="mt-8 flex flex-col items-center gap-3 text-center">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.28em] text-marble">
            {t.social}
          </p>
          {/* Xodimlar uchun kirish. Sahifa oxirida turadi — bu bolalar uchun
                emas, lekin topib bo'lmaydigan darajada yashirin ham emas.
                Havolaning o'zi hech narsa ochmaydi: panel parol so'raydi. */}
          {staff && (
            <Link
              href="/admin"
              className="mt-3 inline-flex items-center gap-2 rounded-sm border border-zar/30 bg-zar/[0.06] px-4 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/90 transition-colors hover:border-zar/60 hover:bg-zar/12 hover:text-zar-bright"
            >
              {t.admin}
            </Link>
          )}

          {/* Engil rejim — sust telefon uchun bezaklarni o'chirish (lib/lite.tsx).
              Sozlama sahifa pastida turadi: har sahifadan topiladi, lekin
              bolaning ko'ziga tashlanib turmaydi. */}
          <div className="mt-6 flex flex-col items-center gap-2">
            <div
              role="group"
              aria-label={t.lite}
              className="flex items-center gap-1 rounded-sm border border-zar/25 p-0.5"
            >
              <span className="px-2 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-dust">
                {t.lite}
                {lite && <span className="ml-1 normal-case tracking-normal text-feruza-bright">· {t.liteNow}</span>}
              </span>
              {LITE_OPTIONS.map((v) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={setting === v}
                  onClick={() => setSetting(v)}
                  className={`min-h-[36px] rounded-sm px-3 font-display text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                    setting === v
                      ? "bg-zar/20 text-zar-bright"
                      : "text-dust hover:text-marble"
                  }`}
                >
                  {t.liteOpts[v]}
                </button>
              ))}
            </div>
            <p className="max-w-sm text-[11px] leading-relaxed text-dust/80">{t.liteHint}</p>
            {vibrates && (
              <div
                role="group"
                aria-label={t.vibro}
                className="mt-2 flex items-center gap-1 rounded-sm border border-zar/25 p-0.5"
              >
                <span className="px-2 font-display text-[10px] font-semibold uppercase tracking-[0.2em] text-dust">
                  {t.vibro}
                </span>
                {([true, false] as const).map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    aria-pressed={vibro === v}
                    onClick={() => setVibro(v)}
                    className={`min-h-[36px] rounded-sm px-3 font-display text-[10px] font-semibold uppercase tracking-[0.18em] transition-colors ${
                      vibro === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                    }`}
                  >
                    {v ? t.vibroOpts.on : t.vibroOpts.off}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
