"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ClassPupil, ClassReport, fmtDate, pupilName, teacherApi } from "@/lib/teacher";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, StatTile, Table } from "@/components/admin/ui";

type Sort = "week" | "xp" | "name";

/**
 * Sinf sahifasi: o'quvchilar jadvali. Standart saralash — haftalik faollik
 * bo'yicha: to'xtab qolganlar pastda, kulrang belgi bilan.
 */
export default function SinfPage() {
  const { id } = useParams<{ id: string }>();
  const [report, setReport] = useState<ClassReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("week");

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

  const pupils = [...(report?.pupils ?? [])].sort((a, b) => {
    if (sort === "xp") return b.xp - a.xp;
    if (sort === "week") return b.quizzesWeek + b.chatsWeek - (a.quizzesWeek + a.chatsWeek) || b.xp - a.xp;
    return pupilName(a).localeCompare(pupilName(b));
  });
  const activeWeek = pupils.filter((p) => p.quizzesWeek + p.chatsWeek > 0).length;

  return (
    <div className="space-y-8">
      <Link href="/oqituvchi" className="text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">← Sinflar</Link>

      {error && <Notice>{error}</Notice>}
      {!report && !error && <Spinner label="Yuklanmoqda…" />}

      {report && (
        <>
          <header>
            <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{report.classroom.schoolUz ?? "Sinf"}</p>
            <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{report.classroom.nameUz}</h1>
          </header>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatTile label="O'quvchilar" value={pupils.length} />
            <StatTile label="Shu hafta faol" value={activeWeek} tone="feruza" hint={`${pupils.length - activeWeek} ta bola bu hafta hech narsa qilmadi`} />
            <StatTile label="Sinf kodi" value={report.classroom.code} hint="Bola profilida «Sinf» bo'limida kiritadi" />
          </div>

          {pupils.length === 0 ? (
            <Empty>Hali hech kim qo'shilmadi. O'quvchilarga sinf kodini bering: {report.classroom.code}</Empty>
          ) : (
            <AdminCard title="O'quvchilar" action={<span className="text-[11px] text-dust">Ism ustiga bosing — batafsil sahifa ochiladi</span>}>
              <div className="mb-4 flex flex-wrap gap-2">
                {([["week", "Haftalik faollik"], ["xp", "XP"], ["name", "Ism"]] as [Sort, string][]).map(([s, label]) => (
                  <AdminButton key={s} size="sm" variant={sort === s ? "zar" : undefined} onClick={() => setSort(s)}>{label}</AdminButton>
                ))}
              </div>
              <Table head={["O'quvchi", "Daraja", "XP", "Seriya", "7 kunda", "Ajdodlar", "Oxirgi faollik", ""]}>
                {pupils.map((p) => {
                  const idle = p.quizzesWeek + p.chatsWeek === 0;
                  return (
                    <Row key={p.profileId}>
                      <Cell className="font-semibold">
                        <Link href={`/oqituvchi/oquvchi/${p.profileId}`} className="text-marble underline-offset-4 hover:text-zar-bright hover:underline">{pupilName(p)}</Link>
                      </Cell>
                      <Cell className="text-dust">{p.level} · {p.rankUz}</Cell>
                      <Cell>{p.xp}</Cell>
                      <Cell className="text-dust">{p.streakDays} kun</Cell>
                      <Cell><Pill tone={idle ? "dust" : "ok"}>{p.quizzesWeek} test · {p.chatsWeek} suhbat</Pill></Cell>
                      <Cell className="text-dust">{p.heroesTalked}</Cell>
                      <Cell className="text-[11px] text-dust">{fmtDate(p.lastActiveDate)}</Cell>
                      <Cell className="text-right"><AdminButton size="sm" onClick={() => remove(p)}>Chiqarish</AdminButton></Cell>
                    </Row>
                  );
                })}
              </Table>
            </AdminCard>
          )}
        </>
      )}
    </div>
  );
}
