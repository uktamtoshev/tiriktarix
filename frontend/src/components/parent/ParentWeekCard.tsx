"use client";

/**
 * Ota-ona uchun haftalik karta (B50) — faqat ko'rsatish, tarmoqsiz.
 *
 * Kattalar uchun xotirjam «hisobot»: animatsiya, konfetti va maskot yo'q, shuning uchun
 * yengil rejimda ko'rinish o'zgarmaydi. Kartada faqat taxallus va yig'indilar — ism,
 * maktab, sinf, o'qituvchi va juft sherigining ismi server javobida ham yo'q.
 * Maqtovlar bo'lmasa blok umuman chiqmaydi: bo'sh ro'yxat bolani uyaltirmasin.
 */

import Panel from "@/components/ui/Panel";
import { ButtonLink } from "@/components/ui/Button";
import { eraEmoji } from "@/lib/eras";
import { ruPlural, Texts, useLang, useT, useUz } from "@/lib/lang";
import { fmtDate } from "@/lib/teacher";
import { dayRangeLabel, ParentCard, parentName, weekdayShort, weekVerdict, type WeekVerdict } from "@/lib/parentLink";

const TXT: Texts<{
  overline: string;
  levelLine: (level: number, rank: string) => string;
  verdict: Record<WeekVerdict, string>;
  weekXp: string;
  activeDays: string;
  streak: string;
  quizzes: string;
  accuracy: (p: number) => string;
  daysAria: string;
  dayActive: (d: string) => string;
  dayRest: (d: string) => string;
  bestEra: string;
  correct: (n: number) => string;
  praises: string;
  album: string;
  albumAria: string;
  pair: string;
  pairDays: (n: number) => string;
  bothToday: string;
  tipTitle: string;
  tip: Record<WeekVerdict, string>;
  fresh: string;
  privacy: string;
  openSite: string;
}> = {
  uz: {
    overline: "Haftalik karta",
    levelLine: (level, rank) => `${level}-daraja${rank ? ` · ${rank}` : ""}`,
    verdict: { great: "Ajoyib hafta! 🔥", good: "Yaxshi hafta 👍", start: "Bu hafta tinchroq o'tdi" },
    weekXp: "Bu hafta",
    activeDays: "Faol kunlar",
    streak: "Seriya, kun",
    quizzes: "Test",
    accuracy: (p) => `${p}% to'g'ri`,
    daysAria: "Oxirgi 7 kun",
    dayActive: (d) => `${d}: faol`,
    dayRest: (d) => `${d}: dam`,
    bestEra: "Eng yaxshi davr",
    correct: (n) => `${n} ta to'g'ri javob`,
    praises: "💌 Ustoz maqtovlari",
    album: "📖 Ajdodlar albomi",
    albumAria: "Ajdodlar albomi: ochilgan kartalar",
    pair: "🔥 Sinfdosh bilan umumiy seriya",
    pairDays: (n) => `${n} kun`,
    bothToday: "bugun ikkalasi ham ✓",
    tipTitle: "Qanday qo'llab-quvvatlash mumkin?",
    tip: {
      great: "Maqtab qo'ying va so'rang: «Bu hafta qaysi ajdod bilan gaplashding?»",
      good: "Kuniga 5 daqiqa yetarli. Kechki ovqatdan keyin bitta test yechishni taklif qiling.",
      start: "Birga boshlang: «Kunlik topishmoq» — atigi bitta savol.",
    },
    fresh: "Ma'lumot har ochilganda yangilanadi.",
    privacy: "Ism, maktab va sinf ko'rsatilmaydi. Havolani faqat farzandingiz o'chira oladi.",
    openSite: "Tirik tarix saytini ochish",
  },
  ru: {
    overline: "Карточка недели",
    levelLine: (level, rank) => `${level}-й уровень${rank ? ` · ${rank}` : ""}`,
    verdict: { great: "Отличная неделя! 🔥", good: "Хорошая неделя 👍", start: "Неделя была спокойной" },
    weekXp: "За неделю",
    activeDays: "Дней с занятиями",
    streak: "Серия, дней",
    quizzes: "Тестов",
    accuracy: (p) => `${p}% верно`,
    daysAria: "Последние 7 дней",
    dayActive: (d) => `${d}: занимался(-ась)`,
    dayRest: (d) => `${d}: без занятий`,
    bestEra: "Лучшая эпоха",
    correct: (n) => `${n} ${ruPlural(n, "верный ответ", "верных ответа", "верных ответов")}`,
    praises: "💌 Похвалы учителя",
    album: "📖 Альбом предков",
    albumAria: "Альбом предков: открытые карточки",
    pair: "🔥 Общая серия с одноклассником",
    pairDays: (n) => `${n} ${ruPlural(n, "день", "дня", "дней")}`,
    bothToday: "сегодня оба ✓",
    tipTitle: "Как поддержать?",
    tip: {
      great: "Похвалите и спросите: «С каким предком ты говорил на этой неделе?»",
      good: "Достаточно 5 минут в день. Предложите решить один тест после ужина.",
      start: "Начните вместе: «Загадка дня» — всего один вопрос.",
    },
    fresh: "Данные обновляются при каждом открытии.",
    privacy: "Имя, школа и класс не показываются. Отключить ссылку может только ваш ребёнок.",
    openSite: "Открыть сайт Tirik tarix",
  },
  en: {
    overline: "Weekly card",
    levelLine: (level, rank) => `Level ${level}${rank ? ` · ${rank}` : ""}`,
    verdict: { great: "A great week! 🔥", good: "A good week 👍", start: "It was a quiet week" },
    weekXp: "This week",
    activeDays: "Days practised",
    streak: "Streak, days",
    quizzes: "Quizzes",
    accuracy: (p) => `${p}% correct`,
    daysAria: "The last 7 days",
    dayActive: (d) => `${d}: practised`,
    dayRest: (d) => `${d}: no practice`,
    bestEra: "Best era",
    correct: (n) => `${n} ${n === 1 ? "correct answer" : "correct answers"}`,
    praises: "💌 Teacher's praise",
    album: "📖 Album of ancestors",
    albumAria: "Album of ancestors: unlocked cards",
    pair: "🔥 Shared streak with a classmate",
    pairDays: (n) => `${n} ${n === 1 ? "day" : "days"}`,
    bothToday: "both today ✓",
    tipTitle: "How to support?",
    tip: {
      great: "Praise them and ask: \"Which ancestor did you talk to this week?\"",
      good: "5 minutes a day is enough. Suggest solving one quiz after dinner.",
      start: "Start together: \"Riddle of the day\" — just one question.",
    },
    fresh: "The data updates every time you open it.",
    privacy: "The name, school and class are not shown. Only your child can turn the link off.",
    openSite: "Open the Tirik tarix site",
  },
  uk: {
    overline: "Картка тижня",
    levelLine: (level, rank) => `${level}-й рівень${rank ? ` · ${rank}` : ""}`,
    verdict: { great: "Чудовий тиждень! 🔥", good: "Гарний тиждень 👍", start: "Тиждень був спокійним" },
    weekXp: "За тиждень",
    activeDays: "Днів із заняттями",
    streak: "Серія, днів",
    quizzes: "Тестів",
    accuracy: (p) => `${p}% правильно`,
    daysAria: "Останні 7 днів",
    dayActive: (d) => `${d}: займався(-лася)`,
    dayRest: (d) => `${d}: без занять`,
    bestEra: "Найкраща епоха",
    correct: (n) => `правильних відповідей: ${n}`,
    praises: "💌 Похвали вчителя",
    album: "📖 Альбом предків",
    albumAria: "Альбом предків: відкриті картки",
    pair: "🔥 Спільна серія з однокласником",
    pairDays: (n) => `днів: ${n}`,
    bothToday: "сьогодні обидва ✓",
    tipTitle: "Як підтримати?",
    tip: {
      great: "Похваліть і запитайте: «З яким предком ти говорив цього тижня?»",
      good: "Достатньо 5 хвилин на день. Запропонуйте розв'язати один тест після вечері.",
      start: "Почніть разом: «Загадка дня» — лише одне запитання.",
    },
    fresh: "Дані оновлюються щоразу під час відкриття.",
    privacy: "Ім'я, школа й клас не показуються. Вимкнути посилання може лише ваша дитина.",
    openSite: "Відкрити сайт Tirik tarix",
  },
};

/** Bitta plitka: katta qiymat va izoh. */
function Tile({ value, label, note }: { value: string; label: string; note?: string }) {
  return (
    <div className="min-w-0 rounded-md border border-zar/20 bg-basalt/50 px-3 py-3 text-center">
      <p className="font-display text-xl font-bold text-marble sm:text-2xl">{value}</p>
      <p className="mt-1 text-xs font-semibold text-dust">{label}</p>
      {note && <p className="mt-0.5 text-xs text-feruza-bright">{note}</p>}
    </div>
  );
}

export default function ParentWeekCard({ card }: { card: ParentCard }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const uz = useUz();
  // Interfeys qatorlari (kun va oy nomlari) o'zbekchada tanlangan yozuvga o'giriladi
  const ui = (s: string) => (lang === "uz" ? uz(s) : s);
  const ru = lang === "ru";

  const verdict = weekVerdict(card.activeDays);
  // Taxallusni bola o'zi yozgan — o'girilmaydi; «O'quvchi» esa interfeys matni
  const name = card.displayName?.trim() ? parentName(card.displayName, lang) : ui(parentName(null, lang));
  const rank = ru ? card.rankRu || card.rankUz : uz(card.rankUz);
  const eraName = card.bestEra ? (ru ? card.bestEra.nameRu || card.bestEra.nameUz : uz(card.bestEra.nameUz)) : "";
  const albumPct = card.album && card.album.total > 0 ? Math.round((100 * card.album.opened) / card.album.total) : 0;

  return (
    <div className="space-y-4">
      <Panel corners className="p-6 sm:p-8">
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-zar">
          {t.overline} · {ui(dayRangeLabel(card.weekFrom, card.weekTo, lang))}
        </p>
        <h1 className="mt-2 break-words font-display text-2xl font-bold text-marble sm:text-3xl">
          {card.rankEmoji && (
            <span aria-hidden className="mr-2">
              {card.rankEmoji}
            </span>
          )}
          {name}
        </h1>
        <p className="mt-1 text-sm text-parchment/85">{t.levelLine(card.level, rank)}</p>

        <p className="tt-gold-text mt-5 font-display text-2xl font-bold sm:text-3xl">{t.verdict[verdict]}</p>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Tile value={`+${card.weekXp} XP`} label={t.weekXp} />
          <Tile value={`${card.activeDays}/7`} label={t.activeDays} />
          <Tile value={`${card.streakDays} 🔥`} label={t.streak} />
          <Tile
            value={String(card.quizzes)}
            label={t.quizzes}
            note={card.accuracyPct != null ? t.accuracy(card.accuracyPct) : undefined}
          />
        </div>

        <ol aria-label={t.daysAria} className="mt-6 flex items-start justify-between gap-1.5">
          {card.days.map((d) => {
            const label = ui(weekdayShort(d.date, lang));
            return (
              <li key={d.date} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                <span
                  role="img"
                  aria-label={d.active ? t.dayActive(label) : t.dayRest(label)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-bold sm:h-10 sm:w-10 ${
                    d.active ? "border-zar-bright bg-zar text-[#241c06]" : "border-steel-2 bg-transparent text-transparent"
                  }`}
                >
                  {d.active ? "✓" : ""}
                </span>
                <span className="text-[11px] font-semibold text-dust">{label}</span>
              </li>
            );
          })}
        </ol>
      </Panel>

      {(card.bestEra || card.praises.length > 0 || card.album || card.pair) && (
        <Panel className="space-y-5 p-6 sm:p-7">
          {card.bestEra && (
            <section>
              <h2 className="font-display text-base font-bold text-marble">
                <span aria-hidden className="mr-1.5">
                  {eraEmoji(card.bestEra.code)}
                </span>
                {t.bestEra}: {eraName}
              </h2>
              <p className="mt-1 text-sm text-parchment/85">{t.correct(card.bestEra.correct)}</p>
            </section>
          )}

          {card.praises.length > 0 && (
            <section>
              <h2 className="font-display text-base font-bold text-marble">{t.praises}</h2>
              <ul className="mt-2 space-y-1.5">
                {card.praises.map((p, i) => (
                  <li key={`${p.at}-${i}`} className="text-sm text-parchment">
                    <span aria-hidden className="mr-1.5">
                      {p.emoji}
                    </span>
                    {ru ? p.titleRu || p.titleUz : uz(p.titleUz)}
                    <span className="text-dust"> · {fmtDate(p.at, lang)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {card.album && (
            <section>
              <h2 className="font-display text-base font-bold text-marble">
                {t.album}: {card.album.opened}/{card.album.total}
              </h2>
              <div
                role="progressbar"
                aria-label={t.albumAria}
                aria-valuenow={card.album.opened}
                aria-valuemin={0}
                aria-valuemax={card.album.total}
                className="mt-2 h-2 overflow-hidden rounded-full bg-steel-2/70"
              >
                <div className="h-full rounded-full bg-zar" style={{ width: `${albumPct}%` }} />
              </div>
            </section>
          )}

          {card.pair && (
            <section>
              <h2 className="font-display text-base font-bold text-marble">
                {t.pair}: {t.pairDays(card.pair.streakDays)}
                {card.pair.bothToday && <span className="font-normal text-feruza-bright"> · {t.bothToday}</span>}
              </h2>
            </section>
          )}
        </Panel>
      )}

      <Panel tone="hollow" className="p-5 sm:p-6">
        <h2 className="font-display text-base font-bold text-zar">{t.tipTitle}</h2>
        <p className="mt-2 text-sm leading-relaxed text-parchment">{t.tip[verdict]}</p>
      </Panel>

      <footer className="space-y-2 px-1 pb-4 text-center text-xs leading-relaxed text-dust">
        <p>{t.fresh}</p>
        <p>{t.privacy}</p>
        <div className="pt-2">
          <ButtonLink href="/" variant="ghost" size="sm" className="min-h-[44px]">
            {t.openSite}
          </ButtonLink>
        </div>
      </footer>
    </div>
  );
}
