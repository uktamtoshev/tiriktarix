"use client";

import Link from "next/link";
import { useState } from "react";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Empty, Pill } from "@/components/admin/ui";
import {
  inLang,
  KIT_DUE_DAYS,
  kitHeroName,
  kitLinks,
  kitQuestionsText,
  kitQuestionView,
  LessonKit,
  KitQuestion,
} from "@/lib/teacher";
import { formatYear } from "@/lib/eras";
import { GAME_TXT, type GameKind } from "@/lib/games";

const TXT = {
  uz: {
    panel: "Darsni boshlash",
    battle: "Sinf jangi",
    battleHint: "Proyektorda butun sinf bilan",
    battleOpen: "Ochish →",
    qalaOpen: "Qal'ani himoya qil →",
    games: "O'yinlar",
    gamesHint: "Proyektor rejimida ochiladi",
    assignGame: "Uyga berish:",
    assignGameHint: "Bola uyda o'ynaydi, ballar maqsadga qo'shiladi",
    print: "Chop etish",
    printHint: "Test, kartochkalar va dars paketi",
    printOpen: "Chop etish →",
    slides: "Slaydlar",
    slidesHint: "Proyektor uchun: voqealar, ajdodlar va savollar",
    slidesOpen: "Slaydlarni ochish →",
    assign: "Topshiriq berish",
    assignHint: (d: number) => `Mavzu to'ldirilgan, muddat — ${d} kun`,
    assignOpen: "Topshiriq yaratish →",
    assignClass: "Sinf",
    noClass: "Avval sinf yarating",
    film: "Film + 3 savol",
    noFilm: "Bu davr uchun film hali yo'q",
    filmShow: "3 savolni ko'rsatish",
    filmHide: "Yashirish",
    filmOpen: "Filmni ochish →",
    filmNoQuestions: "Film uchun savollar yo'q",
    minutes: (n: number) => `${n} daq.`,
    chat: "Ajdod bilan suhbat uchun 3 savol",
    noChat: "Suhbat savollari hali yo'q",
    chatOpen: "Suhbatni ochish →",
    questions: "10 savol",
    questionsHint: "Savolni bosing — to'g'ri javob va izoh ochiladi",
    noQuestions: "Bu davr uchun savollar hali yo'q",
    other: "Boshqa to'plam",
    otherBusy: "Yuklanmoqda…",
    copy: "Nusxa: savollar matni",
    copied: "Savollar nusxalandi",
    copyFail: "Nusxalab bo'lmadi",
    events: "5 voqea",
    noEvents: "Voqealar hali yo'q",
    correct: "To'g'ri javob",
    explanation: "Izoh",
    expand: "Javobni ko'rsatish",
    textTitle: "Bugungi dars",
    questionLabel: (n: number, text: string) => `${n}-savol: ${text}`,
  },
  ru: {
    panel: "Начать урок",
    battle: "Битва класса",
    battleHint: "На проекторе со всем классом",
    battleOpen: "Открыть →",
    qalaOpen: "Защити крепость →",
    games: "Игры",
    gamesHint: "Откроются в режиме проектора",
    assignGame: "Задать на дом:",
    assignGameHint: "Ученик играет дома, очки копятся до цели",
    print: "Распечатать",
    printHint: "Тест, карточки и пакет к уроку",
    printOpen: "Распечатать →",
    slides: "Слайды",
    slidesHint: "Для проектора: события, предки и вопросы",
    slidesOpen: "Открыть слайды →",
    assign: "Дать задание",
    assignHint: (d: number) => `Тема заполнена, срок — ${d} дн.`,
    assignOpen: "Создать задание →",
    assignClass: "Класс",
    noClass: "Сначала создайте класс",
    film: "Фильм + 3 вопроса",
    noFilm: "Для этой эпохи пока нет фильма",
    filmShow: "Показать 3 вопроса",
    filmHide: "Скрыть",
    filmOpen: "Открыть фильм →",
    filmNoQuestions: "Вопросов к фильму нет",
    minutes: (n: number) => `${n} мин`,
    chat: "3 вопроса для беседы с предком",
    noChat: "Вопросов для беседы пока нет",
    chatOpen: "Открыть беседу →",
    questions: "10 вопросов",
    questionsHint: "Нажмите на вопрос — откроются верный ответ и пояснение",
    noQuestions: "Для этой эпохи пока нет вопросов",
    other: "Другой набор",
    otherBusy: "Загрузка…",
    copy: "Копировать текст вопросов",
    copied: "Вопросы скопированы",
    copyFail: "Не удалось скопировать",
    events: "5 событий",
    noEvents: "Событий пока нет",
    correct: "Верный ответ",
    explanation: "Пояснение",
    expand: "Показать ответ",
    textTitle: "Сегодняшний урок",
    questionLabel: (n: number, text: string) => `Вопрос ${n}: ${text}`,
  },
  en: {
    panel: "Start the lesson",
    battle: "Class battle",
    battleHint: "On the projector with the whole class",
    battleOpen: "Open →",
    qalaOpen: "Defend the fortress →",
    games: "Games",
    gamesHint: "Open in projector mode",
    assignGame: "Assign as homework:",
    assignGameHint: "The pupil plays at home, points add up to the goal",
    print: "Print",
    printHint: "Test, cards and a lesson packet",
    printOpen: "Print →",
    slides: "Slides",
    slidesHint: "For the projector: events, ancestors and questions",
    slidesOpen: "Open slides →",
    assign: "Give an assignment",
    assignHint: (d: number) => `Topic filled in, due in ${d} d.`,
    assignOpen: "Create assignment →",
    assignClass: "Class",
    noClass: "Create a class first",
    film: "Film + 3 questions",
    noFilm: "There is no film for this era yet",
    filmShow: "Show 3 questions",
    filmHide: "Hide",
    filmOpen: "Open the film →",
    filmNoQuestions: "No questions for the film",
    minutes: (n: number) => `${n} min`,
    chat: "3 questions for a chat with an ancestor",
    noChat: "No chat questions yet",
    chatOpen: "Open the chat →",
    questions: "10 questions",
    questionsHint: "Tap a question to see the correct answer and explanation",
    noQuestions: "There are no questions for this era yet",
    other: "Another set",
    otherBusy: "Loading…",
    copy: "Copy the questions text",
    copied: "Questions copied",
    copyFail: "Could not copy",
    events: "5 events",
    noEvents: "No events yet",
    correct: "Correct answer",
    explanation: "Explanation",
    expand: "Show the answer",
    textTitle: "Today's lesson",
    questionLabel: (n: number, text: string) => `Question ${n}: ${text}`,
  },
};

const LINK = "inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline";
const TILE = "min-h-[96px]";

/** Savol qatori: bosilsa to'g'ri javob va izoh ochiladi. */
function QuestionRow({ q, n }: { q: KitQuestion; n: number }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const [open, setOpen] = useState(false);
  const v = kitQuestionView(q, lang);
  const hero = kitHeroName(q, lang);
  return (
    <li className="min-w-0 rounded-sm border border-zar/15 bg-steel/40">
      <button
        type="button"
        aria-expanded={open}
        aria-label={t.questionLabel(n, v.text)}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[44px] w-full items-start gap-3 px-3 py-2 text-left text-sm text-parchment"
      >
        <span className="font-display text-xs font-bold text-zar-bright">{n}.</span>
        <span className="min-w-0 flex-1 break-words">{v.text}</span>
        <span aria-hidden className="text-dust">{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="space-y-2 border-t border-zar/10 px-3 py-2">
          {hero && <p className="text-[11px] text-dust">{hero}</p>}
          <ul className="space-y-1">
            {v.options.map((o, i) => (
              <li
                key={i}
                data-testid={i === q.correctIndex ? "correct-option" : undefined}
                className={`rounded-sm px-2 py-1 text-sm ${i === q.correctIndex ? "border border-feruza/50 bg-feruza/12 font-semibold text-feruza-bright" : "text-dust"}`}
              >
                {i === q.correctIndex && <span className="sr-only">{t.correct}: </span>}
                {i === q.correctIndex ? "✓ " : ""}
                {o}
              </li>
            ))}
          </ul>
          {v.explanation && (
            <p className="text-xs text-dust">
              <span className="font-semibold text-parchment">{t.explanation}: </span>
              {v.explanation}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * «Bugungi dars» to'plami (B64): 6 plitkali «Darsni boshlash» paneli, 10 savol, 5 voqea.
 * Hamma havola `kitLinks` orqali; bo'sh holatlar (film yo'q, voqea yo'q) sahifani buzmaydi.
 */
export default function LessonKitCard({
  kit,
  classes = [],
  classId = null,
  onClassChange,
  onShuffle,
  shuffling = false,
}: {
  kit: LessonKit;
  classes?: { id: number; nameUz: string }[];
  classId?: number | null;
  onClassChange?: (id: number) => void;
  onShuffle?: () => void;
  shuffling?: boolean;
}) {
  const t = useT(TXT);
  // O'yin nomlari — o'yinlarning o'z lug'atidan (lib/games): yangi o'yin qo'shilsa ikki ro'yxat ajralmasin
  const gameTxt = useT(GAME_TXT);
  const gameName = (g: string) => gameTxt[g as GameKind]?.title ?? g;
  const { lang } = useLang();
  const links = kitLinks(kit.eraCode);
  const [filmOpen, setFilmOpen] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "ok" | "fail">("idle");
  const eraTitle = inLang(kit.eraNameRu, kit.eraNameUz, lang);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(kitQuestionsText(kit.questions, lang, `${t.textTitle} · ${eraTitle}`));
      setCopyState("ok");
    } catch {
      setCopyState("fail");
    }
  };

  return (
    <div className="space-y-6">
      <AdminCard title={t.panel}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* 1. Sinf jangi */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">⚔️ {t.battle}</p>
            <p className="mt-1 text-[11px] text-dust">{t.battleHint}</p>
            <div className="flex flex-wrap gap-x-3">
              <Link href={links.sinfJangi} className={LINK}>{t.battleOpen}</Link>
              {/* B88: butun sinf qo'shinga qarshi */}
              <Link href={links.qala} className={LINK}>{t.qalaOpen}</Link>
            </div>
          </div>

          {/* B92. Slaydlar */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">🖥 {t.slides}</p>
            <p className="mt-1 text-[11px] text-dust">{t.slidesHint}</p>
            <Link href={`${links.lesson}/slaydlar`} className={LINK}>{t.slidesOpen}</Link>
          </div>

          {/* 2. O'yinlar */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">🎲 {t.games}</p>
            <p className="mt-1 text-[11px] text-dust">{t.gamesHint}</p>
            <div className="mt-1 flex flex-wrap gap-x-3">
              {kit.games.map((g) => (
                <Link key={g} href={links.games(g as GameKind)} className={LINK}>
                  {gameName(g)}
                </Link>
              ))}
            </div>
            {/* O'yin-topshiriq (B90): mastyor o'yin va davr tanlangan holda ochiladi */}
            {classes.length > 0 && kit.games.length > 0 && (
              <div className="mt-2 border-t border-zar/15 pt-2" data-testid="kit-assign-games">
                <p className="text-[11px] font-semibold text-parchment">{t.assignGame}</p>
                <p className="text-[11px] text-dust">{t.assignGameHint}</p>
                <div className="flex flex-wrap gap-x-3">
                  {kit.games.map((g) => (
                    <Link
                      key={g}
                      href={links.assignGame(g as GameKind, classId ?? classes[0].id)}
                      aria-label={`${t.assignGame} ${gameName(g)}`}
                      className={LINK}
                    >
                      {gameName(g)}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Chop etish */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">🖨 {t.print}</p>
            <p className="mt-1 text-[11px] text-dust">{t.printHint}</p>
            <Link href={links.print} target="_blank" rel="noopener" className={LINK}>{t.printOpen}</Link>
          </div>

          {/* 4. Topshiriq berish */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">📝 {t.assign}</p>
            <p className="mt-1 text-[11px] text-dust">{classes.length === 0 ? t.noClass : t.assignHint(KIT_DUE_DAYS)}</p>
            {classes.length > 1 && (
              <label className="mt-1 flex items-center gap-2 text-[11px] text-dust">
                {t.assignClass}
                <select
                  value={classId ?? ""}
                  onChange={(e) => onClassChange?.(Number(e.target.value))}
                  className="min-h-[44px] rounded-sm border border-zar/25 bg-steel/70 px-2 text-sm text-parchment"
                >
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.nameUz}</option>)}
                </select>
              </label>
            )}
            <Link href={links.assign(classes.length ? classId ?? classes[0].id : null)} className={LINK}>{t.assignOpen}</Link>
          </div>

          {/* 5. Film + 3 savol */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">🎬 {t.film}</p>
            {kit.film ? (
              <>
                <p className="mt-1 break-words text-sm text-parchment">
                  {kit.film.posterEmoji ?? "🎞️"} {inLang(kit.film.titleRu, kit.film.titleUz, lang)}
                  {kit.film.durationMinutes ? <span className="text-dust"> · {t.minutes(kit.film.durationMinutes)}</span> : null}
                </p>
                <div className="flex flex-wrap gap-x-3">
                  <Link href={links.film(kit.film.id)} className={LINK}>{t.filmOpen}</Link>
                  <button type="button" aria-expanded={filmOpen} onClick={() => setFilmOpen((o) => !o)} className={LINK}>
                    {filmOpen ? t.filmHide : t.filmShow}
                  </button>
                </div>
                {filmOpen && (
                  kit.filmQuestions.length === 0
                    ? <p className="text-[11px] text-dust">{t.filmNoQuestions}</p>
                    : <ul className="mt-2 space-y-2">{kit.filmQuestions.map((q, i) => <QuestionRow key={q.id} q={q} n={i + 1} />)}</ul>
                )}
              </>
            ) : (
              <p className="mt-1 text-sm text-dust">{t.noFilm}</p>
            )}
          </div>

          {/* 6. Ajdod bilan suhbat */}
          <div className={`${TILE} min-w-0 rounded-sm border border-zar/20 bg-steel/40 p-3`}>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-marble">💬 {t.chat}</p>
            {kit.chatPrompts.length === 0 ? (
              <p className="mt-1 text-sm text-dust">{t.noChat}</p>
            ) : (
              <ul className="mt-1 space-y-2">
                {kit.chatPrompts.map((c) => (
                  <li key={c.heroSlug} className="min-w-0 text-sm text-parchment">
                    <span className="font-semibold text-zar-bright">{inLang(c.heroNameRu, c.heroNameUz, lang)}: </span>
                    <span className="break-words">{inLang(c.questionRu, c.questionUz, lang)}</span>
                    <Link href={links.hero(c.heroSlug)} className={`${LINK} ml-2`}>{t.chatOpen}</Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </AdminCard>

      <AdminCard
        title={t.questions}
        action={
          <div className="flex flex-wrap gap-2">
            {onShuffle && (
              <AdminButton size="sm" className="min-h-[44px]" onClick={onShuffle} disabled={shuffling}>
                {shuffling ? t.otherBusy : t.other}
              </AdminButton>
            )}
            <AdminButton size="sm" className="min-h-[44px]" onClick={copy} disabled={kit.questions.length === 0}>
              {t.copy}
            </AdminButton>
          </div>
        }
      >
        <p className="mb-3 text-[11px] text-dust">{t.questionsHint}</p>
        {copyState !== "idle" && (
          <p role="status" className={`mb-3 text-xs ${copyState === "ok" ? "text-feruza-bright" : "text-[#e8a99f]"}`}>
            {copyState === "ok" ? t.copied : t.copyFail}
          </p>
        )}
        {kit.questions.length === 0 ? (
          <Empty>{t.noQuestions}</Empty>
        ) : (
          <ul className="space-y-2">{kit.questions.map((q, i) => <QuestionRow key={q.id} q={q} n={i + 1} />)}</ul>
        )}
      </AdminCard>

      <AdminCard title={t.events}>
        {kit.events.length === 0 ? (
          <Empty>{t.noEvents}</Empty>
        ) : (
          <ul className="space-y-1">
            {kit.events.map((e) => (
              <li key={e.id} className="flex min-w-0 items-baseline gap-3 text-sm text-parchment">
                <Pill tone="info">{formatYear(e.yearFrom, lang)}</Pill>
                <span className="min-w-0 break-words">{inLang(e.titleRu, e.titleUz, lang)}</span>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>
    </div>
  );
}
