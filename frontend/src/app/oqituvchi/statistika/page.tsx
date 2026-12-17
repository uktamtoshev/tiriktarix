"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { inLang, ruPlural, teacherApi, TeacherOverview, TopPupil, topPupilName } from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import MascotImage from "@/components/mascots/MascotImage";
import Character from "@/components/art/CharacterLazy";
import { isMascot } from "@/lib/mascots";

const MEDALS = ["🥇", "🥈", "🥉"];

const TXT = {
  uz: {
    loading: "Yuklanmoqda…",
    platform: "O'qituvchi platformasi",
    title: "Umumiy statistika",
    subtitle: (n: number) => `${n} ta sinf bo'yicha. Hafta — oxirgi 7 kun, XP — sinovlardan olingan.`,
    noClasses1: "Hali sinf yo'q. ",
    createFirst: "Birinchisini yarating",
    noClasses2: " — statistika shu yerda paydo bo'ladi.",
    classes: "Sinflar",
    pupils: "O'quvchilar",
    activeWeek: "Shu hafta faol",
    allActive: "Hamma shug'ullandi",
    idle: (n: number) => `${n} ta bola bu hafta jim`,
    avgScore: "O'rtacha natija",
    avgHint: "Sinflar o'rtachalarining o'rtachasi",
    thisWeek: "Shu hafta",
    weekHint: (q: number, c: number) => `test · suhbat (jami ${q} · ${c})`,
    xpWeek: "XP, hafta",
    xpWeekHint: "Barcha sinflar sinovlardan",
    compare: "Sinflar solishtiruvi",
    compareHint: "Haftalik XP bo'yicha; nom ustiga bosing — hisobot",
    compareHead: ["Sinf", "O'quvchilar", "Shu hafta faol", "Testlar", "Suhbatlar", "XP, hafta", "O'rtacha natija", "Kod"],
    topWeek: "Haftaning eng faollari",
    topWeekHint: "Oxirgi 7 kunda olingan XP, barcha sinflar",
    topAll: "Jami XP bo'yicha",
    topAllHint: "Butun davr, barcha sinflar",
    noXp: "Hali hech kim XP olmagan.",
    activity4: "Faollik, 4 hafta",
    activityHint: "Barcha sinflar bo'yicha testlar va suhbatlar",
    heroTalks: "Ajdodlar bilan suhbatlar",
    heroTalksHint: "Eng ko'p gaplashilganlar",
    noTalks: "Hali hech kim ajdodlar bilan gaplashmagan.",
    talks: (n: number) => `${n} suhbat`,
    weakTopics: "Eng zaif mavzular",
    weakHint: "Barcha sinflar bo'yicha, eng pasti birinchi",
    noQuizzes: "Hali test yechilmagan.",
    topicsHead: ["Mavzu", "Urinishlar", "O'quvchilar", "O'rtacha natija"],
  },
  ru: {
    loading: "Загрузка…",
    platform: "Платформа учителя",
    title: "Общая статистика",
    subtitle: (n: number) => `По ${n} ${ruPlural(n, "классу", "классам", "классам")}. Неделя — последние 7 дней, XP — набрано в тестах.`,
    noClasses1: "Классов пока нет. ",
    createFirst: "Создайте первый",
    noClasses2: " — статистика появится здесь.",
    classes: "Классы",
    pupils: "Ученики",
    activeWeek: "Активны на этой неделе",
    allActive: "Занимались все",
    idle: (n: number) => `${n} ${ruPlural(n, "ребёнок молчит", "ребёнка молчат", "детей молчат")} на этой неделе`,
    avgScore: "Средний результат",
    avgHint: "Среднее по средним классов",
    thisWeek: "На этой неделе",
    weekHint: (q: number, c: number) => `тесты · беседы (всего ${q} · ${c})`,
    xpWeek: "XP, неделя",
    xpWeekHint: "Все классы, из тестов",
    compare: "Сравнение классов",
    compareHint: "По недельному XP; нажмите на название — отчёт",
    compareHead: ["Класс", "Ученики", "Активны за неделю", "Тесты", "Беседы", "XP, неделя", "Средний результат", "Код"],
    topWeek: "Самые активные за неделю",
    topWeekHint: "XP за последние 7 дней, все классы",
    topAll: "По общему XP",
    topAllHint: "За всё время, все классы",
    noXp: "Пока никто не набрал XP.",
    activity4: "Активность, 4 недели",
    activityHint: "Тесты и беседы по всем классам",
    heroTalks: "Беседы с предками",
    heroTalksHint: "С кем говорили чаще всего",
    noTalks: "Пока никто не беседовал с предками.",
    talks: (n: number) => `${n} ${ruPlural(n, "беседа", "беседы", "бесед")}`,
    weakTopics: "Самые слабые темы",
    weakHint: "По всем классам, самая низкая первой",
    noQuizzes: "Тесты пока не решали.",
    topicsHead: ["Тема", "Попытки", "Ученики", "Средний результат"],
  },
  en: {
    loading: "Loading…",
    platform: "Teacher platform",
    title: "Overall statistics",
    subtitle: (n: number) => `Across ${n} ${n === 1 ? "class" : "classes"}. Week — the last 7 days, XP — earned in quizzes.`,
    noClasses1: "No classes yet. ",
    createFirst: "Create the first one",
    noClasses2: " — statistics will appear here.",
    classes: "Classes",
    pupils: "Pupils",
    activeWeek: "Active this week",
    allActive: "Everyone practised",
    idle: (n: number) => `${n} ${n === 1 ? "child is" : "children are"} idle this week`,
    avgScore: "Average score",
    avgHint: "Average of the class averages",
    thisWeek: "This week",
    weekHint: (q: number, c: number) => `quizzes · chats (total ${q} · ${c})`,
    xpWeek: "XP, week",
    xpWeekHint: "All classes, from quizzes",
    compare: "Class comparison",
    compareHint: "By weekly XP; tap a name for the report",
    compareHead: ["Class", "Pupils", "Active this week", "Quizzes", "Chats", "XP, week", "Average score", "Code"],
    topWeek: "Most active this week",
    topWeekHint: "XP for the last 7 days, all classes",
    topAll: "By total XP",
    topAllHint: "All time, all classes",
    noXp: "Nobody has earned XP yet.",
    activity4: "Activity, 4 weeks",
    activityHint: "Quizzes and chats across all classes",
    heroTalks: "Chats with ancestors",
    heroTalksHint: "Who was talked to most often",
    noTalks: "Nobody has chatted with the ancestors yet.",
    talks: (n: number) => `${n} ${n === 1 ? "chat" : "chats"}`,
    weakTopics: "Weakest topics",
    weakHint: "Across all classes, lowest first",
    noQuizzes: "No quizzes taken yet.",
    topicsHead: ["Topic", "Attempts", "Pupils", "Average score"],
  },
};

function scoreTone(pct: number | null): "ok" | "warn" | "dust" {
  if (pct === null) return "dust";
  if (pct < 50) return "warn";
  if (pct >= 75) return "ok";
  return "dust";
}

/** Bola belgisi: maskot bo'lsa — u, bo'lmasa qahramon boshi. */
function Face({ p }: { p: TopPupil }) {
  return (
    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-zar/30 bg-steel/60">
      {isMascot(p.avatar?.mascot) ? (
        <MascotImage code={p.avatar?.mascot} size={30} />
      ) : (
        <Character gender={p.avatar?.gender} archetype={p.avatar?.archetype} equipped={p.avatar?.equipped ?? {}} size={36} crop="head" />
      )}
    </span>
  );
}

function TopList({ rows, value, unit }: { rows: TopPupil[]; value: (p: TopPupil) => number; unit: string }) {
  const t = useT(TXT);
  if (rows.length === 0) return <Empty>{t.noXp}</Empty>;
  const top = value(rows[0]) || 1;
  return (
    <ol className="space-y-1.5">
      {rows.map((p, i) => (
        <li key={p.profileId} className="relative overflow-hidden rounded-sm border border-steel-2/70 bg-steel/30">
          <div aria-hidden className="absolute inset-y-0 left-0 bg-zar/10" style={{ width: `${Math.max(4, Math.round((value(p) / top) * 100))}%` }} />
          <div className="relative flex items-center gap-3 px-3 py-1.5 text-sm">
            <span className="w-7 shrink-0 text-center font-display text-sm font-bold text-zar-bright">{MEDALS[i] ?? i + 1}</span>
            <Face p={p} />
            <Link
              href={`/oqituvchi/oquvchi/${p.profileId}`}
              title={topPupilName(p)}
              className="min-w-0 flex-1 truncate font-semibold text-marble underline-offset-4 hover:text-zar-bright hover:underline"
            >
              {topPupilName(p)}
            </Link>
            <Link href={`/oqituvchi/sinf/${p.classroomId}`} className="hidden shrink-0 text-[11px] text-dust hover:text-marble sm:inline">
              {p.classroomName}
            </Link>
            {/* Telefonda qat'iy kenglik yo'q: ism uchun joy qolsin (375 px da 93 px ga qirqilardi) */}
            <span className="shrink-0 whitespace-nowrap text-right font-display text-sm font-bold text-zar-bright sm:w-20">
              {value(p)} {unit}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Umumiy statistika — o'qituvchining barcha sinflari bir sahifada: jami
 * raqamlar, sinflar solishtiruvi, to'rt haftalik faollik, eng zaif mavzular,
 * eng faol bolalar va ajdodlar. Har bir raqam sinf sahifasidagi bilan bir xil
 * manbadan — serverdagi bitta yig'uvchi.
 */
export default function StatistikaPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const [o, setO] = useState<TeacherOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    teacherApi<TeacherOverview>("/api/teacher/overview").then(setO).catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!o) return <Spinner label={t.loading} />;

  const perClass = [...o.perClass].sort((a, b) => b.xpWeek - a.xpWeek || b.activeWeek - a.activeWeek);

  return (
    <div className="space-y-8">
      <header>
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">{t.platform}</p>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{t.title}</h1>
        <p className="mt-2 text-sm text-dust">{t.subtitle(o.classes)}</p>
      </header>

      {o.classes === 0 ? (
        <Empty>
          {t.noClasses1}
          <Link href="/oqituvchi" className="text-zar-bright underline-offset-4 hover:underline">{t.createFirst}</Link>
          {t.noClasses2}
        </Empty>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatTile label={t.classes} value={o.classes} />
            <StatTile label={t.pupils} value={o.pupils} tone="feruza" />
            <StatTile
              label={t.activeWeek}
              value={o.pupils === 0 ? "—" : `${o.activeWeek} / ${o.pupils}`}
              tone={o.pupils > 0 && o.activeWeek < o.pupils / 2 ? "qon" : "zar"}
              hint={o.idleWeek === 0 ? t.allActive : t.idle(o.idleWeek)}
            />
            <StatTile
              label={t.avgScore}
              value={o.avgScorePct === null ? "—" : `${o.avgScorePct} %`}
              tone={o.avgScorePct !== null && o.avgScorePct < 50 ? "qon" : "zar"}
              hint={t.avgHint}
            />
            <StatTile label={t.thisWeek} value={`${o.quizzesWeek} · ${o.chatsWeek}`} tone="dust" hint={t.weekHint(o.quizzesTotal, o.chatsTotal)} />
            <StatTile label={t.xpWeek} value={o.xpWeek} tone="feruza" hint={t.xpWeekHint} />
          </div>

          <AdminCard title={t.compare} action={<span className="text-[11px] text-dust">{t.compareHint}</span>}>
            <Table head={t.compareHead}>
              {perClass.map((c) => {
                const share = c.pupils === 0 ? 0 : Math.round((c.activeWeek / c.pupils) * 100);
                return (
                  <Row key={c.id}>
                    <Cell className="font-semibold">
                      <Link href={`/oqituvchi/sinf/${c.id}`} className="text-marble underline-offset-4 hover:text-zar-bright hover:underline">{c.nameUz}</Link>
                      {c.schoolUz && <span className="ml-2 text-[11px] text-dust">{c.schoolUz}</span>}
                    </Cell>
                    <Cell>{c.pupils}</Cell>
                    <Cell>
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 rounded-sm bg-steel/70">
                          <div className={`h-2 rounded-sm ${share < 50 ? "bg-qon/70" : "bg-feruza/70"}`} style={{ width: `${share}%` }} />
                        </div>
                        <span className="text-dust">{c.activeWeek} / {c.pupils}</span>
                      </div>
                    </Cell>
                    <Cell className="text-dust">{c.quizzesWeek}</Cell>
                    <Cell className="text-dust">{c.chatsWeek}</Cell>
                    <Cell className="font-semibold text-zar-bright">{c.xpWeek}</Cell>
                    <Cell>{c.avgScorePct === null ? <span className="text-dust">—</span> : <Pill tone={scoreTone(c.avgScorePct)}>{c.avgScorePct} %</Pill>}</Cell>
                    <Cell className="font-mono text-[11px] tracking-[0.2em] text-dust">{c.code}</Cell>
                  </Row>
                );
              })}
            </Table>
          </AdminCard>

          <div className="grid gap-6 lg:grid-cols-2">
            <AdminCard title={t.topWeek} action={<span className="text-[11px] text-dust">{t.topWeekHint}</span>}>
              <TopList rows={o.topWeek} value={(p) => p.xpWeek} unit="XP" />
            </AdminCard>
            <AdminCard title={t.topAll} action={<span className="text-[11px] text-dust">{t.topAllHint}</span>}>
              <TopList rows={o.topAll} value={(p) => p.xp} unit="XP" />
            </AdminCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <AdminCard title={t.activity4} action={<span className="text-[11px] text-dust">{t.activityHint}</span>}>
              <WeekBars weeks={o.weeks} />
            </AdminCard>
            <AdminCard title={t.heroTalks} action={<span className="text-[11px] text-dust">{t.heroTalksHint}</span>}>
              {o.heroes.length === 0 ? <Empty>{t.noTalks}</Empty> : (
                <ul className="flex flex-wrap gap-2">
                  {o.heroes.map((h) => (
                    <li key={h.slug ?? h.nameUz} className="rounded-sm border border-zar/25 bg-steel/60 px-3 py-1.5 text-xs">
                      <span className="font-semibold text-marble">{inLang(h.nameRu, h.nameUz, lang)}</span>
                      <span className="text-dust"> · {t.talks(h.conversations)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </AdminCard>
          </div>

          <div id="mavzular" className="scroll-mt-24">
            <AdminCard title={t.weakTopics} action={<span className="text-[11px] text-dust">{t.weakHint}</span>}>
              {o.topics.length === 0 ? <Empty>{t.noQuizzes}</Empty> : (
                <Table head={t.topicsHead}>
                  {o.topics.map((topic) => (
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
          </div>
        </>
      )}
    </div>
  );
}
