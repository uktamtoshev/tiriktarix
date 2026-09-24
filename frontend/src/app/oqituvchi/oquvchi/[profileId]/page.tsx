"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fmtDate, PupilDetail, pupilName, teacherApi } from "@/lib/teacher";
import { AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";
import WeekBars from "@/components/teacher/WeekBars";
import MascotImage from "@/components/mascots/MascotImage";

/**
 * Bitta o'quvchi: sinfdagi o'rni, daraja va keyingi darajagacha yo'l,
 * to'rt haftalik faollik, testlar (mavzu va natija bilan), suhbatlashgan
 * ajdodlar, yutuqlar (olinganlari va yo'ldagilari), filmlar. O'qituvchi
 * «bola nima qildi va qayerda qoqildi» degan savolga shu yerdan javob topadi.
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
          {p.displayName && <p className="mt-1 text-xs text-dust">Taxallus saytda: <span className="text-parchment">{p.displayName}</span></p>}
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{"Sinfdagi o'rni"}</p>
          <p className="font-display text-3xl font-bold text-zar-bright">
            {d.classRank}<span className="text-base text-dust"> / {d.classSize}</span>
          </p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-md border border-zar/15 bg-steel/50 px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-dust">Daraja</p>
          <p className="mt-1 font-display text-2xl font-bold text-zar-bright">{p.level} <span className="text-sm text-dust">· {p.rankUz}</span></p>
          <div className="mt-2 h-1.5 rounded-sm bg-steel/80"><div className="h-1.5 rounded-sm bg-zar/80" style={{ width: `${levelPct}%` }} /></div>
          <p className="mt-1 text-[11px] text-dust">{d.xpIntoLevel} / {d.xpForNext} XP keyingi darajagacha</p>
        </div>
        <StatTile label="XP" value={p.xp} tone="feruza" hint={p.xpWeek > 0 ? `+${p.xpWeek} shu hafta · +${p.xpMonth} oyda` : "Shu hafta XP olmadi"} />
        <StatTile label="Seriya" value={`${p.streakDays} kun`} hint="Ketma-ket shug'ullangan kunlar" />
        <StatTile label="Oxirgi faollik" value={fmtDate(p.lastActiveDate)} tone="dust" hint={p.quizzesWeek + p.chatsWeek === 0 ? "Bu hafta hech narsa qilmadi" : `Bu hafta ${p.quizzesWeek} test · ${p.chatsWeek} suhbat`} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile
          label="O'rtacha natija"
          value={p.avgScorePct === null ? "—" : `${p.avgScorePct} %`}
          tone={p.avgScorePct !== null && p.avgScorePct < 50 ? "qon" : "zar"}
          hint={p.quizzesTotal === 0 ? "Hali test yechmagan" : `${p.quizzesTotal} testdan to'g'ri javoblar ulushi`}
        />
        <StatTile label="Xatosiz testlar" value={`${p.perfectQuizzes} / ${p.quizzesTotal}`} tone="feruza" hint={weak > 0 ? `${weak} test 50 % dan past` : "50 % dan past natija yo'q"} />
        <StatTile label="Suhbatlar" value={p.chatsTotal} hint={`${p.heroesTalked} ta ajdod bilan`} />
        <StatTile label="Filmlar · Yutuqlar" value={`${p.filmsCompleted} · ${p.achievementsEarned}/${p.achievementsTotal}`} tone="dust" hint="oxirigacha ko'rilgan · olingan yutuqlar" />
      </div>

      <AdminCard title="Faollik, 4 hafta" action={<span className="text-[11px] text-dust">Testlar va suhbatlar soni</span>}>
        <WeekBars weeks={d.weeks} />
      </AdminCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <AdminCard title="Testlar" action={<span className="text-[11px] text-dust">{`Jami ${p.quizzesTotal}, oxirgi 50 tasi`}</span>}>
          {d.quizzes.length === 0 ? <Empty>Hali test yechmagan.</Empty> : (
            <Table head={["Sana", "Mavzu", "Natija", "XP"]}>
              {d.quizzes.map((q, i) => {
                const pct = q.total > 0 ? Math.round((q.score / q.total) * 100) : 0;
                const tone = q.total === 0 ? "dust" : pct < 50 ? "warn" : pct === 100 ? "ok" : "dust";
                return (
                  <Row key={i}>
                    <Cell className="text-[11px] text-dust">{fmtDate(q.at)}</Cell>
                    <Cell>{q.scopeLabel}</Cell>
                    <Cell><Pill tone={tone}>{q.score} / {q.total}</Pill></Cell>
                    <Cell className="text-dust">+{q.xp}</Cell>
                  </Row>
                );
              })}
            </Table>
          )}
        </AdminCard>

        <AdminCard title="Ajdodlar bilan suhbatlar" action={<span className="text-[11px] text-dust">{`${p.heroesTalked} ta ajdod · ${p.chatsTotal} suhbat`}</span>}>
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
          {earned.length === 0 ? <Empty>{"Hali yutuq yo'q."}</Empty> : (
            <ul className="space-y-2 text-sm">
              {earned.map((a) => (
                <li key={a.code} className="flex gap-3"><span aria-hidden>{a.emoji}</span><span><span className="font-semibold text-marble">{a.titleUz}</span> <span className="text-dust">— {a.descriptionUz}</span></span></li>
              ))}
            </ul>
          )}
          {pending.length > 0 && (
            <div className="mt-5 border-t border-zar/15 pt-4">
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-dust">{"Yo'lda"}</p>
              <ul className="space-y-3 text-sm">
                {pending.map((a) => {
                  const pct = Math.min(100, Math.round((a.progress / Math.max(1, a.target)) * 100));
                  return (
                    <li key={a.code}>
                      <div className="flex items-center gap-3">
                        <span aria-hidden className="opacity-60">{a.emoji}</span>
                        <span className="flex-1 text-parchment">{a.titleUz}</span>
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

        <AdminCard title="Filmlar" action={<span className="text-[11px] text-dust">{`${d.films.filter((f) => f.completedAt).length} ta oxirigacha`}</span>}>
          {d.films.length === 0 ? <Empty>{"Hali film ko'rmagan."}</Empty> : (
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
