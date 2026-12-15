"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authApi, fetchClassLeaderboard, getRole, getToken, MyClass } from "@/lib/api";
import { useT } from "@/lib/lang";
import Panel from "@/components/ui/Panel";
import { ButtonLink } from "@/components/ui/Button";

const TXT = {
  ru: {
    title: "Класс",
    inClass: (name: string) => `Ты в классе «${name}»`,
    school: (s: string) => `Школа: ${s}`,
    place: (n: number) => `${n}-е место в классе`,
    open: "Мой класс",
    haveCode: "У меня есть код класса",
  },
  en: {
    title: "Class",
    inClass: (name: string) => `You are in the class "${name}"`,
    school: (s: string) => `School: ${s}`,
    place: (n: number) => `Place ${n} in the class`,
    open: "My class",
    haveCode: "I have a class code",
  },
  uz: {
    title: "Sinf",
    inClass: (name: string) => `Sen «${name}» sinfidasan`,
    school: (s: string) => `Maktab: ${s}`,
    place: (n: number) => `Sinfda ${n}-o'rin`,
    open: "Mening sinfim",
    haveCode: "Menda sinf kodi bor",
  },
  uk: {
    title: "Клас",
    inClass: (name: string) => `Ти в класі «${name}»`,
    school: (s: string) => `Школа: ${s}`,
    place: (n: number) => `${n}-е місце в класі`,
    open: "Мій клас",
    haveCode: "У мене є код класу",
  },
};

/**
 * Profil sahifasidagi «Sinf» kartochkasi: holat va /sinfim ga havola.
 * Faqat sinfdagi bolaga ko'rinadi. Sinfsiz (oddiy) o'quvchi hisobiga kartochka
 * o'rniga bitta ko'zga tashlanmaydigan havola: «Menda sinf kodi bor».
 */
export default function ClassroomJoin() {
  const t = useT(TXT);
  const [signedIn, setSignedIn] = useState(false);
  /** Javob kelguncha hech narsa ko'rsatilmaydi — havola sinfdagi bolada miltillamasin. */
  const [loaded, setLoaded] = useState(false);
  const [pupil, setPupil] = useState(false);
  const [mine, setMine] = useState<MyClass | null>(null);
  /** Sinfdagi o'rin (B25); olinmasa — null va qator ko'rinmaydi. */
  const [classRank, setClassRank] = useState<number | null>(null);

  useEffect(() => {
    let alive = true;
    const ok = Boolean(getToken());
    const load: Promise<MyClass | null | undefined> = ok
      ? authApi<MyClass | null>("/api/classroom/mine").then((klass) => klass ?? null, () => undefined)
      : Promise.resolve(null);
    load.then((klass) => {
      if (!alive) return;
      setSignedIn(ok);
      setPupil(ok && getRole() === "USER");
      setMine(klass ?? null);
      // Xato (undefined) bo'lsa havola ham chiqmaydi: sinfdagi bolaga «kod bor» deb ko'rsatmaymiz
      setLoaded(klass !== undefined);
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

  // Sinfda bo'lmagan (maktabsiz, oddiy) hisobga kartochka ko'rsatilmaydi:
  // sinfga o'qituvchi havolasi/QR (/sinfim?kod=…) yoki shu havola orqali qo'shiladi.
  if (!signedIn || !loaded) return null;
  if (!mine) {
    if (!pupil) return null;
    return (
      <p className="text-center text-xs text-dust">
        <Link href="/sinfim" className="underline decoration-dust/40 underline-offset-4 transition-colors hover:text-marble">
          {t.haveCode}
        </Link>
      </p>
    );
  }

  return (
    <section>
      <h2 className="font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">{t.title}</h2>
      <Panel corners className="mt-3 flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-display text-base font-bold uppercase tracking-[0.05em] text-marble">{t.inClass(mine.nameUz)}</p>
          {mine.schoolUz && <p className="mt-1 text-xs text-dust">{t.school(mine.schoolUz)}</p>}
          {classRank !== null && <p className="mt-1 text-xs font-semibold text-zar-bright">{t.place(classRank)}</p>}
        </div>
        <ButtonLink href="/sinfim" variant="steel" size="sm" className="shrink-0">
          {t.open}
        </ButtonLink>
      </Panel>
    </section>
  );
}
