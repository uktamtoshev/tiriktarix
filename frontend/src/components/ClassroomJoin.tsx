"use client";

import { useEffect, useState } from "react";
import { authApi, fetchClassLeaderboard, getToken, MyClass } from "@/lib/api";
import { useT } from "@/lib/lang";
import Panel from "@/components/ui/Panel";
import { ButtonLink } from "@/components/ui/Button";

const TXT = {
  ru: {
    title: "Класс",
    inClass: (name: string) => `Ты в классе «${name}»`,
    school: (s: string) => `Школа: ${s}`,
    place: (n: number) => `${n}-е место в классе`,
    none: "Ты пока не в классе. Учитель дал код? Введи его на странице «Мой класс».",
    open: "Мой класс",
    join: "Ввести код",
  },
  uz: {
    title: "Sinf",
    inClass: (name: string) => `Sen «${name}» sinfidasan`,
    school: (s: string) => `Maktab: ${s}`,
    place: (n: number) => `Sinfda ${n}-o'rin`,
    none: "Hali sinfda emassan. O'qituvching kod berdimi? Uni «Mening sinfim» sahifasida kirit.",
    open: "Mening sinfim",
    join: "Kod kiritish",
  },
  uk: {
    title: "Клас",
    inClass: (name: string) => `Ти в класі «${name}»`,
    school: (s: string) => `Школа: ${s}`,
    place: (n: number) => `${n}-е місце в класі`,
    none: "Ти поки не в класі. Учитель дав код? Введи його на сторінці «Мій клас».",
    open: "Мій клас",
    join: "Ввести код",
  },
};

/**
 * Profil sahifasidagi «Sinf» kartochkasi: holat va /sinfim ga havola.
 * Kod kiritish formasining o'zi alohida sahifada — u yerga doskadan
 * yo'naltirish oson. Mehmonga ko'rinmaydi — sinfga faqat hisobi bor bola
 * qo'shiladi.
 */
export default function ClassroomJoin() {
  const t = useT(TXT);
  const [signedIn, setSignedIn] = useState(false);
  const [mine, setMine] = useState<MyClass | null>(null);
  /** Sinfdagi o'rin (B25); olinmasa — null va qator ko'rinmaydi. */
  const [classRank, setClassRank] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const ok = Boolean(getToken());
    const load = ok ? authApi<MyClass | null>("/api/classroom/mine").catch(() => null) : Promise.resolve(null);
    load.then((klass) => {
      if (!alive) return;
      setSignedIn(ok);
      setMine(klass);
    });
    return () => {
      alive = false;
    };
  }, []);

  // O'rin alohida so'rov: sinf kartochkasi unga kutib turmaydi, xato bo'lsa — qator yo'q
  useEffect(() => {
    if (!mine) return;
    let alive = true;
    fetchClassLeaderboard("WEEK")
      .then((board) => alive && setClassRank(board?.classRank ?? null))
      .catch(() => alive && setClassRank(null));
    return () => {
      alive = false;
    };
  }, [mine]);

  if (!signedIn) return null;

  return (
    <section>
      <h2 className="font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">{t.title}</h2>
      <Panel corners className="mt-3 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        {mine ? (
          <div>
            <p className="font-display text-base font-bold uppercase tracking-[0.05em] text-marble">{t.inClass(mine.nameUz)}</p>
            {mine.schoolUz && <p className="mt-1 text-xs text-dust">{t.school(mine.schoolUz)}</p>}
            {classRank !== null && <p className="mt-1 text-xs font-semibold text-zar-bright">{t.place(classRank)}</p>}
          </div>
        ) : (
          <p className="max-w-md text-sm leading-relaxed text-dust">{t.none}</p>
        )}
        <ButtonLink href="/sinfim" variant={mine ? "steel" : "zar"} size="sm" className="shrink-0">
          {mine ? t.open : t.join}
        </ButtonLink>
      </Panel>
    </section>
  );
}
