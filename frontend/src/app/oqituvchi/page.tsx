"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AssignmentSummary, CurriculumRow, eraPlacement, FALLBACK_CURRICULUM, fetchOpenAssignments, filterErasByGrade, GRADES, isCurriculum, KitHeroHit, teacherApi, TeacherClass, TeacherOverview } from "@/lib/teacher";
import { useEras } from "@/lib/catalog";
import { eraName } from "@/lib/content.ru";
import { eraEmoji, formatRange } from "@/lib/eras";
import { readVisit, SinceVisit, sinceLastVisit, visitMarkFor, writeVisit } from "@/lib/insights";
import { useLang, useT } from "@/lib/lang";
import { AdminButton, AdminCard, Empty, Notice, Pill, Spinner, StatTile } from "@/components/admin/ui";
import FirstLessonChecklist from "@/components/teacher/FirstLessonChecklist";
import ClassInvite from "@/components/teacher/ClassInvite";
import Insights from "@/components/teacher/Insights";
import { byLang } from "@/lib/pickText";

/** Proyektorda ochiq turgan sahifa shu oraliqda o'zini yangilaydi (B55). */
/** Avto-yangilash oralig'i: ogir so'rovlar (umumiy ko'rsatkich, topshiriqlar) tez-tez ketmasin. */
const REFRESH_MS = 300_000;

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
    codeHint: "Bola saytda «Mening sinfim» (/sinfim) sahifasida kiritadi. Nusxalash va QR — sinf sahifasida",
    newClass: "Yangi sinf",
    newClassHint: "Nomini yozing — kod avtomatik beriladi",
    create: "Sinf yaratish",
    loading: "Yuklanmoqda…",
    empty: "Hali sinf yo'q — birinchi darsga 1 daqiqa qoldi",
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
    codeHint: "Ребёнок вводит его на сайте на странице «Мой класс» (/sinfim). Копирование и QR — на странице класса",
    newClass: "Новый класс",
    newClassHint: "Введите название — код выдаётся автоматически",
    create: "Создать класс",
    loading: "Загрузка…",
    empty: "Классов пока нет — до первого урока одна минута",
    pupilsCount: (n: number) => `${n} уч.`,
    activePill: (a: number, n: number) => `${a} / ${n} активны на этой неделе`,
    report: "Отчёт →",
  },
  en: {
    platform: "Teacher platform",
    title: "My classes",
    classes: "Classes",
    pupils: "Pupils",
    activeWeek: "Active this week",
    activeHint: "Children who visited the site in the last 7 days",
    classCode: "Class code",
    codeValue: "6 characters",
    codeHint: "The child enters it on the \"My class\" page (/sinfim). Copying and QR are on the class page",
    newClass: "New class",
    newClassHint: "Enter a name — the code is generated automatically",
    create: "Create class",
    loading: "Loading…",
    empty: "No classes yet — one minute until your first lesson",
    pupilsCount: (n: number) => `${n} pupils`,
    activePill: (a: number, n: number) => `${a} / ${n} active this week`,
    report: "Report →",
  },
};

const GRADE_KEY = "tirik-oqituvchi-sinf";
const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_MIN = 2;

const TODAY_TXT = {
  uz: {
    title: "Bugungi dars",
    hint: "Davrni tanlang — dars to'plami bir tugmada tayyor",
    all: "Hammasi",
    grade: (g: number) => `${g}-sinf`,
    gradeLabel: "Sinf bo'yicha",
    search: "Ajdod nomi…",
    searchLabel: "Ajdod nomi bo'yicha qidirish",
    noHits: "Hech narsa topilmadi",
    start: "Darsni boshlash →",
    startLabel: (n: string) => `Darsni boshlash: ${n}`,
    placement: (g: number, q: number) => `${g}-sinf · ${q}-chorak`,
    noEras: "Bu sinf uchun davrlar topilmadi",
    loading: "Davrlar yuklanmoqda…",
  },
  ru: {
    title: "Сегодняшний урок",
    hint: "Выберите эпоху — набор к уроку готов одной кнопкой",
    all: "Все",
    grade: (g: number) => `${g} класс`,
    gradeLabel: "По классу",
    search: "Имя предка…",
    searchLabel: "Поиск по имени предка",
    noHits: "Ничего не найдено",
    start: "Начать урок →",
    startLabel: (n: string) => `Начать урок: ${n}`,
    placement: (g: number, q: number) => `${g} класс · ${q} четверть`,
    noEras: "Для этого класса эпохи не найдены",
    loading: "Загрузка эпох…",
  },
  en: {
    title: "Today's lesson",
    hint: "Pick an era — the lesson kit is ready with one button",
    all: "All",
    grade: (g: number) => `Grade ${g}`,
    gradeLabel: "By grade",
    search: "Ancestor's name…",
    searchLabel: "Search by ancestor's name",
    noHits: "Nothing found",
    start: "Start the lesson →",
    startLabel: (n: string) => `Start the lesson: ${n}`,
    placement: (g: number, q: number) => `Grade ${g} · term ${q}`,
    noEras: "No eras found for this grade",
    loading: "Loading eras…",
  },
};

/**
 * «Bugungi dars» bloki (B64): sinf chiplari, ajdod qidiruvi va davrlar to'ri.
 * Davr kartasi → /oqituvchi/dars/{kod}; qidiruv natijasi → shu sahifa ?hero=slug bilan.
 */
function TodayLesson() {
  const t = useT(TODAY_TXT);
  const { lang } = useLang();
  const { data: eras } = useEras("UZ");
  const [rows, setRows] = useState<CurriculumRow[]>(FALLBACK_CURRICULUM);
  const [grade, setGrade] = useState<number | null>(null);
  const [q, setQ] = useState("");
  /** Natijalar qaysi matn uchun kelgan — matn o'zgarsa eski natija ko'rsatilmaydi. */
  const [hits, setHits] = useState<{ text: string; list: KitHeroHit[] } | null>(null);
  /** Ro'yxat ochiqmi: Escape, tashqariga bosish yoki tanlashdan keyin yopiladi. */
  const [open, setOpen] = useState(false);
  const searchSeq = useRef(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(GRADE_KEY));
      if ((GRADES as readonly number[]).includes(saved)) queueMicrotask(() => setGrade(saved));
    } catch {
      /* xotira yopiq */
    }
    teacherApi<unknown>("/api/teacher/kit/curriculum")
      .then((r) => {
        if (isCurriculum(r)) setRows(r);
      })
      .catch(() => undefined);
  }, []);

  const pickGrade = (g: number | null) => {
    setGrade(g);
    try {
      if (g === null) window.localStorage.removeItem(GRADE_KEY);
      else window.localStorage.setItem(GRADE_KEY, String(g));
    } catch {
      /* xotira yopiq */
    }
  };

  // Qidiruv: 300 ms to'xtashdan keyin
  useEffect(() => {
    const text = q.trim();
    const my = ++searchSeq.current;
    if (text.length < SEARCH_MIN) return;
    const timer = window.setTimeout(() => {
      teacherApi<KitHeroHit[]>(`/api/teacher/kit/search?q=${encodeURIComponent(text)}`)
        .then((list) => {
          if (my === searchSeq.current) setHits({ text, list: Array.isArray(list) ? list : [] });
        })
        .catch(() => {
          if (my === searchSeq.current) setHits({ text, list: [] });
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [q]);

  const shownHits =
    open && q.trim().length >= SEARCH_MIN && hits && hits.text === q.trim() ? hits.list : null;
  const shown = eras ? filterErasByGrade(eras, rows, grade) : null;

  return (
    <section id="bugungi-dars" aria-label={t.title} className="scroll-mt-24">
      <AdminCard title={t.title} action={<span className="text-[11px] text-dust">{t.hint}</span>}>
        <div className="flex flex-wrap items-start gap-3">
          <div role="group" aria-label={t.gradeLabel} className="flex flex-wrap gap-2">
            {([null, ...GRADES] as (number | null)[]).map((g) => (
              <AdminButton
                key={g ?? "all"}
                size="sm"
                className="min-h-[44px]"
                variant={grade === g ? "zar" : undefined}
                aria-pressed={grade === g}
                onClick={() => pickGrade(g)}
              >
                {g === null ? t.all : t.grade(g)}
              </AdminButton>
            ))}
          </div>
          <div
            className="relative min-w-0 flex-1 basis-56"
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setOpen(false);
            }}
          >
            <input
              type="search"
              aria-label={t.searchLabel}
              aria-controls="bugungi-dars-natijalar"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setOpen(true);
              }}
              onFocus={() => setOpen(true)}
              placeholder={t.search}
              maxLength={60}
              className="min-h-[44px] w-full rounded-sm border border-zar/25 bg-steel/70 px-3 text-sm text-parchment outline-none focus:border-zar/70"
            />
            {shownHits !== null && (
              <ul
                id="bugungi-dars-natijalar"
                aria-label={t.searchLabel}
                className="absolute left-0 right-0 top-full z-20 mt-1 max-h-72 overflow-auto rounded-sm border border-zar/30 bg-basalt shadow-lg"
              >
                {shownHits.length === 0 ? (
                  <li className="px-3 py-3 text-sm text-dust">{t.noHits}</li>
                ) : (
                  shownHits.map((h) => (
                    <li key={h.slug}>
                      <Link
                        onClick={() => setOpen(false)}
                        href={`/oqituvchi/dars/${h.eraCode}?hero=${encodeURIComponent(h.slug)}`}
                        className="flex min-h-[44px] flex-col justify-center px-3 py-1 text-sm text-parchment hover:bg-steel/60"
                      >
                        <span className="font-semibold">{byLang(lang, h.nameUz, h.nameRu)}</span>
                        <span className="text-[11px] text-dust">{byLang(lang, h.titleUz ?? "", h.titleRu)}</span>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        </div>

        {shown === null && <p className="mt-4 text-sm text-dust">{t.loading}</p>}
        {shown && shown.length === 0 && <p className="mt-4 text-sm text-dust">{t.noEras}</p>}
        {shown && shown.length > 0 && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((e) => {
              const place = eraPlacement(rows, e.code, grade);
              const name = eraName(e, lang);
              return (
                <AdminCard key={e.code}>
                  <div className="flex min-w-0 items-start gap-3">
                    <span aria-hidden className="text-2xl">{eraEmoji(e.code)}</span>
                    <div className="min-w-0">
                      <p className="break-words font-display text-sm font-semibold text-marble">{name}</p>
                      <p className="text-[11px] text-dust">
                        {e.yearFrom !== null ? formatRange(e.yearFrom, e.yearTo, lang) : ""}
                        {place ? ` · ${t.placement(place.grade, place.quarter)}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3">
                    <Link href={`/oqituvchi/dars/${e.code}`} aria-label={t.startLabel(name)}>
                      <AdminButton variant="zar" size="sm" className="min-h-[44px]" tabIndex={-1}>{t.start}</AdminButton>
                    </Link>
                  </div>
                </AdminCard>
              );
            })}
          </div>
        )}
      </AdminCard>
    </section>
  );
}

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
  const nameRef = useRef<HTMLInputElement>(null);
  const [overview, setOverview] = useState<TeacherOverview | null>(null);
  const [assignments, setAssignments] = useState<AssignmentSummary[]>([]);
  const [loadedAt, setLoadedAt] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [since, setSince] = useState<SinceVisit | null>(null);
  /** Oxirgi muvaffaqiyatli yuklangan umumiy raqamlar — sahifadan chiqqanda metkaga yoziladi. */
  const overviewRef = useRef<TeacherOverview | null>(null);
  const visitChecked = useRef(false);
  const lastLoadAt = useRef(0);
  /** So'rovlar tartibi: kechikib kelgan eski javob yangisini bosib ketmasin. */
  const loadSeq = useRef(0);

  /**
   * Sinflar, umumiy ko'rsatkichlar va topshiriqlar parallel yuklanadi. Umumiy
   * ko'rsatkichlar yoki topshiriqlar yiqilsa — sahifa baribir ishlaydi
   * (faqat «Diqqat talab» kartasi chiqmaydi yoki topshiriqsiz hisoblanadi).
   */
  const load = useCallback((): Promise<void> => {
    lastLoadAt.current = Date.now();
    const seq = ++loadSeq.current;
    const classesP = teacherApi<TeacherClass[]>("/api/teacher/classes");
    const overviewP = teacherApi<TeacherOverview>("/api/teacher/overview").catch(() => null);
    const assignmentsP = classesP.then(fetchOpenAssignments).catch((): AssignmentSummary[] => []);
    return Promise.all([classesP, overviewP, assignmentsP])
      .then(([list, ov, open]) => {
        if (seq !== loadSeq.current) return;
        setClasses(list);
        setError(null);
        setAssignments(open);
        if (ov) {
          setOverview(ov);
          overviewRef.current = ov;
          // Birinchi muvaffaqiyatli yuklanishda — o'tgan tashrif bilan solishtirish
          if (!visitChecked.current) {
            visitChecked.current = true;
            setSince(sinceLastVisit(readVisit(), ov, new Date()));
          }
        }
        setLoadedAt(new Date());
      })
      .catch((e: Error) => {
        if (seq === loadSeq.current) setError(e.message);
      });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /** «Yangilash» tugmasi. */
  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await load();
    } finally {
      setRefreshing(false);
    }
  }, [load]);

  // Avto-yangilash: faqat tab ko'rinib turganda; qaytganda — 5 daqiqadan oshgan bo'lsa darrov
  useEffect(() => {
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - lastLoadAt.current > REFRESH_MS) void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  // Tashrif metkasi sahifadan chiqqanda yoziladi (avto-yangilashda emas) —
  // aks holda «o'tgan tashrifdan» banneri o'zi o'chib ketardi
  useEffect(() => {
    const save = () => {
      if (overviewRef.current) writeVisit(visitMarkFor(overviewRef.current));
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") save();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      save();
    };
  }, []);

  const dismissSince = () => {
    if (overviewRef.current) writeVisit(visitMarkFor(overviewRef.current));
    setSince(null);
  };

  const create = async () => {
    if (!name.trim() || busy) return;
    setBusy(true);
    try {
      await teacherApi<TeacherClass>("/api/teacher/classes", { method: "POST", body: JSON.stringify({ nameUz: name.trim() }) });
      setName("");
      void load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  /** Cheklist va bo'sh holat tugmasi: nom maydoniga o'tib, fokus beradi. */
  const focusCreate = () => {
    const el = nameRef.current;
    if (!el) return;
    el.scrollIntoView?.({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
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

      {classes && classes.length > 0 && overview && loadedAt && (
        <Insights
          overview={overview}
          assignments={assignments}
          loadedAt={loadedAt}
          onRefresh={refresh}
          refreshing={refreshing}
          since={since}
          onDismissSince={dismissSince}
        />
      )}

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

      {classes && <FirstLessonChecklist classes={classes} onCreateClass={focusCreate} />}

      <AdminCard title={t.newClass} action={<span className="text-[11px] text-dust">{t.newClassHint}</span>}>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="yangi-sinf-nomi"
            ref={nameRef}
            aria-label={t.newClass}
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
      {classes && classes.length === 0 && (
        <Empty>{t.empty}</Empty>
      )}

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
              <ClassInvite compact code={c.code} nameUz={c.nameUz} schoolUz={c.schoolUz} />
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

      {/* Asosiy ish (sinflar, «Diqqat talab») tepada; dars tayyorlash — pastda, #bugungi-dars havolasi shu yerga olib keladi */}
      <TodayLesson />
    </div>
  );
}
