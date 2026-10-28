"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fmtDate, inLang, PupilDetail, pupilName, ruPlural, teacherApi } from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import MascotImage from "@/components/mascots/MascotImage";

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
  const [d, setD] = useState<PupilDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    teacherApi<PupilDetail>(`/api/teacher/pupils/${profileId}`).then(setD).catch((e: Error) => setError(e.message));
  }, [profileId]);

  if (error) return <Notice>{error}</Notice>;
  if (!d) return <Spinner label={t.loading} />;

  const p = d.pupil;
  const earned = d.achievements.filter((a) => a.earned);
  const pending = d.achievements
    .filter((a) => !a.earned)
    .sort((a, b) => b.progress / Math.max(1, b.target) - a.progress / Math.max(1, a.target));
  const weak = d.quizzes.filter((q) => q.total > 0 && q.score / q.total < 0.5).length;
  const levelPct = Math.min(100, Math.round((d.xpIntoLevel / Math.max(1, d.xpForNext)) * 100));

  return (
    <div className="space-y-8">
      <Link href={`/oqituvchi/sinf/${d.classroomId}`} className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">← {d.classroomName}</Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-4">
          {p.avatar?.mascot && (
            <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-zar/30 bg-steel/50">
              <MascotImage code={p.avatar.mascot} size={56} />
            </span>
          )}
          <div>
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{d.schoolUz ?? d.classroomName}</p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{pupilName(p)}</h1>
          {p.displayName && <p className="mt-1 text-xs text-dust">{t.nickOnSite} <span className="text-parchment">{p.displayName}</span></p>}
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.classRank}</p>
          <p className="font-display text-3xl font-bold text-zar-bright">
            {d.classRank}<span className="text-base text-dust"> / {d.classSize}</span>
          </p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-zar/15 bg-steel/50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-dust">{t.level}</p>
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
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-dust">{t.onTheWay}</p>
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
    </div>
  );
}
