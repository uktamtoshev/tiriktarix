"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { teacherApi, TeacherClass } from "@/lib/teacher";
import { AdminButton, AdminCard, Empty, Notice, Pill, Spinner, StatTile } from "@/components/admin/ui";

/**
 * Bosh sahifa: sinflar va umumiy raqamlar. O'qituvchi haftada bir kiradi —
 * unga «kim to'xtab qoldi» sinf sahifasida, bu yerda esa umumiy manzara.
 */
export default function OqituvchiBoshPage() {
  const [classes, setClasses] = useState<TeacherClass[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    teacherApi<TeacherClass[]>("/api/teacher/classes")
      .then((list) => {
        setClasses(list);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await teacherApi<TeacherClass>("/api/teacher/classes", { method: "POST", body: JSON.stringify({ nameUz: name.trim() }) });
      setName("");
      load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const totalPupils = classes?.reduce((n, c) => n + c.pupils, 0) ?? 0;
  const totalActive = classes?.reduce((n, c) => n + c.activeWeek, 0) ?? 0;

  return (
    <div className="space-y-8">
      <header>
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{"O'qituvchi platformasi"}</p>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">Mening sinflarim</h1>
      </header>

      {error && <Notice>{error}</Notice>}

      {classes && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Sinflar" value={classes.length} />
          <StatTile label="O'quvchilar" value={totalPupils} tone="feruza" />
          <StatTile
            label="Shu hafta faol"
            value={totalPupils === 0 ? "—" : `${totalActive} / ${totalPupils}`}
            tone={totalPupils > 0 && totalActive < totalPupils / 2 ? "qon" : "zar"}
            hint="Oxirgi 7 kunda saytga kirgan bolalar"
          />
          <StatTile label="Sinf kodi" value="6 belgi" tone="dust" hint="Bola saytda «Mening sinfim» (/sinfim) sahifasida kiritadi" />
        </div>
      )}

      <AdminCard title="Yangi sinf" action={<span className="text-[11px] text-dust">Nomini yozing — kod avtomatik beriladi</span>}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="7-A"
            maxLength={60}
            className="flex-1 rounded-sm border border-zar/25 bg-steel/70 px-3 py-2.5 text-sm text-parchment outline-none focus:border-zar/70"
          />
          <AdminButton variant="zar" onClick={create} disabled={busy || !name.trim()}>Sinf yaratish</AdminButton>
        </div>
      </AdminCard>

      {classes === null && !error && <Spinner label="Yuklanmoqda…" />}
      {classes && classes.length === 0 && <Empty>{"Hali sinf yo'q. Birinchisini yarating."}</Empty>}

      {classes && classes.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <AdminCard
              key={c.id}
              title={c.nameUz}
              action={<span className="text-[11px] text-dust">{c.schoolUz ?? ""}</span>}
            >
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">Sinf kodi</p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-[0.3em] text-zar-bright">{c.code}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Pill tone="dust">{`${c.pupils} o'quvchi`}</Pill>
                {c.pupils > 0 && (
                  <Pill tone={c.activeWeek === 0 ? "warn" : c.activeWeek === c.pupils ? "ok" : "info"}>
                    {c.activeWeek} / {c.pupils} shu hafta faol
                  </Pill>
                )}
              </div>
              <div className="mt-4">
                <Link href={`/oqituvchi/sinf/${c.id}`}><AdminButton size="sm">Hisobot →</AdminButton></Link>
              </div>
            </AdminCard>
          ))}
        </div>
      )}
    </div>
  );
}
