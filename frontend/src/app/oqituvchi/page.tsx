"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { teacherApi, TeacherClass } from "@/lib/teacher";
import { useT } from "@/lib/lang";
import { AdminButton, AdminCard, Empty, Notice, Pill, Spinner, StatTile } from "@/components/admin/ui";

const TXT = {
  uz: {
    platform: "O'qituvchi platformasi",
    title: "Mening sinflarim",
    classes: "Sinflar",
    pupils: "O'quvchilar",
    activeWeek: "Shu hafta faol",
    activeHint: "Oxirgi 7 kunda saytga kirgan bolalar",
    classCode: "Sinf kodi",
    codeValue: "6 belgi",
    codeHint: "Bola saytda «Mening sinfim» (/sinfim) sahifasida kiritadi",
    newClass: "Yangi sinf",
    newClassHint: "Nomini yozing — kod avtomatik beriladi",
    create: "Sinf yaratish",
    loading: "Yuklanmoqda…",
    empty: "Hali sinf yo'q. Birinchisini yarating.",
    pupilsCount: (n: number) => `${n} o'quvchi`,
    activePill: (a: number, n: number) => `${a} / ${n} shu hafta faol`,
    report: "Hisobot →",
  },
  ru: {
    platform: "Платформа учителя",
    title: "Мои классы",
    classes: "Классы",
    pupils: "Ученики",
    activeWeek: "Активны на этой неделе",
    activeHint: "Дети, заходившие на сайт за последние 7 дней",
    classCode: "Код класса",
    codeValue: "6 символов",
    codeHint: "Ребёнок вводит его на сайте на странице «Мой класс» (/sinfim)",
    newClass: "Новый класс",
    newClassHint: "Введите название — код выдаётся автоматически",
    create: "Создать класс",
    loading: "Загрузка…",
    empty: "Классов пока нет. Создайте первый.",
    pupilsCount: (n: number) => `${n} уч.`,
    activePill: (a: number, n: number) => `${a} / ${n} активны на этой неделе`,
    report: "Отчёт →",
  },
};

/**
 * Bosh sahifa: sinflar va umumiy raqamlar. O'qituvchi haftada bir kiradi —
 * unga «kim to'xtab qoldi» sinf sahifasida, bu yerda esa umumiy manzara.
 */
export default function OqituvchiBoshPage() {
  const t = useT(TXT);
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
        <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{t.platform}</p>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{t.title}</h1>
      </header>

      {error && <Notice>{error}</Notice>}

      {classes && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label={t.classes} value={classes.length} />
          <StatTile label={t.pupils} value={totalPupils} tone="feruza" />
          <StatTile
            label={t.activeWeek}
            value={totalPupils === 0 ? "—" : `${totalActive} / ${totalPupils}`}
            tone={totalPupils > 0 && totalActive < totalPupils / 2 ? "qon" : "zar"}
            hint={t.activeHint}
          />
          <StatTile label={t.classCode} value={t.codeValue} tone="dust" hint={t.codeHint} />
        </div>
      )}

      <AdminCard title={t.newClass} action={<span className="text-[11px] text-dust">{t.newClassHint}</span>}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && create()}
            placeholder="7-A"
            maxLength={60}
            className="flex-1 rounded-sm border border-zar/25 bg-steel/70 px-3 py-2.5 text-sm text-parchment outline-none focus:border-zar/70"
          />
          <AdminButton variant="zar" onClick={create} disabled={busy || !name.trim()}>{t.create}</AdminButton>
        </div>
      </AdminCard>

      {classes === null && !error && <Spinner label={t.loading} />}
      {classes && classes.length === 0 && <Empty>{t.empty}</Empty>}

      {classes && classes.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <AdminCard
              key={c.id}
              title={c.nameUz}
              action={<span className="text-[11px] text-dust">{c.schoolUz ?? ""}</span>}
            >
              <p className="font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-zar/85">{t.classCode}</p>
              <p className="mt-1 font-mono text-3xl font-bold tracking-[0.3em] text-zar-bright">{c.code}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Pill tone="dust">{t.pupilsCount(c.pupils)}</Pill>
                {c.pupils > 0 && (
                  <Pill tone={c.activeWeek === 0 ? "warn" : c.activeWeek === c.pupils ? "ok" : "info"}>
                    {t.activePill(c.activeWeek, c.pupils)}
                  </Pill>
                )}
              </div>
              <div className="mt-4">
                <Link href={`/oqituvchi/sinf/${c.id}`}><AdminButton size="sm">{t.report}</AdminButton></Link>
              </div>
            </AdminCard>
          ))}
        </div>
      )}
    </div>
  );
}
