"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fmtDate, PupilDetail, pupilName, teacherApi } from "@/lib/teacher";
import { AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";

const WEEK_LABEL = ["Shu hafta", "O'tgan hafta", "2 hafta oldin", "3 hafta oldin"];

/**
 * Bitta o'quvchi: to'rt haftalik faollik, testlar, suhbatlashgan ajdodlar,
 * yutuqlar, filmlar. O'qituvchi «bola nima qildi va qayerda qoqildi»
 * degan savolga shu yerdan javob topadi.
 */
export default function OquvchiPage() {
  const { profileId } = useParams<{ profileId: string }>();
  const [d, setD] = useState<PupilDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    teacherApi<PupilDetail>(`/api/teacher/pupils/${profileId}`).then(setD).catch((e: Error) => setError(e.message));
  }, [profileId]);

  if (error) return <Notice>{error}</Notice>;
  if (!d) return <Spinner label="Yuklanmoqda…" />;

  const p = d.pupil;
  const maxWeek = Math.max(1, ...d.weeks.map((w) => w.quizzes + w.chats));
  const earned = d.achievements.filter((a) => a.earned);

  return (
    <div className="space-y-8">
      <Link href={`/oqituvchi/sinf/${d.classroomId}`} className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">← {d.classroomName}</Link>

      <header>
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{d.schoolUz ?? d.classroomName}</p>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{pupilName(p)}</h1>
      </header>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatTile label="Daraja" value={p.level} hint={p.rankUz} />
        <StatTile label="XP" value={p.xp} tone="feruza" />
        <StatTile label="Seriya" value={`${p.streakDays} kun`} />
        <StatTile label="Oxirgi faollik" value={fmtDate(p.lastActiveDate)} />
      </div>

      {/* To'rt hafta: oddiy gorizontal ustunlar, kutubxonasiz */}
      <AdminCard title="Faollik, 4 hafta" action={<span className="text-[11px] text-dust">Testlar va suhbatlar soni</span>}>
        <div className="space-y-3">
          {d.weeks.map((w) => {
            const n = w.quizzes + w.chats;
            return (
              <div key={w.weeksAgo} className="flex items-center gap-3 text-xs">
                <span className="w-28 shrink-0 text-dust">{WEEK_LABEL[w.weeksAgo]}</span>
                <div className="h-3 flex-1 rounded-sm bg-steel/60">
                  <div className="h-3 rounded-sm bg-zar/80" style={{ width: `${Math.round((n / maxWeek) * 100)}%` }} />
                </div>
                <span className="w-44 shrink-0 text-dust">{w.quizzes} test · {w.chats} suhbat · {w.xp} XP</span>
              </div>
            );
          })}
        </div>
      </AdminCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title="Testlar" action={<span className="text-[11px] text-dust">{`Jami ${p.quizzesTotal}, oxirgi 50 tasi`}</span>}>
          {d.quizzes.length === 0 ? <Empty>Hali test yechmagan.</Empty> : (
            <Table head={["Sana", "Mavzu", "Natija", "XP"]}>
              {d.quizzes.map((q, i) => {
                const weak = q.total > 0 && q.score / q.total < 0.5;
                return (
                  <Row key={i}>
                    <Cell className="text-[11px] text-dust">{fmtDate(q.at)}</Cell>
                    <Cell>{q.scopeLabel}</Cell>
                    <Cell><Pill tone={weak ? "warn" : "ok"}>{q.score} / {q.total}</Pill></Cell>
                    <Cell className="text-dust">+{q.xp}</Cell>
                  </Row>
                );
              })}
            </Table>
          )}
        </AdminCard>

        <AdminCard title="Ajdodlar bilan suhbatlar" action={<span className="text-[11px] text-dust">{`${p.heroesTalked} ta ajdod`}</span>}>
          {d.heroes.length === 0 ? <Empty>Hali hech kim bilan gaplashmagan.</Empty> : (
            <Table head={["Ajdod", "Suhbatlar", "Oxirgisi"]}>
              {d.heroes.map((h, i) => (
                <Row key={i}>
                  <Cell className="font-semibold">{h.nameUz}</Cell>
                  <Cell>{h.conversations}</Cell>
                  <Cell className="text-[11px] text-dust">{fmtDate(h.last)}</Cell>
                </Row>
              ))}
            </Table>
          )}
        </AdminCard>

        <AdminCard title="Yutuqlar" action={<span className="text-[11px] text-dust">{`${earned.length} / ${d.achievements.length}`}</span>}>
          {earned.length === 0 ? <Empty>Hali yutuq yo'q.</Empty> : (
            <ul className="space-y-2 text-sm">
              {earned.map((a) => (
                <li key={a.code} className="flex gap-3"><span aria-hidden>{a.emoji}</span><span><span className="font-semibold text-marble">{a.titleUz}</span> <span className="text-dust">— {a.descriptionUz}</span></span></li>
              ))}
            </ul>
          )}
        </AdminCard>

        <AdminCard title="Filmlar" action={<span className="text-[11px] text-dust">{`${d.films.filter((f) => f.completedAt).length} ta oxirigacha`}</span>}>
          {d.films.length === 0 ? <Empty>Hali film ko'rmagan.</Empty> : (
            <Table head={["Film", "Boshladi", "Tugatdi"]}>
              {d.films.map((f, i) => (
                <Row key={i}>
                  <Cell className="font-semibold">{f.titleUz}</Cell>
                  <Cell className="text-[11px] text-dust">{fmtDate(f.startedAt)}</Cell>
                  <Cell className="text-[11px] text-dust">{f.completedAt ? fmtDate(f.completedAt) : "—"}</Cell>
                </Row>
              ))}
            </Table>
          )}
        </AdminCard>
      </div>
    </div>
  );
}
