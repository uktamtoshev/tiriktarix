"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { teacherApi, TeacherOverview, TopPupil, topPupilName } from "@/lib/teacher";
import { AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import MascotImage from "@/components/mascots/MascotImage";
import Character from "@/components/art/Character";
import { isMascot } from "@/lib/mascots";

const MEDALS = ["🥇", "🥈", "🥉"];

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
  if (rows.length === 0) return <Empty>Hali hech kim XP olmagan.</Empty>;
  const top = value(rows[0]) || 1;
  return (
    <ol className="space-y-1.5">
      {rows.map((p, i) => (
        <li key={p.profileId} className="relative overflow-hidden rounded-sm border border-steel-2/70 bg-steel/30">
          <div aria-hidden className="absolute inset-y-0 left-0 bg-zar/10" style={{ width: `${Math.max(4, Math.round((value(p) / top) * 100))}%` }} />
          <div className="relative flex items-center gap-3 px-3 py-1.5 text-sm">
            <span className="w-7 shrink-0 text-center font-display text-sm font-bold text-zar-bright">{MEDALS[i] ?? i + 1}</span>
            <Face p={p} />
            <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="min-w-0 flex-1 truncate font-semibold text-marble underline-offset-4 hover:text-zar-bright hover:underline">
              {topPupilName(p)}
            </Link>
            <Link href={`/oqituvchi/sinf/${p.classroomId}`} className="hidden shrink-0 text-[11px] text-dust hover:text-marble sm:inline">
              {p.classroomName}
            </Link>
            <span className="w-20 shrink-0 text-right font-display text-sm font-bold text-zar-bright">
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
  const [o, setO] = useState<TeacherOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    teacherApi<TeacherOverview>("/api/teacher/overview").then(setO).catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!o) return <Spinner label="Yuklanmoqda…" />;

  const perClass = [...o.perClass].sort((a, b) => b.xpWeek - a.xpWeek || b.activeWeek - a.activeWeek);

  return (
    <div className="space-y-8">
      <header>
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{"O'qituvchi platformasi"}</p>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">Umumiy statistika</h1>
        <p className="mt-2 text-sm text-dust">{`${o.classes} ta sinf bo'yicha. Hafta — oxirgi 7 kun, XP — sinovlardan olingan.`}</p>
      </header>

      {o.classes === 0 ? (
        <Empty>
          {"Hali sinf yo'q. "}
          <Link href="/oqituvchi" className="text-zar-bright underline-offset-4 hover:underline">Birinchisini yarating</Link>
          {" — statistika shu yerda paydo bo'ladi."}
        </Empty>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatTile label="Sinflar" value={o.classes} />
            <StatTile label="O'quvchilar" value={o.pupils} tone="feruza" />
            <StatTile
              label="Shu hafta faol"
              value={o.pupils === 0 ? "—" : `${o.activeWeek} / ${o.pupils}`}
              tone={o.pupils > 0 && o.activeWeek < o.pupils / 2 ? "qon" : "zar"}
              hint={o.idleWeek === 0 ? "Hamma shug'ullandi" : `${o.idleWeek} ta bola bu hafta jim`}
            />
            <StatTile
              label="O'rtacha natija"
              value={o.avgScorePct === null ? "—" : `${o.avgScorePct} %`}
              tone={o.avgScorePct !== null && o.avgScorePct < 50 ? "qon" : "zar"}
              hint="Sinflar o'rtachalarining o'rtachasi"
            />
            <StatTile label="Shu hafta" value={`${o.quizzesWeek} · ${o.chatsWeek}`} tone="dust" hint={`test · suhbat (jami ${o.quizzesTotal} · ${o.chatsTotal})`} />
            <StatTile label="XP, hafta" value={o.xpWeek} tone="feruza" hint="Barcha sinflar sinovlardan" />
          </div>

          <AdminCard title="Sinflar solishtiruvi" action={<span className="text-[11px] text-dust">{"Haftalik XP bo'yicha; nom ustiga bosing — hisobot"}</span>}>
            <Table head={["Sinf", "O'quvchilar", "Shu hafta faol", "Testlar", "Suhbatlar", "XP, hafta", "O'rtacha natija", "Kod"]}>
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
            <AdminCard title="Haftaning eng faollari" action={<span className="text-[11px] text-dust">Oxirgi 7 kunda olingan XP, barcha sinflar</span>}>
              <TopList rows={o.topWeek} value={(p) => p.xpWeek} unit="XP" />
            </AdminCard>
            <AdminCard title="Jami XP bo'yicha" action={<span className="text-[11px] text-dust">Butun davr, barcha sinflar</span>}>
              <TopList rows={o.topAll} value={(p) => p.xp} unit="XP" />
            </AdminCard>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <AdminCard title="Faollik, 4 hafta" action={<span className="text-[11px] text-dust">{"Barcha sinflar bo'yicha testlar va suhbatlar"}</span>}>
              <WeekBars weeks={o.weeks} />
            </AdminCard>
            <AdminCard title="Ajdodlar bilan suhbatlar" action={<span className="text-[11px] text-dust">{"Eng ko'p gaplashilganlar"}</span>}>
              {o.heroes.length === 0 ? <Empty>Hali hech kim ajdodlar bilan gaplashmagan.</Empty> : (
                <ul className="flex flex-wrap gap-2">
                  {o.heroes.map((h) => (
                    <li key={h.slug ?? h.nameUz} className="rounded-sm border border-zar/25 bg-steel/60 px-3 py-1.5 text-xs">
                      <span className="font-semibold text-marble">{h.nameUz}</span>
                      <span className="text-dust"> · {h.conversations} suhbat</span>
                    </li>
                  ))}
                </ul>
              )}
            </AdminCard>
          </div>

          <AdminCard title="Eng zaif mavzular" action={<span className="text-[11px] text-dust">{"Barcha sinflar bo'yicha, eng pasti birinchi"}</span>}>
            {o.topics.length === 0 ? <Empty>Hali test yechilmagan.</Empty> : (
              <Table head={["Mavzu", "Urinishlar", "O'quvchilar", "O'rtacha natija"]}>
                {o.topics.map((t) => (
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
        </>
      )}
    </div>
  );
}
