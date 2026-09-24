"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  classAverage, ClassPupil, ClassReport, fmtDate, isIdle, Period, PERIOD_LABEL, pupilName, pupilsCsv,
  rankPupils, teacherApi, xpFor,
} from "@/lib/teacher";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import PupilCards from "@/components/teacher/PupilCards";

type Sort = "week" | "xp" | "avg" | "name";
type View = "cards" | "table";

const SORTS: [Sort, string][] = [["week", "Haftalik faollik"], ["xp", "XP"], ["avg", "O'rtacha natija"], ["name", "Ism"]];
const MEDALS = ["🥇", "🥈", "🥉"];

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
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ClassReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("week");
  const [period, setPeriod] = useState<Period>("WEEK");
  const [query, setQuery] = useState("");
  /** Kartochkalar — sinfni «yuzidan» ko'rish (ClassDojo uslubi); jadval — raqamlar bilan ishlash. */
  const [view, setView] = useState<View>("cards");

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

  const remove = async (p: ClassPupil) => {
    if (!window.confirm(`${pupilName(p)} ni sinfdan chiqarasizmi? Progressi saqlanadi.`)) return;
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
    const blob = new Blob([pupilsCsv(pupils)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${report.classroom.nameUz.replace(/[^\p{L}\p{N}-]+/gu, "_")}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <Link href="/oqituvchi" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">← Sinflar</Link>

      {error && <Notice>{error}</Notice>}
      {!report && !error && <Spinner label="Yuklanmoqda…" />}

      {report && (
        <>
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{report.classroom.schoolUz ?? "Sinf"}</p>
              <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{report.classroom.nameUz}</h1>
            </div>
            <div className="text-right">
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">Sinf kodi</p>
              <p className="font-mono text-2xl font-bold tracking-[0.3em] text-zar-bright">{report.classroom.code}</p>
              <p className="text-[11px] text-dust">Bola saytda «Mening sinfim» (/sinfim) sahifasida kiritadi</p>
            </div>
          </header>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile label="O'quvchilar" value={all.length} />
            <StatTile
              label="Shu hafta faol"
              value={`${all.length - idle.length} / ${all.length}`}
              tone="feruza"
              hint={idle.length === 0 ? "Hamma shug'ullandi" : `${idle.length} ta bola bu hafta hech narsa qilmadi`}
            />
            <StatTile
              label="O'rtacha natija"
              value={avg === null ? "—" : `${avg} %`}
              tone={avg !== null && avg < 50 ? "qon" : "zar"}
              hint="Barcha testlardagi to'g'ri javoblar ulushi"
            />
            <StatTile label="Shu hafta" value={`${quizzesWeek} · ${chatsWeek}`} tone="dust" hint="test · suhbat" />
          </div>

          {all.length === 0 ? (
            <Empty>{"Hali hech kim qo'shilmadi. O'quvchilarga sinf kodini bering: "}{report.classroom.code}</Empty>
          ) : (
            <>
              {/* ===================== Reyting ===================== */}
              <AdminCard
                title="Reyting jadvali"
                action={
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(PERIOD_LABEL) as Period[]).map((p) => (
                      <AdminButton key={p} size="sm" variant={period === p ? "zar" : undefined} onClick={() => setPeriod(p)} aria-pressed={period === p}>
                        {PERIOD_LABEL[p]}
                      </AdminButton>
                    ))}
                  </div>
                }
              >
                <p className="mb-4 text-[11px] text-dust">
                  {period === "ALL"
                    ? "Jami XP bo'yicha — butun davr."
                    : `${period === "WEEK" ? "Oxirgi 7" : "Oxirgi 30"} kunda sinovlardan olingan XP. Bu davrda XP olmaganlar ro'yxatda yo'q.`}
                </p>
                {ranked.length === 0 ? (
                  <Empty>Bu davrda hali hech kim XP olmadi.</Empty>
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
                            <span className="hidden text-[11px] text-dust sm:inline">{p.level}-daraja · {p.rankUz}</span>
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
                <AdminCard title="Sinf faolligi, 4 hafta" action={<span className="text-[11px] text-dust">{"Butun sinf bo'yicha testlar va suhbatlar"}</span>}>
                  <WeekBars weeks={report.weeks} />
                </AdminCard>

                <AdminCard title="Ajdodlar bilan suhbatlar" action={<span className="text-[11px] text-dust">{"Sinf eng ko'p gaplashganlar"}</span>}>
                  {report.heroes.length === 0 ? <Empty>Hali hech kim ajdodlar bilan gaplashmagan.</Empty> : (
                    <ul className="flex flex-wrap gap-2">
                      {report.heroes.map((h) => (
                        <li key={h.slug ?? h.nameUz} className="rounded-sm border border-zar/25 bg-steel/60 px-3 py-1.5 text-xs">
                          <span className="font-semibold text-marble">{h.nameUz}</span>
                          <span className="text-dust"> · {h.conversations} suhbat</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </AdminCard>
              </div>

              {/* ===================== Mavzular ===================== */}
              <AdminCard title="Mavzular bo'yicha natija" action={<span className="text-[11px] text-dust">Eng zaif mavzu birinchi — darsda shuni takrorlang</span>}>
                {report.topics.length === 0 ? <Empty>Sinf hali test yechmagan.</Empty> : (
                  <Table head={["Mavzu", "Urinishlar", "O'quvchilar", "O'rtacha natija"]}>
                    {report.topics.map((t) => (
                      <Row key={t.scope}>
                        <Cell className="font-semibold">{t.label}</Cell>
                        <Cell className="text-dust">{t.attempts}</Cell>
                        <Cell className="text-dust">{t.pupils}</Cell>
                        <Cell>
                          <div className="flex items-center gap-3">
                            <div className="h-2 w-32 rounded-sm bg-steel/70">
                              <div className={`h-2 rounded-sm ${t.avgScorePct < 50 ? "bg-qon/70" : t.avgScorePct >= 75 ? "bg-feruza/70" : "bg-zar/70"}`} style={{ width: `${t.avgScorePct}%` }} />
                            </div>
                            <Pill tone={scoreTone(t.avgScorePct)}>{t.avgScorePct} %</Pill>
                          </div>
                        </Cell>
                      </Row>
                    ))}
                  </Table>
                )}
              </AdminCard>

              {/* ===================== O'quvchilar: kartochkalar / jadval ===================== */}
              <AdminCard
                title="O'quvchilar"
                action={
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="mr-2 inline-flex overflow-hidden rounded-sm border border-zar/30">
                      {([["cards", "Kartochkalar"], ["table", "Jadval"]] as [View, string][]).map(([v, label]) => (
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
                      placeholder="Ism bo'yicha qidirish"
                      aria-label="Ism bo'yicha qidirish"
                      className="w-44 rounded-sm border border-zar/25 bg-steel/70 px-3 py-1.5 text-xs text-parchment outline-none focus:border-zar/70"
                    />
                    <AdminButton size="sm" onClick={exportCsv}>CSV yuklab olish</AdminButton>
                  </div>
                }
              >
                {view === "cards" ? (
                  <PupilCards pupils={pupils} period={period} onPeriod={setPeriod} />
                ) : (
                <>
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-dust">Saralash:</span>
                  {SORTS.map(([s, label]) => (
                    <AdminButton key={s} size="sm" variant={sort === s ? "zar" : undefined} onClick={() => setSort(s)} aria-pressed={sort === s}>{label}</AdminButton>
                  ))}
                  <span className="ml-auto text-[11px] text-dust">Ism ustiga bosing — batafsil sahifa ochiladi</span>
                </div>
                {pupils.length === 0 ? <Empty>Bunday ism topilmadi.</Empty> : (
                  <Table head={["O'quvchi", "Daraja", "XP", "Seriya", "7 kunda", "O'rtacha", "Xatosiz", "Ajdodlar", "Filmlar", "Yutuqlar", "Oxirgi faollik", ""]}>
                    {pupils.map((p) => {
                      const off = isIdle(p);
                      return (
                        <Row key={p.profileId}>
                          <Cell className="font-semibold">
                            <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="text-marble underline-offset-4 hover:text-zar-bright hover:underline">{pupilName(p)}</Link>
                          </Cell>
                          <Cell className="text-dust">{p.level} · {p.rankUz}</Cell>
                          <Cell>
                            {p.xp}
                            {p.xpWeek > 0 && <span className="ml-1 text-[11px] text-feruza-bright">+{p.xpWeek}</span>}
                          </Cell>
                          <Cell className="text-dust">{p.streakDays} kun</Cell>
                          <Cell><Pill tone={off ? "dust" : "ok"}>{p.quizzesWeek} test · {p.chatsWeek} suhbat</Pill></Cell>
                          <Cell>{p.avgScorePct === null ? <span className="text-dust">—</span> : <Pill tone={scoreTone(p.avgScorePct)}>{p.avgScorePct} %</Pill>}</Cell>
                          <Cell className="text-dust">{p.perfectQuizzes} / {p.quizzesTotal}</Cell>
                          <Cell className="text-dust">{p.heroesTalked}</Cell>
                          <Cell className="text-dust">{p.filmsCompleted}</Cell>
                          <Cell className="text-dust">{p.achievementsEarned} / {p.achievementsTotal}</Cell>
                          <Cell className="text-[11px] text-dust">{fmtDate(p.lastActiveDate)}</Cell>
                          <Cell className="text-right"><AdminButton size="sm" onClick={() => remove(p)}>Chiqarish</AdminButton></Cell>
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
    </div>
  );
}
