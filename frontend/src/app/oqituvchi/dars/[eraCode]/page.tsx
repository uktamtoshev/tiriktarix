"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import LessonKitCard from "@/components/teacher/LessonKitCard";
import { AdminButton, Empty, Notice, Spinner } from "@/components/admin/ui";
import { useLang, useT } from "@/lib/lang";
import {
  CurriculumRow,
  erasForGrade,
  errorText,
  FALLBACK_CURRICULUM,
  GRADES,
  inLang,
  isCurriculum,
  LessonKit,
  TeacherApiError,
  teacherApi,
  TeacherClass,
} from "@/lib/teacher";

const CLASS_KEY = "tirik-oqituvchi-dars-sinf";

const TXT = {
  uz: {
    platform: "O'qituvchi platformasi",
    title: "Bugungi dars",
    back: "← Barcha davrlar",
    grade: (g: number) => `${g}-sinf`,
    gradesLabel: "Sinf",
    loading: "Yuklanmoqda…",
    notFound: "Bunday davr topilmadi",
    failed: "To'plamni yuklab bo'lmadi",
    hero: "Tanlangan ajdod:",
  },
  ru: {
    platform: "Платформа учителя",
    title: "Сегодняшний урок",
    back: "← Все эпохи",
    grade: (g: number) => `${g} класс`,
    gradesLabel: "Класс",
    loading: "Загрузка…",
    notFound: "Такая эпоха не найдена",
    failed: "Не удалось загрузить набор",
    hero: "Выбранный предок:",
  },
  en: {
    platform: "Teacher platform",
    title: "Today's lesson",
    back: "← All eras",
    grade: (g: number) => `Grade ${g}`,
    gradesLabel: "Grade",
    loading: "Loading…",
    notFound: "No such era found",
    failed: "Could not load the kit",
    hero: "Chosen ancestor:",
  },
};

/** «Bugungi dars» sahifasi (B64): bir davr uchun dars to'plami. ?hero=slug — shu ajdod savollari birinchi. */
export default function DarsPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const params = useParams<{ eraCode: string }>();
  const eraCode = decodeURIComponent(String(params?.eraCode ?? ""));

  const [kit, setKit] = useState<LessonKit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [classes, setClasses] = useState<TeacherClass[]>([]);
  const [classId, setClassId] = useState<number | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumRow[]>(FALLBACK_CURRICULUM);
  /** Kech kelgan eski javob yangisini bosib ketmasin. */
  const seq = useRef(0);

  const load = useCallback(
    (shuffle: boolean) => {
      const my = ++seq.current;
      const hero = new URLSearchParams(window.location.search).get("hero");
      const q = new URLSearchParams();
      if (hero) q.set("hero", hero);
      if (shuffle) q.set("shuffle", "1");
      const qs = q.toString();
      setBusy(true);
      return teacherApi<LessonKit>(`/api/teacher/kit/${encodeURIComponent(eraCode)}${qs ? `?${qs}` : ""}`)
        .then((k) => {
          if (my !== seq.current) return;
          setKit(k);
          setError(null);
          setMissing(false);
        })
        .catch((e: unknown) => {
          if (my !== seq.current) return;
          if (e instanceof TeacherApiError && e.status === 404) setMissing(true);
          else setError(errorText(e, t.failed, lang));
        })
        .finally(() => {
          if (my === seq.current) setBusy(false);
        });
    },
    [eraCode, lang, t.failed],
  );

  useEffect(() => {
    queueMicrotask(() => void load(false));
  }, [load]);

  useEffect(() => {
    teacherApi<TeacherClass[]>("/api/teacher/classes")
      .then((list) => {
        if (!Array.isArray(list)) return;
        setClasses(list);
        let saved: number | null = null;
        try {
          saved = Number(window.localStorage.getItem(CLASS_KEY)) || null;
        } catch {
          /* xotira yopiq */
        }
        setClassId(list.find((c) => c.id === saved)?.id ?? list[0]?.id ?? null);
      })
      .catch(() => undefined);
    teacherApi<unknown>("/api/teacher/kit/curriculum")
      .then((rows) => {
        if (isCurriculum(rows)) setCurriculum(rows);
      })
      .catch(() => undefined);
  }, []);

  const changeClass = (id: number) => {
    setClassId(id);
    try {
      window.localStorage.setItem(CLASS_KEY, String(id));
    } catch {
      /* xotira yopiq */
    }
  };

  const picked = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("hero") : null;
  const pickedHero = picked && kit ? kit.heroes.find((h) => h.slug === picked) : null;

  return (
    <div className="space-y-6">
      <header>
        <Link href="/oqituvchi#bugungi-dars" className="inline-flex min-h-[44px] items-center text-xs font-semibold text-zar-bright underline-offset-4 hover:underline">
          {t.back}
        </Link>
        <p className="font-display text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">{t.platform}</p>
        <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">
          {t.title}{kit ? ` · ${inLang(kit.eraNameRu, kit.eraNameUz, lang)}` : ""}
        </h1>
        <div role="group" aria-label={t.gradesLabel} className="mt-3 flex flex-wrap gap-2">
          {GRADES.map((g) => {
            const first = erasForGrade(curriculum, g)[0];
            const active = !!kit && kit.grades.includes(g);
            return first ? (
              <Link
                key={g}
                href={`/oqituvchi/dars/${first}`}
                aria-current={active ? "true" : undefined}
                className={`inline-flex min-h-[44px] items-center rounded-sm border px-3 text-xs font-semibold ${active ? "border-zar-bright/60 bg-zar/20 text-zar-bright" : "border-zar/25 text-dust hover:text-marble"}`}
              >
                {t.grade(g)}
              </Link>
            ) : null;
          })}
        </div>
        {pickedHero && (
          <p className="mt-2 text-xs text-dust">
            {t.hero} <span className="font-semibold text-parchment">{inLang(pickedHero.nameRu, pickedHero.nameUz, lang)}</span>
          </p>
        )}
      </header>

      {error && (
        <Notice>
          {error}{" "}
          <AdminButton size="sm" onClick={() => void load(false)}>↻</AdminButton>
        </Notice>
      )}
      {missing && <Empty>{t.notFound}</Empty>}
      {!kit && !error && !missing && <Spinner label={t.loading} />}
      {kit && (
        <LessonKitCard
          kit={kit}
          classes={classes}
          classId={classId}
          onClassChange={changeClass}
          onShuffle={() => void load(true)}
          shuffling={busy}
        />
      )}
    </div>
  );
}
