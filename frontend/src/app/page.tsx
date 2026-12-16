"use client";

import { CSSProperties, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { motion } from "framer-motion";
import { api, getToken, isTeacherApplicant, QuizQuestion } from "@/lib/api";
import { useEras, useProfile } from "@/lib/catalog";
import { isGradeEra, orderErasForGrade, useCurriculum, useGrade } from "@/lib/grade";
import QuizRunner from "@/components/QuizRunner";
import ContinueCard from "@/components/ContinueCard";
import DailyQuests from "@/components/DailyQuests";
import NextSteps from "@/components/NextSteps";
import AssignmentCard from "@/components/AssignmentCard";
import ReviewNudge from "@/components/ReviewNudge";
import KimBuTeaser from "@/components/kimbu/KimBuTeaser";
import HeroShelf from "@/components/HeroShelf";
import HeroScene from "@/components/art/HeroScene";
import CountUp from "@/components/ui/CountUp";
import Container from "@/components/ui/Container";
import GateCard, { Gate } from "@/components/ui/GateCard";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { Divider, Star } from "@/components/ui/Ornament";
import { formatYear } from "@/lib/eras";
import { useLang, useT } from "@/lib/lang";
import { COUNTRY_NAME, useCountry } from "@/lib/country";
import { eraDescription, eraName } from "@/lib/content.ru";

/**
 * Lending menyusi — mahsulotning oltita darvozasi. Bu yerda faqat
 * o'zgarmas qismi: manzil, belgi, raqam va rang. Sarlavha bilan matn TXT dan
 * tilga qarab olinadi.
 */
/* `scene` — kartochka fonidagi davr manzarasi (components/eraScenes.tsx):
   suhbat — Registon (Temuriylar), voqealar — g'or va gulxan (eng boshi),
   xaritalar — ipak yo'li karvoni, filmlar — Xiva, sinovlar — kamonchilar,
   xazina — kutubxona zali. */
const GATE_SHAPE: Omit<Gate, "title" | "text">[] = [
  { href: "/qahramonlar", emblem: "suhbat", numeral: "I", accent: "zar", scene: "temuriylar" },
  { href: "/voqealar", emblem: "voqealar", numeral: "II", accent: "feruza", scene: "qadimgi" },
  { href: "/xaritalar", emblem: "xarita", numeral: "III", accent: "nil", scene: "antik" },
  { href: "/filmlar", emblem: "film", numeral: "IV", accent: "zar", scene: "xonliklar" },
  { href: "/testlar", emblem: "sinov", numeral: "V", accent: "qon", scene: "xorazmshohlar" },
  { href: "/kutubxona", emblem: "xazina", numeral: "VI", accent: "feruza", scene: "xazina" },
];

/**
 * Bosh sahifadagi raqamlar bazadan keladi (`/api/stats`). Ilgari ular shu yerda
 * qo'lda yozilgan edi va eskirib qolgandi: sahifa 91 kartochka deb turgan
 * paytda bazada 1500 dan ortiq kartochka bor edi. Yuklanmaguncha «—»
 * ko'rsatiladi — o'ylab topilgan raqam ko'rsatishdan ko'ra shunisi to'g'ri.
 */
type PublicStats = {
  factCards: number;
  eras: number;
  events: number;
  quizQuestions: number;
  heroes: number;
  films: number;
};

const TXT = {
  ru: {
    gates: {
      "/qahramonlar": {
        title: "Беседа с предками",
        text: "Задай вопрос Амиру Темуру, Мирзо Улугбеку или Алишеру Навои — они ответят на основе проверенных фактов.",
      },
      "/voqealar": {
        title: "Исторические события",
        text: "От «Авесты» до независимости — девять эпох и более шестидесяти событий на ленте времени.",
      },
      "/xaritalar": {
        title: "Карты эпох",
        text: "Выбери эпоху — границы сдвигаются, города загораются, прочерчиваются пути походов.",
      },
      "/filmlar": {
        title: "Документальные фильмы",
        text: "Короткие исторические ролики и документальные фильмы — каждый опирается на проверенные данные.",
      },
      "/testlar": {
        title: "Испытания",
        text: "Тесты по эпохам, ежедневная загадка, XP и серия — проверь свои знания в бою.",
      },
      "/kutubxona": {
        title: "Сокровищница — библиотека",
        text: "Все карточки фактов: фильтры по героям и эпохам.",
      },
    } as Record<string, { title: string; text: string }>,
    statLabels: ["Карточек фактов", "Исторических эпох", "Событий", "Вопросов в тестах"],
    h1a: "Не читай",
    h1b: "про героев —",
    h1gold: "«поговори» с ними",
    lead:
      "Беседы с великими предками, карты эпох, документальные фильмы и испытания. Полностью бесплатно.",
    ctaPrimary: "Войти во врата →",
    ctaStart: "Начать →",
    yourGrade: "Твой класс",
    ctaSecondary: "Посмотреть врата",
    quote: "«История — это не мёртвые даты, а живые голоса.»",
    menuOverline: "Меню",
    menuTitle: "Шесть врат",
    menuSubtitle: "Каждые врата — отдельный мир истории. С чего начать, выбираешь ты.",
    chronicleOverline: "Летопись",
    chronicleTitle: "Девять эпох",
    chronicleSubtitle: "От пещеры Селунгур до независимости — весь путь на одной линии.",
    riddleOverline: "Каждый день новая",
    riddleTitle: "Ежедневная загадка",
    riddleText: "Тебя ждёт вопрос от предков. Верный ответ — 10 XP.",
    riddleOpen: "Развернуть свиток",
    principleOverline: "Принцип №1",
    principleTitle: "Искусственный интеллект создаёт форму — за правду отвечают люди",
    principleSubtitle:
      "Каждый ответ героя, каждый вопрос теста и каждое событие берутся из карточки факта, проверенной методистом-историком. Если ответа в карточке нет, герой прямо говорит: «Об этом история молчит».",
    principleCta: "Смотреть карточки",
  },
  en: {
    gates: {
      "/qahramonlar": {
        title: "Chat with ancestors",
        text: "Ask Amir Temur, Mirzo Ulugbek or Alisher Navoi a question — they answer based on verified facts.",
      },
      "/voqealar": {
        title: "Historical events",
        text: "From the Avesta to independence — nine eras and more than sixty events on a timeline.",
      },
      "/xaritalar": {
        title: "Maps of eras",
        text: "Pick an era — borders shift, cities light up, campaign routes are traced.",
      },
      "/filmlar": {
        title: "Documentary films",
        text: "Short historical clips and documentaries — each one rests on verified data.",
      },
      "/testlar": {
        title: "Challenges",
        text: "Quizzes by era, a daily riddle, XP and a streak — test your knowledge in battle.",
      },
      "/kutubxona": {
        title: "Treasury — the library",
        text: "All fact cards: filters by heroes and eras.",
      },
    } as Record<string, { title: string; text: string }>,
    statLabels: ["Fact cards", "Historical eras", "Events", "Quiz questions"],
    h1a: "Don't read",
    h1b: "about heroes —",
    h1gold: "\"talk\" to them",
    lead:
      "Chats with great ancestors, maps of eras, documentary films and challenges. Completely free.",
    ctaPrimary: "Enter the gates →",
    ctaStart: "Start →",
    yourGrade: "Your grade",
    ctaSecondary: "See the gates",
    quote: "\"History is not dead dates, but living voices.\"",
    menuOverline: "Menu",
    menuTitle: "Six gates",
    menuSubtitle: "Each gate is a separate world of history. You choose where to start.",
    chronicleOverline: "Chronicle",
    chronicleTitle: "Nine eras",
    chronicleSubtitle: "From the Selungur cave to independence — the whole path on one line.",
    riddleOverline: "A new one every day",
    riddleTitle: "Daily riddle",
    riddleText: "A question from the ancestors awaits you. A correct answer is 10 XP.",
    riddleOpen: "Unroll the scroll",
    principleOverline: "Principle No. 1",
    principleTitle: "Artificial intelligence creates the form — people answer for the truth",
    principleSubtitle:
      "Every hero's answer, every quiz question and every event comes from a fact card checked by a history methodologist. If the card has no answer, the hero says plainly: \"History is silent about this\".",
    principleCta: "View the cards",
  },
  uz: {
    gates: {
      "/qahramonlar": {
        title: "Ajdodlar bilan suhbat",
        text: "Amir Temur, Mirzo Ulug'bek va Alisher Navoiyga savol ber — ular tasdiqlangan faktlar asosida javob beradi.",
      },
      "/voqealar": {
        title: "Tarixiy voqealar",
        text: "«Avesto»dan mustaqillikkacha — to'qqiz davr, oltmishdan ortiq voqea vaqt o'qida.",
      },
      "/xaritalar": {
        title: "Zamon xaritalari",
        text: "Davrni tanla — chegaralar siljiydi, shaharlar yonadi, yurishlar yo'li chiziladi.",
      },
      "/filmlar": {
        title: "Hujjatli filmlar",
        text: "Qisqa tarixiy shortlar va hujjatli filmlar — har biri tekshirilgan ma'lumotga tayanadi.",
      },
      "/testlar": {
        title: "Sinovlar",
        text: "Davrlar bo'yicha testlar, kunlik topishmoq, XP va seriya — bilimingni jangda sina.",
      },
      "/kutubxona": {
        title: "Xazina — kutubxona",
        text: "Barcha fakt kartochkalari: qahramonlar va davrlar bo'yicha filtrlar.",
      },
    } as Record<string, { title: string; text: string }>,
    statLabels: ["Fakt kartochkasi", "Tarixiy davr", "Voqea", "Sinov savoli"],
    h1a: "Qahramonlar haqida",
    h1b: "o'qima —",
    h1gold: "ular bilan «gaplash»",
    lead:
      "Buyuk ajdodlar bilan suhbat, zamon xaritalari, hujjatli filmlar va sinovlar. Butunlay bepul.",
    ctaPrimary: "Darvozadan kir →",
    ctaStart: "Boshlash →",
    yourGrade: "Sening sinfing",
    ctaSecondary: "Darvozalarni ko'rish",
    quote: "«Tarix — o'lik sanalar emas, tirik ovozlar.»",
    menuOverline: "Menyu",
    menuTitle: "Oltita darvoza",
    menuSubtitle: "Har bir darvoza — tarixning alohida olami. Qayerdan boshlashni o'zing tanla.",
    chronicleOverline: "Salnoma",
    chronicleTitle: "To'qqiz davr",
    chronicleSubtitle: "Selungur g'oridan mustaqillikkacha — butun yo'lni bir chiziqda ko'r.",
    riddleOverline: "Har kuni yangi",
    riddleTitle: "Kunlik topishmoq",
    riddleText: "Ajdodlardan bir savol seni kutmoqda. To'g'ri javob — 10 XP.",
    riddleOpen: "O'ramani och",
    principleOverline: "Prinsip №1",
    principleTitle: "Sun'iy intellekt shaklni yaratadi — haqiqat uchun odamlar javob beradi",
    principleSubtitle:
      "Qahramonning har bir javobi, har bir test savoli va har bir voqea metodist-tarixchi tasdiqlagan fakt kartochkasidan olinadi. Javob kartochkada bo'lmasa, qahramon to'g'ridan-to'g'ri aytadi: «Bu haqda tarix sukut saqlaydi».",
    principleCta: "Kartochkalarni ko'rish",
  },
  uk: {
    gates: {
      "/qahramonlar": {
        title: "Бесіда з предками",
        text: "Постав питання Аміру Темуру, Мірзо Улугбеку чи Алішеру Навої — вони відповідять на основі перевірених фактів.",
      },
      "/voqealar": {
        title: "Історичні події",
        text: "Від «Авести» до незалежності — дев'ять епох і понад шістдесят подій на стрічці часу.",
      },
      "/xaritalar": {
        title: "Карти епох",
        text: "Обери епоху — кордони зсуваються, міста спалахують, прокладаються шляхи походів.",
      },
      "/filmlar": {
        title: "Документальні фільми",
        text: "Короткі історичні ролики та документальні фільми — кожен спирається на перевірені дані.",
      },
      "/testlar": {
        title: "Випробування",
        text: "Тести за епохами, щоденна загадка, XP і серія — перевір свої знання в бою.",
      },
      "/kutubxona": {
        title: "Скарбниця — бібліотека",
        text: "Усі картки фактів: фільтри за героями та епохами.",
      },
    } as Record<string, { title: string; text: string }>,
    statLabels: ["Карток фактів", "Історичних епох", "Подій", "Питань у тестах"],
    h1a: "Не читай",
    h1b: "про героїв —",
    h1gold: "«поговори» з ними",
    lead:
      "Бесіди з великими предками, карти епох, документальні фільми та випробування. Повністю безкоштовно.",
    ctaPrimary: "Увійти в браму →",
    ctaStart: "Почати →",
    yourGrade: "Твій клас",
    ctaSecondary: "Подивитися брами",
    quote: "«Історія — це не мертві дати, а живі голоси.»",
    menuOverline: "Меню",
    menuTitle: "Шість брам",
    menuSubtitle: "Кожна брама — окремий світ історії. З чого почати, обираєш ти.",
    chronicleOverline: "Літопис",
    chronicleTitle: "Дев'ять епох",
    chronicleSubtitle: "Від печери Селунгур до незалежності — увесь шлях на одній лінії.",
    riddleOverline: "Щодня нова",
    riddleTitle: "Щоденна загадка",
    riddleText: "На тебе чекає питання від предків. Правильна відповідь — 10 XP.",
    riddleOpen: "Розгорнути сувій",
    principleOverline: "Принцип №1",
    principleTitle: "Штучний інтелект створює форму — за правду відповідають люди",
    principleSubtitle:
      "Кожна відповідь героя, кожне питання тесту й кожна подія беруться з картки факту, перевіреної методистом-істориком. Якщо відповіді в картці немає, герой прямо каже: «Про це історія мовчить».",
    principleCta: "Дивитися картки",
  },
};

export default function Home() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { country } = useCountry();
  const [riddle, setRiddle] = useState<QuizQuestion | null>(null);
  const [showRiddle, setShowRiddle] = useState(false);
  // Davrlar umumiy keshdan (lib/catalog.tsx): sahifalar orasida qayta so'ralmaydi
  const { data: eras = [] } = useEras(country);
  // Sinf (B34): o'quvchi sinfining davrlari salnomada birinchi turadi va «Sening sinfing» belgisi oladi
  const grade = useGrade();
  const curriculum = useCurriculum();
  const orderedEras = useMemo(() => orderErasForGrade(eras, curriculum, grade), [eras, curriculum, grade]);
  const [counts, setCounts] = useState<PublicStats | null>(null);

  // Boshqa sahifadan /#topishmoq bilan kelinsa: bo'lim topishmoq yuklangach paydo bo'ladi —
  // brauzer yozuvni o'sha paytda topa olmaydi, shuning uchun o'zimiz o'tkazamiz.
  useEffect(() => {
    if (riddle && window.location.hash === "#topishmoq") {
      document.getElementById("topishmoq")?.scrollIntoView();
    }
  }, [riddle]);

  const gates: Gate[] = GATE_SHAPE.map((g) => ({ ...g, ...t.gates[g.href] }));
  // Tartib `statLabels` bilan bir xil: kartochka, davr, voqea, sinov savoli.
  const stats = [
    counts?.factCards,
    counts?.eras,
    counts?.events,
    counts?.quizQuestions,
  ].map((value, i) => ({
    count: value,
    value: value === undefined ? "—" : value.toLocaleString("uz-UZ"),
    label: t.statLabels[i],
  }));

  /* Ariza bergan o'qituvchiga bolalar bloklari (davom etish, keyingi qadam, bugun, topshiriq)
     ko'rsatilmaydi. Server tomonda bu bayroq yo'q, shuning uchun gidratsiyadan keyin o'qiladi. */
  const applicant = useSyncExternalStore(() => () => {}, isTeacherApplicant, () => false);

  /* Yangi mehmon (kirmagan, XP si yo'q) asosiy tugma bilan «Boshlash» oqimiga boradi (B34): birinchi
     g'alaba ro'yxatdan o'tishdan oldin. Profil kelmaguncha odatiy tugma — yo'ldan adashtirmaslik uchun. */
  const signedIn = useSyncExternalStore(() => () => {}, () => Boolean(getToken()), () => false);
  const profileData = useProfile().data;
  const newGuest = !signedIn && profileData !== undefined && profileData.xp === 0;
  /* Qaytgan bola (M5.1): telefonda sarlavha ekranning yarmicha — «davom etish»
     kartasi birinchi ekranda ko'rinsin. Yangi mehmonga to'liq ekranli kirish qoladi. */
  const returning = signedIn || (profileData?.xp ?? 0) > 0;

  useEffect(() => {
    /* Bayroq almashtirilganda IKKALA so'rov ham yo'lda bo'ladi va keyin
       kelgani yutadi — eski katalog yangisining ustiga yozilib qolardi.
       Shuning uchun javob faqat effekt hali tirik bo'lsa qo'llanadi. */
    let live = true;
    const keep =
      <T,>(apply: (v: T) => void) =>
      (v: T) => {
        if (live) apply(v);
      };
    api<QuizQuestion>("/api/quiz/riddle").then(keep(setRiddle)).catch(keep(() => setRiddle(null)));
    // Raqamlar chiqmasa sahifa baribir ishlaydi — o'rnida «—» turadi.
    api<PublicStats>("/api/stats").then(keep(setCounts)).catch(keep(() => setCounts(null)));
    return () => {
      live = false;
    };
  }, [country]);

  return (
    <>
      {/* ============================ HERO «SARHAD» ============================ */}
      <section
        className={`relative flex items-center justify-center overflow-hidden ${
          returning ? "min-h-[58svh] sm:min-h-[92svh]" : "min-h-[92svh]"
        }`}
      >
        <HeroScene />

        <Container className={`relative z-10 text-center ${returning ? "py-16 sm:py-28" : "py-28"}`}>
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-[0.42em] text-zar/85 sm:text-[11px]"
          >
            <Star className="h-3 w-3" />
            {COUNTRY_NAME[country][lang]}
            <Star className="h-3 w-3" />
          </motion.p>

          {/* W2.2: sarlavha birinchi kadrdan ko'rinadi (u LCP elementi — ilgari
              tt-reveal-blur uni 1,2 s shaffof ushlab turardi), keyin «toshga o'yiladi»
              va zar qismi ustidan nur o'tadi. */}
          <h1 className="tt-carve mt-7 font-display text-[2rem] font-bold uppercase leading-[1.15] tracking-[0.04em] text-marble sm:text-5xl lg:text-6xl">
            {t.h1a}
            <br />
            {t.h1b} <span className="tt-gold-sweep-text">{t.h1gold}</span>
          </h1>

          <p
            className="tt-reveal mx-auto mt-8 max-w-2xl text-base leading-relaxed text-dust sm:text-lg"
            style={{ animationDelay: "220ms" }}
          >
            {t.lead}
          </p>

          <div
            className="tt-reveal mt-11 flex flex-col items-center justify-center gap-4 sm:flex-row"
            style={{ animationDelay: "380ms" }}
          >
            <ButtonLink href={newGuest ? "/boshlash" : "/qahramonlar"} size="lg" sweep className="tt-ember">
              {newGuest ? t.ctaStart : t.ctaPrimary}
            </ButtonLink>
            <ButtonLink href="#darvozalar" variant="ghost" size="lg">
              {t.ctaSecondary}
            </ButtonLink>
          </div>

          <p
            className={`tt-reveal mt-14 font-quote text-lg italic text-zar/90 sm:text-xl ${returning ? "max-sm:hidden" : ""}`}
            style={{ animationDelay: "560ms" }}
          >
            {t.quote}
          </p>
        </Container>

        {/* Skroll ishorasi */}
        <motion.div
          aria-hidden
          animate={{ y: [0, 10, 0], opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
          className={`absolute bottom-7 left-1/2 z-10 -translate-x-1/2 text-zar ${returning ? "max-sm:hidden" : ""}`}
        >
          <svg viewBox="0 0 24 40" className="h-9 w-6" fill="none" stroke="currentColor" strokeWidth="1.2">
            <rect x="4" y="1" width="16" height="26" rx="8" />
            <path d="M12 8 v5" />
            <path d="M7 32 l5 6 5-6" strokeOpacity="0.6" />
          </svg>
        </motion.div>
      </section>

      {/* ============================ DAVOM ETISH ============================ */}
      {/* Kirgan bola oxirgi to'xtagan joyini ko'radi (lib/lastActivity.ts).
          Mehmonga va yozuv yo'q bo'lsa karta o'zi chizilmaydi — bo'sh bo'lim
          qoladi, lekin u ko'zga tashlanmaydi. */}
      {!applicant && (
        <section className="relative">
          <Container width="wide">
            <ContinueCard />
          </Container>
        </section>
      )}

      {/* ========================== KEYINGI QADAM ========================== */}
      {/* Shaxsiy 3 ta tavsiya (server qoidalari, B07). Kirgan yoki XP si bor
          bolaga; mehmonga va ro'yxat bo'sh bo'lsa blok o'zi chizilmaydi. */}
      {!applicant && (
        <section className="relative">
          <Container width="wide">
            <NextSteps variant="home" limit={3} hideKinds={["ASSIGNMENT"]} />
          </Container>
        </section>
      )}

      {/* ============================== BUGUN ============================== */}
      {/* Kunning uchta topshirig'i va sandiq (server hisoblaydi). XP siz yangi
          mehmonga blok chizilmaydi; bo'shliq blokning o'zida. «Topishmoq»
          topshirig'i quyidagi #topishmoq bo'limiga olib boradi. */}
      {!applicant && (
        <section className="relative">
          <Container width="wide">
            <DailyQuests />
            {/* Muddati yetgan xatolar bo'lsa — daftarga olib boradigan bir qator (B11) */}
            <div className="mt-4">
              <ReviewNudge />
            </div>
          </Container>
        </section>
      )}

      {/* =================== AJDODLAR POLKASI (telefon, M5.2) =================== */}
      <div className="relative pt-8 md:hidden">
        <HeroShelf />
      </div>

      {/* ============================= DARVOZALAR ============================= */}
      <section id="darvozalar" className="relative scroll-mt-24 py-14 sm:py-24">
        <Container width="wide">
          <SectionTitle
            overline={t.menuOverline}
            title={t.menuTitle}
            subtitle={t.menuSubtitle}
          />

          <div className="mt-8 grid gap-5 sm:mt-14 sm:grid-cols-2 lg:grid-cols-3">
            {gates.map((gate, i) => (
              <GateCard key={gate.href} gate={gate} delay={i * 90} />
            ))}
          </div>
        </Container>
      </section>

      {/* ======================= USTOZ TOPSHIRIG'I (B27) ======================= */}
      {/* Sinfdagi bolaga o'qituvchining muddatli topshirig'i; boshqalarga karta chizilmaydi. */}
      {!applicant && (
        <section className="relative">
          <Container width="wide">
            <AssignmentCard compact />
          </Container>
        </section>
      )}

      {/* ============================== SALNOMA ============================== */}
      {eras.length > 0 && (
        <section className="relative py-12 sm:py-20">
          <Container width="wide">
            <SectionTitle
              overline={t.chronicleOverline}
              title={t.chronicleTitle}
              subtitle={t.chronicleSubtitle}
            />

            {/* W2.4: skroll bilan o'q chiziladi va tugunlar navbat bilan yonadi (CSS scroll-driven,
                qo'llamaydigan brauzerda — darhol to'liq; globals.css «Vau» W2) */}
            <div className="tt-salnoma relative mt-14">
              <span aria-hidden className="tt-timeline-axis tt-salnoma-axis absolute left-0 right-0 top-[42px] h-px" />
              {/* Telefonda barmoq bilan varaqlanadi va har karta chetga «yopishadi» (M5.2) */}
              <div className="tt-no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto overscroll-x-contain px-4 pb-4 sm:mx-0 sm:px-0">
                {orderedEras.map((era, i) => (
                  <a
                    key={era.code}
                    href={`/voqealar?davr=${era.code}`}
                    className="tt-reveal group relative w-56 shrink-0 snap-start"
                    style={{ animationDelay: `${i * 70}ms` }}
                  >
                    {/* O'q ustidagi tugun */}
                    <span
                      aria-hidden
                      className="mx-auto flex h-[84px] items-center justify-center text-zar transition-transform duration-500 ease-tt group-hover:scale-125"
                    >
                      <svg
                        viewBox="0 0 32 32"
                        className="tt-salnoma-node h-6 w-6"
                        style={{ "--i": i } as CSSProperties}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                      >
                        <path d="M16 2 L20 12 L30 16 L20 20 L16 30 L12 20 L2 16 L12 12 Z" />
                        <circle cx="16" cy="16" r="3.4" className="fill-obsidian" />
                      </svg>
                    </span>
                    <Panel className="p-5 transition-all duration-500 ease-tt group-hover:-translate-y-1">
                      {isGradeEra(curriculum, grade, era.code) && (
                        <Badge tone="feruza" className="mb-3">
                          {t.yourGrade}
                        </Badge>
                      )}
                      <p className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-zar/90">
                        {era.yearFrom !== null ? formatYear(era.yearFrom, lang) : ""}
                        {/* Ikkala chekka ham bir xil formatda: «mil. av. 3000 — mil. av. 330», «-330» emas */}
                        {era.yearTo !== null ? ` — ${formatYear(era.yearTo, lang)}` : " —"}
                      </p>
                      <h3 className="mt-2 font-display text-sm font-bold uppercase leading-snug text-marble">
                        {eraName(era, lang)}
                      </h3>
                      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-dust">
                        {eraDescription(era, lang)}
                      </p>
                    </Panel>
                  </a>
                ))}
              </div>
            </div>
          </Container>
        </section>
      )}

      {/* ===================== «KIM BU?» KUN JUMBOG'I (B47) ===================== */}
      {/* API xato bersa yoki bugun jumboq bo'lmasa — tizer o'zi hech narsa chizmaydi (bo'limi bilan). */}
      {!applicant && <KimBuTeaser asSection />}

      {/* ========================== KUNLIK TOPISHMOQ ========================== */}
      {riddle && (
        <section id="topishmoq" className="relative scroll-mt-24 py-16">
          <Container>
            <Panel tone="steel" corners girih className="p-7 sm:p-10">
              <div className="flex flex-col items-center gap-6 text-center">
                <span aria-hidden className="text-zar">
                  <svg viewBox="0 0 64 64" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="1.3">
                    <path d="M14 12 h30 a6 6 0 0 1 6 6 v34 a6 6 0 0 1-6 6 H14 a6 6 0 0 0 6-6 V18 a6 6 0 0 0-6-6Z" />
                    <path d="M26 24 h16 M26 32 h16 M26 40 h10" strokeOpacity="0.5" />
                  </svg>
                </span>
                <div>
                  <p className="font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
                    {t.riddleOverline}
                  </p>
                  <h2 className="mt-3 font-display text-xl font-bold uppercase text-marble sm:text-2xl">
                    {t.riddleTitle}
                  </h2>
                </div>

                {showRiddle ? (
                  <div className="w-full text-left">
                    <QuizRunner questions={[riddle]} scope="riddle" />
                  </div>
                ) : (
                  <>
                    <p className="max-w-md text-sm leading-relaxed text-dust">{t.riddleText}</p>
                    <Button onClick={() => setShowRiddle(true)} variant="zar" size="md">
                      {t.riddleOpen}
                    </Button>
                  </>
                )}
              </div>
            </Panel>
          </Container>
        </section>
      )}

      {/* ============================== MANIFEST ============================== */}
      <section className="relative py-20">
        <Container width="wide">
          <Divider />
          <div className="mt-14 grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <div>
              <SectionTitle
                align="left"
                overline={t.principleOverline}
                title={t.principleTitle}
                subtitle={t.principleSubtitle}
              />
              <div className="mt-8">
                <ButtonLink href="/kutubxona" variant="steel" size="md">
                  {t.principleCta}
                </ButtonLink>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {stats.map((s, i) => (
                <Panel key={s.label} corners className="p-6 text-center">
                  <span style={{ animationDelay: `${i * 80}ms` }} className="tt-reveal block">
                    <p className="tt-gold-text font-display text-4xl font-bold sm:text-5xl">
                      {s.count === undefined ? s.value : <CountUp value={s.count} />}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-dust">
                      {s.label}
                    </p>
                  </span>
                </Panel>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
