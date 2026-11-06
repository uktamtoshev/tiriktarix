"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  classAverage, ClassPupil, ClassReport, fmtDate, inLang, isIdle, Period, PERIOD_LABEL, PERIODS, pupilName, pupilsCsv,
  rankPupils, ruPlural, teacherApi, xpFor,
} from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import PupilCards from "@/components/teacher/PupilCards";
import FirstVisitTips from "@/components/teacher/FirstVisitTips";
import ClassInvite from "@/components/teacher/ClassInvite";
import Assignments from "@/components/teacher/Assignments";
import { markStep } from "@/lib/teacherOnboarding";

type Sort = "week" | "xp" | "avg" | "name";
type View = "cards" | "table";
type Tab = "report" | "assignments";

const MEDALS = ["🥇", "🥈", "🥉"];

/** O'quvchilarni ommaviy qo'shish sahifasiga havola (B53) — AdminButton ko'rinishida, lekin haqiqiy <a>. */
const ADD_PUPILS_LINK =
  "inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-sm border border-zar-bright/60 bg-[linear-gradient(180deg,#f3d98b,#c8a247)] px-4 py-2 font-display text-xs font-semibold uppercase tracking-[0.12em] text-[#241c06] transition hover:brightness-110";

const TXT = {
  uz: {
    loading: "Yuklanmoqda…",
    tabReport: "Hisobot",
    tabAssignments: "Topshiriqlar",
    tabsLabel: "Sinf bo'limlari",
    back: "← Sinflar",
    classFallback: "Sinf",
    classCode: "Sinf kodi",
    codeHint: "Bola saytda «Mening sinfim» (/sinfim) sahifasida kiritadi",
    addPupils: "O'quvchilar qo'shish / loginlar",
    pupils: "O'quvchilar",
    activeWeek: "Shu hafta faol",
    allActive: "Hamma shug'ullandi",
    idleN: (n: number) => `${n} ta bola bu hafta hech narsa qilmadi`,
    avgScore: "O'rtacha natija",
    avgHint: "Barcha testlardagi to'g'ri javoblar ulushi",
    thisWeek: "Shu hafta",
    weekHint: "test · suhbat",
    nobody: "Hali hech kim qo'shilmadi. O'quvchilarga sinf kodini bering: ",
    openGuide: "Qo'llanmani ochish",
    rating: "Reyting jadvali",
    showPodium: "Podiumni ko'rsatish",
    ratingAll: "Jami XP bo'yicha — butun davr.",
    ratingPeriod: (week: boolean) => `${week ? "Oxirgi 7" : "Oxirgi 30"} kunda sinovlardan olingan XP. Bu davrda XP olmaganlar ro'yxatda yo'q.`,
    noXpPeriod: "Bu davrda hali hech kim XP olmadi.",
    levelOf: (n: number) => `${n}-daraja`,
    activity4: "Sinf faolligi, 4 hafta",
    activityHint: "Butun sinf bo'yicha testlar va suhbatlar",
    heroTalks: "Ajdodlar bilan suhbatlar",
    heroTalksHint: "Sinf eng ko'p gaplashganlar",
    noTalks: "Hali hech kim ajdodlar bilan gaplashmagan.",
    talks: (n: number) => `${n} suhbat`,
    topics: "Mavzular bo'yicha natija",
    topicsHint: "Eng zaif mavzu birinchi — darsda shuni takrorlang",
    noQuizzes: "Sinf hali test yechmagan.",
    topicsHead: ["Mavzu", "Urinishlar", "O'quvchilar", "O'rtacha natija"],
    cards: "Kartochkalar",
    table: "Jadval",
    search: "Ism bo'yicha qidirish",
    csv: "CSV yuklab olish",
    sortBy: "Saralash:",
    sorts: [["week", "Haftalik faollik"], ["xp", "XP"], ["avg", "O'rtacha natija"], ["name", "Ism"]] as [Sort, string][],
    clickName: "Ism ustiga bosing — batafsil sahifa ochiladi",
    notFound: "Bunday ism topilmadi.",
    tableHead: ["O'quvchi", "Daraja", "XP", "Seriya", "7 kunda", "O'rtacha", "Xatosiz", "Ajdodlar", "Filmlar", "Yutuqlar", "Oxirgi faollik", ""],
    days: (n: number) => `${n} kun`,
    weekPill: (q: number, c: number) => `${q} test · ${c} suhbat`,
    remove: "Chiqarish",
    confirmRemove: (name: string) => `${name} ni sinfdan chiqarasizmi? Progressi saqlanadi.`,
  },
  ru: {
    loading: "Загрузка…",
    tabReport: "Отчёт",
    tabAssignments: "Задания",
    tabsLabel: "Разделы класса",
    back: "← Классы",
    classFallback: "Класс",
    classCode: "Код класса",
    codeHint: "Ребёнок вводит его на сайте на странице «Мой класс» (/sinfim)",
    addPupils: "Добавить учеников / логины",
    pupils: "Ученики",
    activeWeek: "Активны на этой неделе",
    allActive: "Занимались все",
    idleN: (n: number) => `${n} ${ruPlural(n, "ребёнок", "ребёнка", "детей")} на этой неделе ничего не делали`,
    avgScore: "Средний результат",
    avgHint: "Доля верных ответов во всех тестах",
    thisWeek: "На этой неделе",
    weekHint: "тесты · беседы",
    nobody: "Пока никто не присоединился. Дайте ученикам код класса: ",
    openGuide: "Открыть памятку",
    rating: "Рейтинг",
    showPodium: "Показать подиум",
    ratingAll: "По общему XP — за всё время.",
    ratingPeriod: (week: boolean) => `XP, набранный в тестах за последние ${week ? 7 : 30} дней. Кто не набрал XP за этот период, в списке нет.`,
    noXpPeriod: "За этот период никто ещё не набрал XP.",
    levelOf: (n: number) => `${n}-й уровень`,
    activity4: "Активность класса, 4 недели",
    activityHint: "Тесты и беседы всего класса",
    heroTalks: "Беседы с предками",
    heroTalksHint: "С кем класс говорил чаще всего",
    noTalks: "Пока никто не беседовал с предками.",
    talks: (n: number) => `${n} ${ruPlural(n, "беседа", "беседы", "бесед")}`,
    topics: "Результат по темам",
    topicsHint: "Самая слабая тема первой — повторите её на уроке",
    noQuizzes: "Класс ещё не решал тесты.",
    topicsHead: ["Тема", "Попытки", "Ученики", "Средний результат"],
    cards: "Карточки",
    table: "Таблица",
    search: "Поиск по имени",
    csv: "Скачать CSV",
    sortBy: "Сортировка:",
    sorts: [["week", "Активность за неделю"], ["xp", "XP"], ["avg", "Средний результат"], ["name", "Имя"]] as [Sort, string][],
    clickName: "Нажмите на имя — откроется подробная страница",
    notFound: "Такое имя не найдено.",
    tableHead: ["Ученик", "Уровень", "XP", "Серия", "За 7 дней", "Средний", "Без ошибок", "Предки", "Фильмы", "Достижения", "Последняя активность", ""],
    days: (n: number) => `${n} ${ruPlural(n, "день", "дня", "дней")}`,
    weekPill: (q: number, c: number) => `${q} ${ruPlural(q, "тест", "теста", "тестов")} · ${c} ${ruPlural(c, "беседа", "беседы", "бесед")}`,
    remove: "Исключить",
    confirmRemove: (name: string) => `Исключить ${name} из класса? Прогресс сохранится.`,
  },
};

/** Natija ulushi uchun yorliq rangi: 50 % dan past — ogohlantirish, 75 % dan yuqori — yaxshi. */
function scoreTone(pct: number | null): "ok" | "warn" | "dust" {
  if (pct === null) return "dust";
  if (pct < 50) return "warn";
  if (pct >= 75) return "ok";
  return "dust";
}

/**
 * Sinf sahifasi. Yuqorida umumiy raqamlar, so'ng reyting jadvali (davr
 * tanlanadi), sinfning to'rt haftalik faolligi, mavzular (eng zaifi birinchi)
 * va sinf ko'p gaplashgan ajdodlar. Pastda to'liq jadval: qidiruv, saralash,
 * CSV. Standart saralash — haftalik faollik: to'xtab qolganlar pastda,
 * kulrang belgi bilan.
 */
export default function SinfPage() {
  const t = useT(TXT);
  const periodLabel = useT(PERIOD_LABEL);
  const { lang } = useLang();
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ClassReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("week");
  const [period, setPeriod] = useState<Period>("WEEK");
  const [query, setQuery] = useState("");
  /** Kartochkalar — sinfni «yuzidan» ko'rish (ClassDojo uslubi); jadval — raqamlar bilan ishlash. */
  const [view, setView] = useState<View>("cards");
  /** «Hisobot» — odatdagi sahifa; «Topshiriqlar» — muddatli topshiriqlar (B27). */
  const [tab, setTab] = useState<Tab>("report");

  const load = useCallback(() => {
    teacherApi<ClassReport>(`/api/teacher/classes/${id}`)
      .then((r) => {
        setReport(r);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Hisobot ochildi va sinfda o'quvchi bor — cheklistning 4-qadami (B81)
  useEffect(() => {
    if (report && report.pupils.length > 0) markStep("hisobot");
  }, [report]);

  const remove = async (p: ClassPupil) => {
    if (!window.confirm(t.confirmRemove(pupilName(p)))) return;
    await teacherApi(`/api/teacher/classes/${id}/pupils/${p.profileId}`, { method: "DELETE" });
    load();
  };

  const all = useMemo(() => report?.pupils ?? [], [report]);
  const pupils = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((p) => !q || pupilName(p).toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort === "xp") return b.xp - a.xp;
        if (sort === "avg") return (b.avgScorePct ?? -1) - (a.avgScorePct ?? -1) || b.quizzesTotal - a.quizzesTotal;
        if (sort === "week") return b.quizzesWeek + b.chatsWeek - (a.quizzesWeek + a.chatsWeek) || b.xp - a.xp;
        return pupilName(a).localeCompare(pupilName(b));
      });
  }, [all, query, sort]);

  const ranked = useMemo(() => rankPupils(all, period), [all, period]);
  const topXp = ranked.length ? xpFor(ranked[0], period) : 0;

  const idle = all.filter(isIdle);
  const avg = classAverage(all);
  const quizzesWeek = all.reduce((n, p) => n + p.quizzesWeek, 0);
  const chatsWeek = all.reduce((n, p) => n + p.chatsWeek, 0);

  const exportCsv = () => {
    if (!report) return;
    const blob = new Blob([pupilsCsv(pupils, lang)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.classroom.nameUz.replace(/[^\p{L}\p{N}-]+/gu, "_")}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <Link href="/oqituvchi" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">{t.back}</Link>

      {error && <Notice>{error}</Notice>}
      {!report && !error && <Spinner label={t.loading} />}

      {report && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{report.classroom.schoolUz ?? t.classFallback}</p>
              <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{report.classroom.nameUz}</h1>
            </div>
            <div className="text-right">
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.classCode}</p>
              <p className="font-mono text-2xl font-bold tracking-[0.3em] text-zar-bright">{report.classroom.code}</p>
              <p className="text-[11px] text-dust">{t.codeHint}</p>
              <ClassInvite code={report.classroom.code} nameUz={report.classroom.nameUz} schoolUz={report.classroom.schoolUz} />
              <Link href={`/oqituvchi/sinf/${id}/oquvchilar`} className={`${ADD_PUPILS_LINK} mt-3`}>{t.addPupils}</Link>
            </div>
          </header>

          <FirstVisitTips />

          <div role="group" aria-label={t.tabsLabel} className="inline-flex overflow-hidden rounded-sm border border-zar/30">
            {([["report", t.tabReport], ["assignments", t.tabAssignments]] as [Tab, string][]).map(([v, label]) => (
              <button
                key={v}
                onClick={() => setTab(v)}
                aria-pressed={tab === v}
                className={`min-h-[44px] px-4 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                  tab === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "assignments" && <Assignments classroomId={id} pupils={report.pupils} />}

          {tab === "report" && (
          <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label={t.pupils} value={all.length} />
            <StatTile
              label={t.activeWeek}
              value={`${all.length - idle.length} / ${all.length}`}
              tone="feruza"
              hint={idle.length === 0 ? t.allActive : t.idleN(idle.length)}
            />
            <StatTile
              label={t.avgScore}
              value={avg === null ? "—" : `${avg} %`}
              tone={avg !== null && avg < 50 ? "qon" : "zar"}
              hint={t.avgHint}
            />
            <StatTile label={t.thisWeek} value={`${quizzesWeek} · ${chatsWeek}`} tone="dust" hint={t.weekHint} />
          </div>

          {all.length === 0 ? (
            <Empty>
              {t.nobody}{report.classroom.code}
              <span className="mt-4 block">
                <Link href={`/oqituvchi/sinf/${id}/oquvchilar`} className={ADD_PUPILS_LINK}>{t.addPupils}</Link>
              </span>
              <span className="mt-3 block">
                <Link href="/oqituvchi/qollanma" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline">{t.openGuide}</Link>
              </span>
            </Empty>
          ) : (
            <>
              {/* ===================== Reyting ===================== */}
              <AdminCard
                title={t.rating}
                action={
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/oqituvchi/sinf/${id}/podium`} className={ADD_PUPILS_LINK}>{t.showPodium}</Link>
                    {PERIODS.map((p) => (
                      <AdminButton key={p} size="sm" variant={period === p ? "zar" : undefined} onClick={() => setPeriod(p)} aria-pressed={period === p}>
                        {periodLabel[p]}
                      </AdminButton>
                    ))}
                  </div>
                }
              >
                <p className="mb-4 text-[11px] text-dust">
                  {period === "ALL" ? t.ratingAll : t.ratingPeriod(period === "WEEK")}
                </p>
                {ranked.length === 0 ? (
                  <Empty>{t.noXpPeriod}</Empty>
                ) : (
                  <ol className="space-y-2">
                    {ranked.map((p, i) => {
                      const xp = xpFor(p, period);
                      const width = topXp > 0 ? Math.max(4, Math.round((xp / topXp) * 100)) : 0;
                      return (
                        <li key={p.profileId} className="relative overflow-hidden rounded-sm border border-steel-2/70 bg-steel/30">
                          <div aria-hidden className={`absolute inset-y-0 left-0 ${i === 0 ? "bg-zar/20" : "bg-zar/10"}`} style={{ width: `${width}%` }} />
                          <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 text-sm">
                            <span className="w-8 shrink-0 text-center font-display text-base font-bold text-zar-bright">{MEDALS[i] ?? i + 1}</span>
                            <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="min-w-0 flex-1 truncate font-semibold text-marble underline-offset-4 hover:text-zar-bright hover:underline">
                              {pupilName(p)}
                            </Link>
                            <span className="hidden text-[11px] text-dust sm:inline">{t.levelOf(p.level)} · {inLang(p.rankRu, p.rankUz, lang)}</span>
                            <span className="text-[11px] text-dust">🔥 {p.streakDays}</span>
                            <span className="w-24 shrink-0 text-right font-display text-base font-bold text-zar-bright">{xp} XP</span>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </AdminCard>

              <div className="grid gap-6 lg:grid-cols-2">
                <AdminCard title={t.activity4} action={<span className="text-[11px] text-dust">{t.activityHint}</span>}>
                  <WeekBars weeks={report.weeks} />
                </AdminCard>

                <AdminCard title={t.heroTalks} action={<span className="text-[11px] text-dust">{t.heroTalksHint}</span>}>
                  {report.heroes.length === 0 ? <Empty>{t.noTalks}</Empty> : (
                    <ul className="flex flex-wrap gap-2">
                      {report.heroes.map((h) => (
                        <li key={h.slug ?? h.nameUz} className="rounded-sm border border-zar/25 bg-steel/60 px-3 py-1.5 text-xs">
                          <span className="font-semibold text-marble">{inLang(h.nameRu, h.nameUz, lang)}</span>
                          <span className="text-dust"> · {t.talks(h.conversations)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </AdminCard>
              </div>

              {/* ===================== Mavzular ===================== */}
              <AdminCard title={t.topics} action={<span className="text-[11px] text-dust">{t.topicsHint}</span>}>
                {report.topics.length === 0 ? <Empty>{t.noQuizzes}</Empty> : (
                  <Table head={t.topicsHead}>
                    {report.topics.map((topic) => (
                      <Row key={topic.scope}>
                        <Cell className="font-semibold">{inLang(topic.labelRu, topic.label, lang)}</Cell>
                        <Cell className="text-dust">{topic.attempts}</Cell>
                        <Cell className="text-dust">{topic.pupils}</Cell>
                        <Cell>
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-32 rounded-sm bg-steel/70">
                              <div className={`h-2 rounded-sm ${topic.avgScorePct < 50 ? "bg-qon/70" : topic.avgScorePct >= 75 ? "bg-feruza/70" : "bg-zar/70"}`} style={{ width: `${topic.avgScorePct}%` }} />
                            </div>
                            <Pill tone={scoreTone(topic.avgScorePct)}>{topic.avgScorePct} %</Pill>
                          </div>
                        </Cell>
                      </Row>
                    ))}
                  </Table>
                )}
              </AdminCard>

              {/* ===================== O'quvchilar: kartochkalar / jadval ===================== */}
              <AdminCard
                title={t.pupils}
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-2 inline-flex overflow-hidden rounded-sm border border-zar/30">
                      {([["cards", t.cards], ["table", t.table]] as [View, string][]).map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setView(v)}
                          aria-pressed={view === v}
                          className={`px-3 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                            view === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t.search}
                      aria-label={t.search}
                      className="w-44 rounded-sm border border-zar/25 bg-steel/70 px-3 py-1.5 text-xs text-parchment outline-none focus:border-zar/70"
                    />
                    <AdminButton size="sm" onClick={exportCsv}>{t.csv}</AdminButton>
                  </div>
                }
              >
                {view === "cards" ? (
                  <PupilCards pupils={pupils} period={period} onPeriod={setPeriod} />
                ) : (
                <>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-dust">{t.sortBy}</span>
                  {t.sorts.map(([s, label]) => (
                    <AdminButton key={s} size="sm" variant={sort === s ? "zar" : undefined} onClick={() => setSort(s)} aria-pressed={sort === s}>{label}</AdminButton>
                  ))}
                  <span className="ml-auto text-[11px] text-dust">{t.clickName}</span>
                </div>
                {pupils.length === 0 ? <Empty>{t.notFound}</Empty> : (
                  <Table head={t.tableHead}>
                    {pupils.map((p) => {
                      const off = isIdle(p);
                      return (
                        <Row key={p.profileId}>
                          <Cell className="font-semibold">
                            <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="text-marble underline-offset-4 hover:text-zar-bright hover:underline">{pupilName(p)}</Link>
                          </Cell>
                          <Cell className="text-dust">{p.level} · {inLang(p.rankRu, p.rankUz, lang)}</Cell>
                          <Cell>
                            {p.xp}
                            {p.xpWeek > 0 && <span className="ml-1 text-[11px] text-feruza-bright">+{p.xpWeek}</span>}
                          </Cell>
                          <Cell className="text-dust">{t.days(p.streakDays)}</Cell>
                          <Cell><Pill tone={off ? "dust" : "ok"}>{t.weekPill(p.quizzesWeek, p.chatsWeek)}</Pill></Cell>
                          <Cell>{p.avgScorePct === null ? <span className="text-dust">—</span> : <Pill tone={scoreTone(p.avgScorePct)}>{p.avgScorePct} %</Pill>}</Cell>
                          <Cell className="text-dust">{p.perfectQuizzes} / {p.quizzesTotal}</Cell>
                          <Cell className="text-dust">{p.heroesTalked}</Cell>
                          <Cell className="text-dust">{p.filmsCompleted}</Cell>
                          <Cell className="text-dust">{p.achievementsEarned} / {p.achievementsTotal}</Cell>
                          <Cell className="text-[11px] text-dust">{fmtDate(p.lastActiveDate, lang)}</Cell>
                          <Cell className="text-right"><AdminButton size="sm" onClick={() => remove(p)}>{t.remove}</AdminButton></Cell>
                        </Row>
                      );
                    })}
                  </Table>
                )}
                </>
                )}
              </AdminCard>
            </>
          )}
          </>
          )}
        </>
      )}
    </div>
  );
}
