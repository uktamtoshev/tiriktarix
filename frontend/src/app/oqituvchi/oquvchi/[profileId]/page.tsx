"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ClassAward, createQuestionsAssignment, dueInDays, fetchClassAwards, fmtDate, inLang, PupilDetail, pupilName,
  pupilShortName, questionText, ruPlural, teacherApi,
} from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import MascotImage from "@/components/mascots/MascotImage";
import AwardSheet from "@/components/teacher/AwardSheet";

const TXT = {
  uz: {
    loading: "Yuklanmoqda…",
    nickOnSite: "Taxallus saytda:",
    classRank: "Sinfdagi o'rni",
    level: "Daraja",
    toNext: (a: number, b: number) => `${a} / ${b} XP keyingi darajagacha`,
    xpHint: (w: number, m: number) => `+${w} shu hafta · +${m} oyda`,
    noXpWeek: "Shu hafta XP olmadi",
    streak: "Seriya",
    days: (n: number) => `${n} kun`,
    streakHint: "Ketma-ket shug'ullangan kunlar",
    lastActive: "Oxirgi faollik",
    nothingWeek: "Bu hafta hech narsa qilmadi",
    weekDid: (q: number, c: number) => `Bu hafta ${q} test · ${c} suhbat`,
    avgScore: "O'rtacha natija",
    noQuizYet: "Hali test yechmagan",
    avgHint: (n: number) => `${n} testdan to'g'ri javoblar ulushi`,
    perfect: "Xatosiz testlar",
    weakN: (n: number) => `${n} test 50 % dan past`,
    noWeak: "50 % dan past natija yo'q",
    chats: "Suhbatlar",
    withHeroes: (n: number) => `${n} ta ajdod bilan`,
    filmsAch: "Filmlar · Yutuqlar",
    filmsAchHint: "oxirigacha ko'rilgan · olingan yutuqlar",
    activity4: "Faollik, 4 hafta",
    activityHint: "Testlar va suhbatlar soni",
    quizzes: "Testlar",
    quizzesHint: (n: number) => `Jami ${n}, oxirgi 50 tasi`,
    noQuizzes: "Hali test yechmagan.",
    quizHead: ["Sana", "Mavzu", "Natija", "XP"],
    heroTalks: "Ajdodlar bilan suhbatlar",
    heroTalksHint: (h: number, c: number) => `${h} ta ajdod · ${c} suhbat`,
    noTalks: "Hali hech kim bilan gaplashmagan.",
    heroHead: ["Ajdod", "Suhbatlar", "Oxirgisi"],
    achievements: "Yutuqlar",
    noAch: "Hali yutuq yo'q.",
    onTheWay: "Yo'lda",
    films: "Filmlar",
    filmsHint: (n: number) => `${n} ta oxirigacha`,
    noFilms: "Hali film ko'rmagan.",
    filmHead: ["Film", "Boshladi", "Tugatdi"],
    mistakes: "Xatolar",
    mistakesHint: (open: number, all: number) => `Tuzatilmagan: ${open} · jami ${all}`,
    notFixed: "Hali tuzatilmagan",
    fixed: "tuzatdi ✔",
    noMistakes: "Xato javoblar yo'q.",
    noOpenMistakes: "Tuzatilmagan xato yo'q — hammasini tuzatgan.",
    mistakeHead: ["Savol", "Tanlagan", "To'g'ri", "Sana", ""],
    makeAssignment: "Shu savollardan topshiriq",
    makeHint: "Butun sinfga, shu xatolar savollaridan",
    creating: "Yaratilmoqda…",
    createFailed: "Topshiriq yaratilmadi. Qayta urinib ko'ring.",
    viewCard: "Kartani ko'rish →",
    award: "Maqtash",
    awardedToday: "Bugun maqtalgan",
    awardsTitle: "Maqtovlar",
    awardsHint: (n: number) => `Oxirgi 90 kunda: ${n} ta`,
    noAwards: "Hali maqtov yubormagansiz. «Maqtash» tugmasi bilan birinchi stikerni yuboring.",
    thanked: "✓ Rahmat",
    unopened: "Xat ochilmagan",
  },
  ru: {
    loading: "Загрузка…",
    nickOnSite: "Ник на сайте:",
    classRank: "Место в классе",
    level: "Уровень",
    toNext: (a: number, b: number) => `${a} / ${b} XP до следующего уровня`,
    xpHint: (w: number, m: number) => `+${w} за неделю · +${m} за месяц`,
    noXpWeek: "На этой неделе XP не набрано",
    streak: "Серия",
    days: (n: number) => `${n} ${ruPlural(n, "день", "дня", "дней")}`,
    streakHint: "Дни занятий подряд",
    lastActive: "Последняя активность",
    nothingWeek: "На этой неделе ничего не сделано",
    weekDid: (q: number, c: number) => `На этой неделе ${q} ${ruPlural(q, "тест", "теста", "тестов")} · ${c} ${ruPlural(c, "беседа", "беседы", "бесед")}`,
    avgScore: "Средний результат",
    noQuizYet: "Тесты ещё не решались",
    avgHint: (n: number) => `Доля верных ответов в ${n} ${ruPlural(n, "тесте", "тестах", "тестах")}`,
    perfect: "Тесты без ошибок",
    weakN: (n: number) => `${n} ${ruPlural(n, "тест", "теста", "тестов")} ниже 50 %`,
    noWeak: "Результатов ниже 50 % нет",
    chats: "Беседы",
    withHeroes: (n: number) => `с ${n} ${ruPlural(n, "предком", "предками", "предками")}`,
    filmsAch: "Фильмы · Достижения",
    filmsAchHint: "досмотрено · получено достижений",
    activity4: "Активность, 4 недели",
    activityHint: "Число тестов и бесед",
    quizzes: "Тесты",
    quizzesHint: (n: number) => `Всего ${n}, последние 50`,
    noQuizzes: "Тесты ещё не решались.",
    quizHead: ["Дата", "Тема", "Результат", "XP"],
    heroTalks: "Беседы с предками",
    heroTalksHint: (h: number, c: number) => `${h} ${ruPlural(h, "предок", "предка", "предков")} · ${c} ${ruPlural(c, "беседа", "беседы", "бесед")}`,
    noTalks: "Бесед с предками ещё не было.",
    heroHead: ["Предок", "Беседы", "Последняя"],
    achievements: "Достижения",
    noAch: "Достижений пока нет.",
    onTheWay: "В пути",
    films: "Фильмы",
    filmsHint: (n: number) => `${n} досмотрено`,
    noFilms: "Фильмы ещё не смотрели.",
    filmHead: ["Фильм", "Начало", "Конец"],
    mistakes: "Ошибки",
    mistakesHint: (open: number, all: number) => `Не исправлено: ${open} · всего ${all}`,
    notFixed: "Ещё не исправил",
    fixed: "исправил ✔",
    noMistakes: "Неверных ответов нет.",
    noOpenMistakes: "Неисправленных ошибок нет — всё исправлено.",
    mistakeHead: ["Вопрос", "Выбрал", "Правильный ответ", "Дата", ""],
    makeAssignment: "Задание из этих вопросов",
    makeHint: "Для всего класса, из вопросов этих ошибок",
    creating: "Создаём…",
    createFailed: "Не удалось создать задание. Попробуйте ещё раз.",
    viewCard: "Открыть карточку →",
    award: "Похвалить",
    awardedToday: "Сегодня уже хвалили",
    awardsTitle: "Похвалы",
    awardsHint: (n: number) => `За 90 дней: ${n}`,
    noAwards: "Вы ещё не отправляли похвал. Нажмите «Похвалить» и отправьте первый стикер.",
    thanked: "✓ Спасибо",
    unopened: "Письмо не открыто",
  },
  en: {
    loading: "Loading…",
    nickOnSite: "Nickname on the site:",
    classRank: "Place in the class",
    level: "Level",
    toNext: (a: number, b: number) => `${a} / ${b} XP to the next level`,
    xpHint: (w: number, m: number) => `+${w} this week · +${m} this month`,
    noXpWeek: "No XP earned this week",
    streak: "Streak",
    days: (n: number) => `${n} ${n === 1 ? "day" : "days"}`,
    streakHint: "Days of practice in a row",
    lastActive: "Last activity",
    nothingWeek: "Nothing done this week",
    weekDid: (q: number, c: number) => `This week ${q} ${q === 1 ? "quiz" : "quizzes"} · ${c} ${c === 1 ? "chat" : "chats"}`,
    avgScore: "Average score",
    noQuizYet: "No quizzes taken yet",
    avgHint: (n: number) => `Share of correct answers in ${n} ${n === 1 ? "quiz" : "quizzes"}`,
    perfect: "Quizzes with no mistakes",
    weakN: (n: number) => `${n} ${n === 1 ? "quiz" : "quizzes"} below 50%`,
    noWeak: "No results below 50%",
    chats: "Chats",
    withHeroes: (n: number) => `with ${n} ${n === 1 ? "ancestor" : "ancestors"}`,
    filmsAch: "Films · Achievements",
    filmsAchHint: "watched · achievements earned",
    activity4: "Activity, 4 weeks",
    activityHint: "Number of quizzes and chats",
    quizzes: "Quizzes",
    quizzesHint: (n: number) => `${n} in total, the last 50`,
    noQuizzes: "No quizzes taken yet.",
    quizHead: ["Date", "Topic", "Result", "XP"],
    heroTalks: "Chats with ancestors",
    heroTalksHint: (h: number, c: number) => `${h} ${h === 1 ? "ancestor" : "ancestors"} · ${c} ${c === 1 ? "chat" : "chats"}`,
    noTalks: "No chats with ancestors yet.",
    heroHead: ["Ancestor", "Chats", "Last"],
    achievements: "Achievements",
    noAch: "No achievements yet.",
    onTheWay: "On the way",
    films: "Films",
    filmsHint: (n: number) => `${n} watched`,
    noFilms: "No films watched yet.",
    filmHead: ["Film", "Start", "End"],
    mistakes: "Mistakes",
    mistakesHint: (open: number, all: number) => `Not fixed: ${open} · total ${all}`,
    notFixed: "Not fixed yet",
    fixed: "fixed ✔",
    noMistakes: "No wrong answers.",
    noOpenMistakes: "No unfixed mistakes — everything is fixed.",
    mistakeHead: ["Question", "Chose", "Correct answer", "Date", ""],
    makeAssignment: "An assignment from these questions",
    makeHint: "For the whole class, from the questions of these mistakes",
    creating: "Creating…",
    createFailed: "Could not create the assignment. Please try again.",
    viewCard: "Open the card →",
    award: "Praise",
    awardedToday: "Already praised today",
    awardsTitle: "Praise",
    awardsHint: (n: number) => `Over 90 days: ${n}`,
    noAwards: "You have not sent any praise yet. Press \"Praise\" and send the first sticker.",
    thanked: "✓ Thank you",
    unopened: "The letter is not opened",
  },
};

/**
 * Bitta o'quvchi: sinfdagi o'rni, daraja va keyingi darajagacha yo'l,
 * to'rt haftalik faollik, testlar (mavzu va natija bilan), suhbatlashgan
 * ajdodlar, yutuqlar (olinganlari va yo'ldagilari), filmlar. O'qituvchi
 * «bola nima qildi va qayerda qoqildi» degan savolga shu yerdan javob topadi.
 */
export default function OquvchiPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const { profileId } = useParams<{ profileId: string }>();
  const router = useRouter();
  const [d, setD] = useState<PupilDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** B57: xatolar ro'yxati — standart holda faqat hali tuzatilmaganlari. */
  const [onlyOpen, setOnlyOpen] = useState(true);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  /** B30: maqtov varag'i ochiqmi; yuborilgach ma'lumot qayta olinadi (reload). */
  const [awardOpen, setAwardOpen] = useState(false);
  const [reload, setReload] = useState(0);
  const [awards, setAwards] = useState<ClassAward[]>([]);

  useEffect(() => {
    teacherApi<PupilDetail>(`/api/teacher/pupils/${profileId}`).then(setD).catch((e: Error) => setError(e.message));
  }, [profileId, reload]);

  // Bu bolaning maqtovlari: sinfniki ro'yxatdan filtrlanadi (alohida endpoint yo'q)
  const classroomId = d?.classroomId ?? null;
  useEffect(() => {
    if (classroomId === null) return;
    let alive = true;
    fetchClassAwards(classroomId, 90)
      .then((all) => {
        if (alive) setAwards(all.filter((a) => String(a.profileId) === String(profileId)));
      })
      .catch(() => {
        if (alive) setAwards([]);
      });
    return () => {
      alive = false;
    };
  }, [classroomId, profileId, reload]);

  const mistakes = useMemo(() => d?.mistakes ?? [], [d]);
  const openMistakes = useMemo(() => mistakes.filter((m) => !m.fixed), [mistakes]);
  const shownMistakes = onlyOpen ? openMistakes : mistakes;

  if (error) return <Notice>{error}</Notice>;
  if (!d) return <Spinner label={t.loading} />;

  const makeAssignment = async () => {
    const ids = openMistakes.map((m) => m.questionId).slice(0, 20);
    if (ids.length === 0 || creating) return;
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createQuestionsAssignment(d.classroomId, { questionIds: ids, dueAt: dueInDays(7) });
      router.push(`/oqituvchi/sinf/${d.classroomId}#topshiriq-${created.id}`);
    } catch (e) {
      setCreateError(e instanceof Error && e.message ? e.message : t.createFailed);
      setCreating(false);
    }
  };

  const p = d.pupil;
  const earned = d.achievements.filter((a) => a.earned);
  const pending = d.achievements
    .filter((a) => !a.earned)
    .sort((a, b) => b.progress / Math.max(1, b.target) - a.progress / Math.max(1, a.target));
  const weak = d.quizzes.filter((q) => q.total > 0 && q.score / q.total < 0.5).length;
  const levelPct = Math.min(100, Math.round((d.xpIntoLevel / Math.max(1, d.xpForNext)) * 100));

  return (
    <div className="space-y-8">
      <Link href={`/oqituvchi/sinf/${d.classroomId}`} className="inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">← {d.classroomName}</Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          {p.avatar?.mascot && (
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-zar/30 bg-steel/50">
              <MascotImage code={p.avatar.mascot} size={56} />
            </span>
          )}
          <div>
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">{d.schoolUz ?? d.classroomName}</p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{pupilName(p)}</h1>
          {p.displayName && <p className="mt-1 text-xs text-dust">{t.nickOnSite} <span className="text-parchment">{p.displayName}</span></p>}
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 text-right">
          <div className="flex flex-wrap items-center justify-end gap-2">
            {p.awardedToday && <Pill tone="ok">✓ {t.awardedToday}</Pill>}
            <AdminButton variant="zar" className="min-h-[44px]" onClick={() => setAwardOpen(true)}>
              <span aria-hidden>🌟</span> {t.award}
            </AdminButton>
          </div>
          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.classRank}</p>
          <p className="font-display text-3xl font-bold text-zar-bright">
            {d.classRank}<span className="text-base text-dust"> / {d.classSize}</span>
          </p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-zar/15 bg-steel/50 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-dust">{t.level}</p>
          <p className="mt-1 font-display text-2xl font-bold text-zar-bright">{p.level} <span className="text-sm text-dust">· {inLang(p.rankRu, p.rankUz, lang)}</span></p>
          <div className="mt-2 h-1.5 rounded-sm bg-steel/80"><div className="h-1.5 rounded-sm bg-zar/80" style={{ width: `${levelPct}%` }} /></div>
          <p className="mt-1 text-[11px] text-dust">{t.toNext(d.xpIntoLevel, d.xpForNext)}</p>
        </div>
        <StatTile label="XP" value={p.xp} tone="feruza" hint={p.xpWeek > 0 ? t.xpHint(p.xpWeek, p.xpMonth) : t.noXpWeek} />
        <StatTile label={t.streak} value={t.days(p.streakDays)} hint={t.streakHint} />
        <StatTile label={t.lastActive} value={fmtDate(p.lastActiveDate, lang)} tone="dust" hint={p.quizzesWeek + p.chatsWeek === 0 ? t.nothingWeek : t.weekDid(p.quizzesWeek, p.chatsWeek)} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label={t.avgScore}
          value={p.avgScorePct === null ? "—" : `${p.avgScorePct} %`}
          tone={p.avgScorePct !== null && p.avgScorePct < 50 ? "qon" : "zar"}
          hint={p.quizzesTotal === 0 ? t.noQuizYet : t.avgHint(p.quizzesTotal)}
        />
        <StatTile label={t.perfect} value={`${p.perfectQuizzes} / ${p.quizzesTotal}`} tone="feruza" hint={weak > 0 ? t.weakN(weak) : t.noWeak} />
        <StatTile label={t.chats} value={p.chatsTotal} hint={t.withHeroes(p.heroesTalked)} />
        <StatTile label={t.filmsAch} value={`${p.filmsCompleted} · ${p.achievementsEarned}/${p.achievementsTotal}`} tone="dust" hint={t.filmsAchHint} />
      </div>

      <AdminCard title={t.activity4} action={<span className="text-[11px] text-dust">{t.activityHint}</span>}>
        <WeekBars weeks={d.weeks} />
      </AdminCard>

      <AdminCard title={t.awardsTitle} action={<span className="text-[11px] text-dust">{t.awardsHint(awards.length)}</span>}>
        {awards.length === 0 ? <Empty>{t.noAwards}</Empty> : (
          <ul className="space-y-3 text-sm">
            {awards.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start gap-x-3 gap-y-1">
                <span aria-hidden className="text-xl leading-none">{a.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="font-semibold text-marble">{inLang(a.titleRu, a.titleUz, lang)}</span>
                  <span className="ml-2 text-[11px] text-dust">{fmtDate(a.createdAt, lang)} · +{a.xp} XP</span>
                  {a.text && <span className="mt-0.5 block break-words text-dust">{a.text}</span>}
                </span>
                {a.thanked ? <Pill tone="ok">{t.thanked}</Pill> : !a.seen && <Pill tone="dust">{t.unopened}</Pill>}
              </li>
            ))}
          </ul>
        )}
      </AdminCard>

      {mistakes.length > 0 || d.mistakes !== undefined ? (
        <AdminCard
          title={t.mistakes}
          action={
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] text-dust">{t.mistakesHint(openMistakes.length, mistakes.length)}</span>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs text-parchment">
                <input
                  type="checkbox"
                  className="h-5 w-5 accent-[#c8a247]"
                  checked={onlyOpen}
                  onChange={(e) => setOnlyOpen(e.target.checked)}
                />
                {t.notFixed}
              </label>
            </div>
          }
        >
          {mistakes.length === 0 ? <Empty>{t.noMistakes}</Empty> : shownMistakes.length === 0 ? <Empty>{t.noOpenMistakes}</Empty> : (
            <Table head={t.mistakeHead}>
              {shownMistakes.map((m) => (
                <Row key={m.questionId}>
                  <Cell className="max-w-xs font-semibold text-marble">{questionText(m, lang)}</Cell>
                  <Cell className="text-[#e8a99f]">{inLang(m.chosenRu, m.chosen, lang)}</Cell>
                  <Cell className="text-feruza-bright">{inLang(m.correctRu, m.correct, lang)}</Cell>
                  <Cell className="text-[11px] text-dust">{fmtDate(m.at, lang)}</Cell>
                  <Cell className="text-right">
                    {m.fixed ? <Pill tone="ok">{t.fixed}</Pill> : m.factCardId !== null && (
                      <a
                        href={`/kutubxona?karta=${m.factCardId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center text-[11px] font-semibold text-zar-bright underline-offset-4 hover:underline"
                      >
                        {t.viewCard}
                      </a>
                    )}
                  </Cell>
                </Row>
              ))}
            </Table>
          )}
          {openMistakes.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <AdminButton variant="zar" className="min-h-[44px]" disabled={creating} onClick={makeAssignment}>
                {creating ? t.creating : t.makeAssignment}
              </AdminButton>
              <span className="text-[11px] text-dust">{t.makeHint}</span>
            </div>
          )}
          {createError && <div className="mt-3"><Notice>{createError}</Notice></div>}
        </AdminCard>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title={t.quizzes} action={<span className="text-[11px] text-dust">{t.quizzesHint(p.quizzesTotal)}</span>}>
          {d.quizzes.length === 0 ? <Empty>{t.noQuizzes}</Empty> : (
            <Table head={t.quizHead}>
              {d.quizzes.map((q, i) => {
                const pct = q.total > 0 ? Math.round((q.score / q.total) * 100) : 0;
                const tone = q.total === 0 ? "dust" : pct < 50 ? "warn" : pct === 100 ? "ok" : "dust";
                return (
                  <Row key={i}>
                    <Cell className="text-[11px] text-dust">{fmtDate(q.at, lang)}</Cell>
                    <Cell>{inLang(q.scopeLabelRu, q.scopeLabel, lang)}</Cell>
                    <Cell><Pill tone={tone}>{q.score} / {q.total}</Pill></Cell>
                    <Cell className="text-dust">+{q.xp}</Cell>
                  </Row>
                );
              })}
            </Table>
          )}
        </AdminCard>

        <AdminCard title={t.heroTalks} action={<span className="text-[11px] text-dust">{t.heroTalksHint(p.heroesTalked, p.chatsTotal)}</span>}>
          {d.heroes.length === 0 ? <Empty>{t.noTalks}</Empty> : (
            <Table head={t.heroHead}>
              {d.heroes.map((h, i) => (
                <Row key={i}>
                  <Cell className="font-semibold">{inLang(h.nameRu, h.nameUz, lang)}</Cell>
                  <Cell>{h.conversations}</Cell>
                  <Cell className="text-[11px] text-dust">{fmtDate(h.last, lang)}</Cell>
                </Row>
              ))}
            </Table>
          )}
        </AdminCard>

        <AdminCard title={t.achievements} action={<span className="text-[11px] text-dust">{`${earned.length} / ${d.achievements.length}`}</span>}>
          {earned.length === 0 ? <Empty>{t.noAch}</Empty> : (
            <ul className="space-y-2 text-sm">
              {earned.map((a) => (
                <li key={a.code} className="flex gap-3"><span aria-hidden>{a.emoji}</span><span><span className="font-semibold text-marble">{inLang(a.titleRu, a.titleUz, lang)}</span> <span className="text-dust">— {inLang(a.descriptionRu, a.descriptionUz, lang)}</span></span></li>
              ))}
            </ul>
          )}
          {pending.length > 0 && (
            <div className="mt-5 border-t border-zar/15 pt-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-dust">{t.onTheWay}</p>
              <ul className="space-y-3 text-sm">
                {pending.map((a) => {
                  const pct = Math.min(100, Math.round((a.progress / Math.max(1, a.target)) * 100));
                  return (
                    <li key={a.code}>
                      <div className="flex items-center gap-3">
                        <span aria-hidden className="opacity-60">{a.emoji}</span>
                        <span className="flex-1 text-parchment">{inLang(a.titleRu, a.titleUz, lang)}</span>
                        <span className="text-[11px] text-dust">{a.progress} / {a.target}</span>
                      </div>
                      <div className="ml-8 mt-1 h-1.5 rounded-sm bg-steel/80"><div className="h-1.5 rounded-sm bg-zar/60" style={{ width: `${pct}%` }} /></div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </AdminCard>

        <AdminCard title={t.films} action={<span className="text-[11px] text-dust">{t.filmsHint(d.films.filter((f) => f.completedAt).length)}</span>}>
          {d.films.length === 0 ? <Empty>{t.noFilms}</Empty> : (
            <Table head={t.filmHead}>
              {d.films.map((f, i) => (
                <Row key={i}>
                  <Cell className="font-semibold">{inLang(f.titleRu, f.titleUz, lang)}</Cell>
                  <Cell className="text-[11px] text-dust">{fmtDate(f.startedAt, lang)}</Cell>
                  <Cell className="text-[11px] text-dust">{f.completedAt ? fmtDate(f.completedAt, lang) : "—"}</Cell>
                </Row>
              ))}
            </Table>
          )}
        </AdminCard>
      </div>
      {awardOpen && (
        <AwardSheet
          classId={d.classroomId}
          targets={[{ profileId: p.profileId, name: pupilShortName(p) }]}
          classSize={d.classSize}
          onClose={() => setAwardOpen(false)}
          onDone={() => setReload((n) => n + 1)}
        />
      )}
    </div>
  );
}
