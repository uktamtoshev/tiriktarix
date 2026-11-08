"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, Era, Film, Hero } from "@/lib/api";
import {
  ASSIGNMENT_KIND_LABEL, assignmentCsv, AssignmentGrid, assignmentTitle, AssignmentKind, AssignmentView, ClassPupil,
  closeAssignment, createAssignment, daysLeft, dateInputValue, ddmmyyyy, endOfDayIso, extendAssignment, extendedDue,
  fetchAssignmentGrid, fetchAssignments, fetchQuestionGrid, GridRow, gridName, inLang, notDoneRows, pupilName,
  QuestionGrid, reminderText, ruPlural, TeacherApiError,
} from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";
import { buildRows, DEFAULT_THRESHOLDS, PupilScore } from "@/lib/grades";
import { AdminButton, AdminCard, Cell, Empty, Notice, Pill, Row, Spinner, Table } from "@/components/admin/ui";
import GradeTable from "@/components/teacher/GradeTable";
import AnswerGrid from "@/components/teacher/AnswerGrid";
import GuestResults from "@/components/teacher/GuestResults";

const KINDS: AssignmentKind[] = ["QUIZ_ERA", "QUIZ_HERO", "FILM", "HERO_TALK", "CARDS"];
const DEFAULT_DAYS = 7;
const DEFAULT_MIN_SCORE = 80;
const FIELD =
  "min-h-[44px] w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 text-sm text-parchment outline-none focus:border-zar/70";
const TOUCH = "min-h-[44px]";

const TXT = {
  uz: {
    title: "Topshiriqlar",
    newOne: "Yangi topshiriq",
    loading: "Yuklanmoqda…",
    empty: "Hali topshiriq yo'q. «Yangi topshiriq» tugmasi bilan sinfga muddatli topshiriq bering — bajarilganini sayt o'zi hisoblaydi.",
    created: "Topshiriq berildi",
    due: (date: string) => `Muddat: ${date}`,
    daysLeft: (n: number) => (n > 0 ? `${n} kun qoldi` : n === 0 ? "Bugun oxirgi kun" : `Muddat o'tdi (${-n} kun)`),
    progress: (done: number, total: number) => `${done}/${total} bajardi`,
    partial: (n: number) => `yana ${n} ta bola chegaradan past natija oldi`,
    closedPill: "Yopilgan",
    toClass: "Butun sinf",
    toSome: (n: number) => `${n} ta o'quvchi`,
    open: "Ochish",
    // mastyor
    steps: ["Nima?", "Kimga?", "Muddat"],
    stepOf: (n: number) => `${n}-qadam / 3`,
    back: "Orqaga",
    next: "Keyingi",
    give: "Berish",
    cancel: "Bekor qilish",
    kindHint: "Topshiriq turi",
    topic: "Mavzu",
    topicPlaceholder: "Mavzuni tanlang…",
    topicLoading: "Mavzular yuklanmoqda…",
    topicFailed: "Mavzularni yuklab bo'lmadi. Internetni tekshirib, sahifani yangilang.",
    groupEras: "Davrlar",
    groupHeroes: "Ajdodlar",
    whoHint: "Kim bajaradi?",
    whole: "Butun sinf",
    chosen: "Tanlab",
    pickPupils: "O'quvchilarni belgilang",
    noPupils: "Sinfda hali o'quvchi yo'q.",
    selectedN: (n: number) => `Tanlandi: ${n}`,
    dueDate: "Muddat (shu kunning oxirigacha)",
    minScore: "Eng kam natija, %",
    minScoreHint: "Bo'sh qoldirsangiz — bajarilgani yetarli",
    attempts: "Urinishlar soni (ixtiyoriy)",
    titleLabel: "Sarlavha",
    bonusNote: "Muddatida bajargan bola bonus XP oladi, kechikkani — yarmini.",
    pastDate: "Muddat bugundan oldin bo'lmasin.",
    saveFailed: "Topshiriqni berib bo'lmadi: ",
    rejected:
      "Topshiriq qabul qilinmadi: bu mavzu bo'yicha ochiq topshiriq allaqachon bor (uni uzaytiring yoki yoping), ochiq topshiriqlar juda ko'p yoki ma'lumotlar noto'g'ri.",
    badScore: "Eng kam natija 1 dan 100 gacha bo'lsin.",
    badTries: "Urinishlar soni 1 dan 20 gacha bo'lsin.",
    // tafsilot
    backToList: "← Topshiriqlar",
    gridHead: ["O'quvchi", "Holat", "Urinishlar", "Sana"],
    questionsGrid: "Savollar bo'yicha",
    doneOk: (pct: number | null) => (pct === null ? "Bajardi ✓" : `Bajardi ✓ ${pct}%`),
    doneLow: (pct: number | null) => (pct === null ? "Bajardi" : `Bajardi ${pct}%`),
    notStarted: "Boshlamadi",
    late: "Kech",
    notDoneTitle: "Bajarmaganlar",
    notDoneHint: "Telegram guruhiga tayyor matn:",
    everyoneDone: "Hamma bajardi. Eslatish shart emas.",
    copy: "Nusxalash",
    copied: "Matn nusxalandi",
    copySelect: "Matn tanlandi — Ctrl+C (telefonda: «Nusxalash») bosing",
    extendTitle: "Muddatni uzaytirish",
    plus3: "+3 kun",
    plus7: "+7 kun",
    saveDate: "Saqlash",
    extended: "Muddat uzaytirildi",
    csv: "CSV yuklab olish",
    closeIt: "Topshiriqni yopish",
    confirmClose: "Topshiriq yopilsinmi? O'quvchilar uni endi ko'rmaydi.",
    closedDone: "Topshiriq yopildi",
    actionFailed: "Bajarib bo'lmadi: ",
    attemptsN: (n: number) => `${n} urinish`,
  },
  ru: {
    title: "Задания",
    newOne: "Новое задание",
    loading: "Загрузка…",
    empty: "Заданий пока нет. Кнопкой «Новое задание» дайте классу задание со сроком — выполнение сайт посчитает сам.",
    created: "Задание выдано",
    due: (date: string) => `Срок: ${date}`,
    daysLeft: (n: number) =>
      n > 0
        ? `${n} ${ruPlural(n, "день", "дня", "дней")} осталось`
        : n === 0 ? "Сегодня последний день" : `Срок вышел (${-n} ${ruPlural(-n, "день", "дня", "дней")})`,
    progress: (done: number, total: number) => `${done}/${total} выполнили`,
    partial: (n: number) => `ещё ${n} ${ruPlural(n, "ученик получил", "ученика получили", "учеников получили")} результат ниже порога`,
    closedPill: "Закрыто",
    toClass: "Весь класс",
    toSome: (n: number) => `${n} ${ruPlural(n, "ученик", "ученика", "учеников")}`,
    open: "Открыть",
    steps: ["Что?", "Кому?", "Срок"],
    stepOf: (n: number) => `Шаг ${n} из 3`,
    back: "Назад",
    next: "Дальше",
    give: "Выдать",
    cancel: "Отмена",
    kindHint: "Вид задания",
    topic: "Тема",
    topicPlaceholder: "Выберите тему…",
    topicLoading: "Темы загружаются…",
    topicFailed: "Не удалось загрузить темы. Проверьте интернет и обновите страницу.",
    groupEras: "Эпохи",
    groupHeroes: "Предки",
    whoHint: "Кто выполняет?",
    whole: "Весь класс",
    chosen: "Выбрать",
    pickPupils: "Отметьте учеников",
    noPupils: "В классе пока нет учеников.",
    selectedN: (n: number) => `Выбрано: ${n}`,
    dueDate: "Срок (до конца этого дня)",
    minScore: "Минимальный результат, %",
    minScoreHint: "Если оставить пустым — достаточно выполнить",
    attempts: "Число попыток (необязательно)",
    titleLabel: "Название",
    bonusNote: "Кто выполнит в срок — получит бонус XP, кто опоздает — половину.",
    pastDate: "Срок не может быть раньше сегодняшнего дня.",
    saveFailed: "Не удалось выдать задание: ",
    rejected:
      "Задание не принято: по этой теме уже есть открытое задание (продлите или закройте его), открытых заданий слишком много или данные неверны.",
    badScore: "Минимальный результат — от 1 до 100.",
    badTries: "Число попыток — от 1 до 20.",
    backToList: "← Задания",
    gridHead: ["Ученик", "Статус", "Попытки", "Дата"],
    questionsGrid: "По вопросам",
    doneOk: (pct: number | null) => (pct === null ? "Выполнил ✓" : `Выполнил ✓ ${pct}%`),
    doneLow: (pct: number | null) => (pct === null ? "Выполнил" : `Выполнил ${pct}%`),
    notStarted: "Не начал",
    late: "С опозданием",
    notDoneTitle: "Не выполнили",
    notDoneHint: "Готовый текст для группы в Telegram:",
    everyoneDone: "Выполнили все. Напоминать не нужно.",
    copy: "Копировать",
    copied: "Текст скопирован",
    copySelect: "Текст выделен — нажмите Ctrl+C (на телефоне: «Копировать»)",
    extendTitle: "Продлить срок",
    plus3: "+3 дня",
    plus7: "+7 дней",
    saveDate: "Сохранить",
    extended: "Срок продлён",
    csv: "Скачать CSV",
    closeIt: "Закрыть задание",
    confirmClose: "Закрыть задание? Ученики его больше не увидят.",
    closedDone: "Задание закрыто",
    actionFailed: "Не удалось выполнить: ",
    attemptsN: (n: number) => `${n} ${ruPlural(n, "попытка", "попытки", "попыток")}`,
  },
};

/** Mavzular katalogi — jadval ochilganda bir marta yuklanadi. */
type Catalog = { eras: Era[]; heroes: Hero[]; films: Film[] };

/** Mavzu ro'yxati elementi: scope va ko'rsatiladigan nom. */
type TopicOption = { scope: string; label: string };

/** Tanlangan tur uchun mavzular: davr, ajdod, film (faqat ko'rish mumkinlari) yoki davr+ajdod. */
function topicGroups(kind: AssignmentKind, cat: Catalog, lang: "uz" | "ru", t: { groupEras: string; groupHeroes: string }) {
  const eras: TopicOption[] = cat.eras.map((e) => ({ scope: `era:${e.code}`, label: inLang(e.nameRu, e.nameUz, lang) }));
  const heroes: TopicOption[] = cat.heroes.map((h) => ({ scope: `hero:${h.slug}`, label: inLang(h.nameRu ?? null, h.nameUz, lang) }));
  const films: TopicOption[] = cat.films
    .filter((f) => f.status === "PUBLISHED")
    .map((f) => ({ scope: `film:${f.id}`, label: inLang(f.titleRu, f.titleUz, lang) }));
  switch (kind) {
    case "QUIZ_ERA":
      return [{ label: null as string | null, options: eras }];
    case "QUIZ_HERO":
    case "HERO_TALK":
      return [{ label: null, options: heroes }];
    case "FILM":
      return [{ label: null, options: films }];
    case "CARDS":
      return [{ label: t.groupEras, options: eras }, { label: t.groupHeroes, options: heroes }];
    case "QUESTIONS":
      // Savollar ro'yxati mavzu tanlanmaydi: u «Eng qiyin savollar» kartasidan yaratiladi (B57)
      return [{ label: null, options: [] as TopicOption[] }];
  }
}

/** Natija chegarasi bor turlar: sinovlar va film (film testi). */
const hasScore = (k: AssignmentKind) => k === "QUIZ_ERA" || k === "QUIZ_HERO" || k === "FILM";

/**
 * Sinf sahifasidagi «Topshiriqlar» yorlig'i (B27): ro'yxat, 3 qadamli
 * mastyor, ustun × o'quvchi jadvali, eslatma matni, muddatni uzaytirish, CSV.
 * Bajarilgani saytdagi natijalardan o'zi hisoblanadi — o'qituvchi "tekshirmaydi".
 */
export default function Assignments({
  classroomId, pupils, initialOpenId = null, prefill = null,
}: {
  classroomId: number | string;
  pupils: ClassPupil[];
  /** B64: «Topshiriq qilib bering» — mastyor shu mavzu va muddat bilan (kun) ochiladi. */
  prefill?: { scope: string; days: number } | null;
  /** B57: sahifa ochilishi bilan shu topshiriq tafsiloti ko'rsatiladi (savollardan yaratilgandan keyin). */
  initialOpenId?: number | null;
}) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const { lang } = useLang();

  const [list, setList] = useState<AssignmentView[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [wizard, setWizard] = useState(prefill !== null);
  const [openId, setOpenId] = useState<number | null>(initialOpenId);

  const load = useCallback(() => {
    fetchAssignments(classroomId)
      .then((r) => {
        setList(r);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [classroomId]);

  useEffect(() => {
    load();
  }, [load]);

  const afterCreate = () => {
    setWizard(false);
    setNotice(t.created);
    load();
  };

  if (openId !== null) {
    return (
      <Detail
        id={openId}
        pupils={pupils}
        onBack={() => {
          setOpenId(null);
          load();
        }}
        onNotice={(m) => {
          setNotice(m);
          setOpenId(null);
          load();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {notice && <Notice tone="ok">{notice}</Notice>}
      {error && <Notice>{error}</Notice>}

      {wizard ? (
        <Wizard classroomId={classroomId} pupils={pupils} prefill={prefill} onCancel={() => setWizard(false)} onCreated={afterCreate} />
      ) : (
        <AdminCard
          title={t.title}
          action={<AdminButton variant="zar" className={TOUCH} onClick={() => { setNotice(null); setWizard(true); }}>{t.newOne}</AdminButton>}
        >
          {list === null && !error ? (
            <Spinner label={t.loading} />
          ) : list && list.length === 0 ? (
            <Empty>{t.empty}</Empty>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2">
              {(list ?? []).map((a) => {
                const left = daysLeft(a.dueAt);
                const pct = a.total > 0 ? Math.round((a.doneWithThreshold / a.total) * 100) : 0;
                const low = a.done - a.doneWithThreshold;
                return (
                  <li key={a.id} className="rounded-sm border border-steel-2/70 bg-steel/30 p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone="info">{kindLabel[a.kind] ?? a.kind}</Pill>
                      {a.closedAt && <Pill>{t.closedPill}</Pill>}
                      <Pill>{a.targets === null ? t.toClass : t.toSome(a.targets)}</Pill>
                    </div>
                    <p className="mt-2 font-semibold text-marble">{assignmentTitle(a, lang)}</p>
                    <p className="mt-0.5 text-[11px] text-dust">
                      {t.due(ddmmyyyy(a.dueAt))} · <span className={left < 0 && !a.closedAt ? "text-[#e8a99f]" : ""}>{t.daysLeft(left)}</span>
                      {a.minScore !== null && ` · ≥ ${a.minScore}%`}
                      {a.attempts !== null && ` · ${t.attemptsN(a.attempts)}`}
                    </p>
                    <div className="mt-3">
                      <div
                        role="progressbar"
                        aria-label={t.progress(a.doneWithThreshold, a.total)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                        className="h-2 w-full rounded-sm bg-steel/70"
                      >
                        <div className="h-2 rounded-sm bg-feruza/70" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="mt-1 text-xs text-parchment">{t.progress(a.doneWithThreshold, a.total)}</p>
                      {low > 0 && <p className="text-[11px] text-dust">{t.partial(low)}</p>}
                    </div>
                    <div className="mt-3">
                      <AdminButton size="sm" className={TOUCH} onClick={() => { setNotice(null); setOpenId(a.id); }}>{t.open}</AdminButton>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCard>
      )}
    </div>
  );
}

// ============================ Mastyor ============================

function Wizard({
  classroomId, pupils, prefill = null, onCancel, onCreated,
}: {
  classroomId: number | string;
  pupils: ClassPupil[];
  prefill?: { scope: string; days: number } | null;
  onCancel: () => void;
  onCreated: () => void;
}) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const { lang } = useLang();

  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<AssignmentKind>(() =>
    prefill?.scope.startsWith("hero:") ? "QUIZ_HERO" : prefill?.scope.startsWith("film:") ? "FILM" : "QUIZ_ERA",
  );
  const [scope, setScope] = useState(prefill?.scope ?? "");
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [catalogError, setCatalogError] = useState(false);
  const [whole, setWhole] = useState(true);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [day, setDay] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + (prefill?.days ?? DEFAULT_DAYS));
    return dateInputValue(d);
  });
  const [minScore, setMinScore] = useState<string>(prefill?.scope.startsWith("film:") ? "" : String(DEFAULT_MIN_SCORE));
  const [attempts, setAttempts] = useState("");
  /** null — o'qituvchi sarlavhaga tegmagan: mavzu nomi ko'rinadi va serverga yuborilmaydi (ruscha ham avtomatik). */
  const [titleEdited, setTitleEdited] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    Promise.all([api<Era[]>("/api/eras"), api<Hero[]>("/api/heroes"), api<Film[]>("/api/films")])
      .then(([eras, heroes, films]) => {
        if (live) setCatalog({ eras, heroes, films });
      })
      .catch(() => {
        if (live) setCatalogError(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const groups = useMemo(
    () => (catalog ? topicGroups(kind, catalog, lang, t) : []),
    [catalog, kind, lang, t],
  );
  const topicLabel = useMemo(
    () => groups.flatMap((g) => g.options).find((o) => o.scope === scope)?.label ?? "",
    [groups, scope],
  );
  const title = titleEdited ?? topicLabel;
  const today = dateInputValue(new Date());
  const dayOk = day >= today && endOfDayIso(day) !== null;

  const chooseKind = (k: AssignmentKind) => {
    setKind(k);
    setScope("");
    setMinScore(k === "QUIZ_ERA" || k === "QUIZ_HERO" ? String(DEFAULT_MIN_SCORE) : "");
    setTitleEdited(null);
  };

  const togglePupil = (id: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const canNext = step === 0 ? scope !== "" : step === 1 ? whole || picked.size > 0 : dayOk;

  const submit = async () => {
    const dueAt = endOfDayIso(day);
    if (!dueAt || !dayOk) {
      setProblem(t.pastDate);
      return;
    }
    const min = hasScore(kind) && minScore.trim() !== "" ? Number(minScore) : null;
    const tries = hasScore(kind) && attempts.trim() !== "" ? Number(attempts) : null;
    // Server xabarlari o'zbekcha — chegaralarni mijozda ikki tilda tekshiramiz
    if (min !== null && (!Number.isInteger(min) || min < 1 || min > 100)) {
      setProblem(t.badScore);
      return;
    }
    if (tries !== null && (!Number.isInteger(tries) || tries < 1 || tries > 20)) {
      setProblem(t.badTries);
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      await createAssignment(classroomId, {
        kind,
        scope,
        titleUz: titleEdited !== null && titleEdited.trim() !== "" ? titleEdited.trim() : undefined,
        dueAt,
        minScore: min,
        attempts: tries,
        profileIds: whole ? undefined : [...picked],
      });
      onCreated();
    } catch (e) {
      // 400 — serverning o'zbekcha matni o'rniga tilga mos umumiy xabar
      setProblem(
        e instanceof TeacherApiError && e.status === 400
          ? t.rejected
          : t.saveFailed + (e instanceof Error ? e.message : ""),
      );
      setBusy(false);
    }
  };

  return (
    <AdminCard
      title={`${t.newOne} · ${t.stepOf(step + 1)}`}
      action={<AdminButton variant="ghost" className={TOUCH} onClick={onCancel}>{t.cancel}</AdminButton>}
    >
      <ol className="mb-5 flex flex-wrap gap-2" aria-label={t.stepOf(step + 1)}>
        {t.steps.map((label, i) => (
          <li key={label} aria-current={i === step ? "step" : undefined}>
            <Pill tone={i === step ? "ok" : "dust"}>{i + 1}. {label}</Pill>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className="space-y-5">
          <fieldset>
            <legend className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.kindHint}</legend>
            <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={kind === k}
                  onClick={() => chooseKind(k)}
                  className={`${TOUCH} rounded-sm border px-3 py-2 text-left text-sm font-semibold transition ${
                    kind === k ? "border-zar-bright/70 bg-zar/20 text-zar-bright" : "border-steel-2 bg-steel/40 text-parchment hover:border-zar/50"
                  }`}
                >
                  {kindLabel[k]}
                </button>
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="asg-topic" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.topic}</label>
            {catalogError ? (
              <Notice>{t.topicFailed}</Notice>
            ) : !catalog ? (
              <Spinner label={t.topicLoading} />
            ) : (
              <select id="asg-topic" value={scope} onChange={(e) => { setScope(e.target.value); setTitleEdited(null); }} className={FIELD}>
                <option value="">{t.topicPlaceholder}</option>
                {groups.map((g, gi) =>
                  g.label ? (
                    <optgroup key={gi} label={g.label}>
                      {g.options.map((o) => <option key={o.scope} value={o.scope}>{o.label}</option>)}
                    </optgroup>
                  ) : (
                    g.options.map((o) => <option key={o.scope} value={o.scope}>{o.label}</option>)
                  ),
                )}
              </select>
            )}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div role="group" aria-label={t.whoHint} className="inline-flex overflow-hidden rounded-sm border border-zar/30">
            {([[true, t.whole], [false, t.chosen]] as [boolean, string][]).map(([v, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={whole === v}
                onClick={() => setWhole(v)}
                className={`${TOUCH} px-4 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                  whole === v ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {!whole && (
            pupils.length === 0 ? (
              <Empty>{t.noPupils}</Empty>
            ) : (
              <fieldset>
                <legend className="mb-2 text-xs text-dust">{t.pickPupils} · {t.selectedN(picked.size)}</legend>
                <ul className="grid gap-1 sm:grid-cols-2">
                  {pupils.map((p) => (
                    <li key={p.profileId}>
                      <label className={`${TOUCH} flex cursor-pointer items-center gap-3 rounded-sm border border-steel-2/70 bg-steel/30 px-3 text-sm text-parchment hover:border-zar/40`}>
                        <input
                          type="checkbox"
                          checked={picked.has(p.profileId)}
                          onChange={() => togglePupil(p.profileId)}
                          className="h-5 w-5 accent-[#c8a247]"
                        />
                        <span className="min-w-0 truncate">{pupilName(p)}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            )
          )}
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="asg-day" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.dueDate}</label>
            <input id="asg-day" type="date" value={day} min={today} onChange={(e) => setDay(e.target.value)} className={FIELD} />
            {!dayOk && <p role="alert" className="mt-1 text-[11px] text-[#e8a99f]">{t.pastDate}</p>}
          </div>
          {hasScore(kind) && (
            <div>
              <label htmlFor="asg-min" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.minScore}</label>
              <input
                id="asg-min"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                value={minScore}
                onChange={(e) => setMinScore(e.target.value)}
                className={FIELD}
              />
              <p className="mt-1 text-[11px] text-dust">{t.minScoreHint}</p>
            </div>
          )}
          {hasScore(kind) && (
            <div>
              <label htmlFor="asg-tries" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.attempts}</label>
              <input
                id="asg-tries"
                type="number"
                inputMode="numeric"
                min={1}
                max={20}
                value={attempts}
                onChange={(e) => setAttempts(e.target.value)}
                className={FIELD}
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <label htmlFor="asg-title" className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.titleLabel}</label>
            <input
              id="asg-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitleEdited(e.target.value)}
              className={FIELD}
            />
            <p className="mt-1 text-[11px] text-dust">{t.bonusNote}</p>
          </div>
        </div>
      )}

      {problem && <div className="mt-4"><Notice>{problem}</Notice></div>}

      <div className="mt-6 flex flex-wrap gap-2">
        {step > 0 && <AdminButton className={TOUCH} onClick={() => setStep(step - 1)} disabled={busy}>{t.back}</AdminButton>}
        {step < 2 ? (
          <AdminButton variant="zar" className={TOUCH} onClick={() => setStep(step + 1)} disabled={!canNext}>{t.next}</AdminButton>
        ) : (
          <AdminButton variant="zar" className={TOUCH} onClick={submit} disabled={!canNext || busy}>{t.give}</AdminButton>
        )}
      </div>
    </AdminCard>
  );
}

// ============================ Tafsilot: jadval ============================

/** Jadval tartibi: avval bajarmaganlar, so'ng past natija, so'ng bajarganlar; ichida ism bo'yicha. */
const ORDER: Record<GridRow["status"], number> = { NOT_STARTED: 0, DONE: 1, DONE_THRESHOLD: 2 };

function Detail({
  id, pupils, onBack, onNotice,
}: {
  id: number;
  /** Sinf ro'yxati — mehmon natijasini bolaga bog'lash uchun (B77). */
  pupils: ClassPupil[];
  onBack: () => void;
  onNotice: (message: string) => void;
}) {
  const t = useT(TXT);
  const kindLabel = useT(ASSIGNMENT_KIND_LABEL);
  const { lang } = useLang();
  const [grid, setGrid] = useState<AssignmentGrid | null>(null);
  /** Ustun × o'quvchi × savol jadvali (B57); eski serverda yoki javob bo'lmasa — null va karta chizilmaydi. */
  const [qGrid, setQGrid] = useState<QuestionGrid | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [newDay, setNewDay] = useState("");
  const [busy, setBusy] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const load = useCallback(() => {
    fetchAssignmentGrid(id)
      .then((g) => {
        setGrid(g);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
    fetchQuestionGrid(id)
      .then(setQGrid)
      .catch(() => setQGrid(null));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(
    () => [...(grid?.rows ?? [])].sort((a, b) => ORDER[a.status] - ORDER[b.status] || gridName(a).localeCompare(gridName(b))),
    [grid],
  );
  const text = grid ? reminderText(grid, lang) : "";
  // Jurnal jadvali (B79): eng yaxshi foiz bo'yicha; boshlamagan — bahosiz. Bahoni GradeTable o'zi hisoblaydi
  const journalRows = useMemo(() => {
    const rs = grid?.rows ?? [];
    const scores = new Map<number, PupilScore>(rs.map((r) => [r.profileId, r.bestScorePct === null ? null : { pct: r.bestScorePct }]));
    return buildRows(rs, scores, DEFAULT_THRESHOLDS);
  }, [grid]);

  const run = async (action: () => Promise<unknown>, done: string, leave = false) => {
    setBusy(true);
    setInfo(null);
    try {
      await action();
      if (leave) {
        onNotice(done);
        return;
      }
      setInfo(done);
      load();
    } catch (e) {
      setError(t.actionFailed + (e instanceof Error ? e.message : ""));
    } finally {
      setBusy(false);
    }
  };

  const extendBy = (days: number) => grid && run(() => extendAssignment(id, extendedDue(grid.assignment.dueAt, days)), t.extended);

  const extendTo = () => {
    const iso = endOfDayIso(newDay);
    if (iso) run(() => extendAssignment(id, iso), t.extended);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setInfo(t.copied);
    } catch {
      // Clipboard API yo'q (http, eski brauzer) — matnni tanlab beramiz, o'zi nusxalaydi
      textRef.current?.focus();
      textRef.current?.select();
      setInfo(t.copySelect);
    }
  };

  const exportCsv = () => {
    if (!grid) return;
    const blob = new Blob([assignmentCsv(grid, lang)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `topshiriq-${id}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const closeIt = () => {
    if (!window.confirm(t.confirmClose)) return;
    run(() => closeAssignment(id), t.closedDone, true);
  };

  const a = grid?.assignment;
  const today = dateInputValue(new Date());

  return (
    <div className="space-y-6">
      <AdminButton variant="ghost" className={TOUCH} onClick={onBack}>{t.backToList}</AdminButton>
      {error && <Notice>{error}</Notice>}
      {info && <Notice tone="ok">{info}</Notice>}
      {!grid && !error && <Spinner label={t.loading} />}

      {grid && a && (
        <>
          <AdminCard
            title={assignmentTitle(a, lang)}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone="info">{kindLabel[a.kind] ?? a.kind}</Pill>
                {a.closedAt && <Pill>{t.closedPill}</Pill>}
                <span className="text-[11px] text-dust">
                  {t.due(ddmmyyyy(a.dueAt))} · {t.daysLeft(daysLeft(a.dueAt))}
                </span>
              </div>
            }
          >
            <p className="mb-3 text-xs text-parchment">{t.progress(a.doneWithThreshold, a.total)}</p>
            {rows.length === 0 ? (
              <Empty>{t.noPupils}</Empty>
            ) : (
              <Table head={t.gridHead}>
                {rows.map((r) => (
                  <Row key={r.profileId}>
                    <Cell className="font-semibold text-marble">{gridName(r)}</Cell>
                    <Cell>
                      {r.status === "DONE_THRESHOLD" ? (
                        <Pill tone="ok">{t.doneOk(r.bestScorePct)}</Pill>
                      ) : r.status === "DONE" ? (
                        <Pill>{t.doneLow(r.bestScorePct)}</Pill>
                      ) : (
                        <Pill tone="warn">{t.notStarted}</Pill>
                      )}
                      {r.late && <span className="ml-2"><Pill tone="warn">{t.late}</Pill></span>}
                    </Cell>
                    <Cell className="text-dust">{r.attempts > 0 ? t.attemptsN(r.attempts) : "—"}</Cell>
                    <Cell className="text-[11px] text-dust">{ddmmyyyy(r.completedAt) || "—"}</Cell>
                  </Row>
                ))}
              </Table>
            )}
          </AdminCard>

          {/* Kirishsiz havola (B77): kod, nusxalash va havola orqali yechgan mehmonlar */}
          <GuestResults assignment={a} pupils={pupils} onAttached={load} />

          {/* Suhbat va kartalar topshirig'ida foiz yo'q: jurnal jadvali bo'sh baholar bilan chiqmasin */}
          {rows.length > 0 && a.kind !== "HERO_TALK" && a.kind !== "CARDS" && (
            <GradeTable key={id} rows={journalRows} transferKey={`assignment:${id}`} title={assignmentTitle(a, lang)} />
          )}

          {qGrid && qGrid.questions.length > 0 && (
            <AdminCard title={t.questionsGrid}>
              <AnswerGrid grid={qGrid} lang={lang} />
            </AdminCard>
          )}

          <AdminCard title={`${t.notDoneTitle} · ${notDoneRows(grid).length}`}>
            {text === "" ? (
              <Empty>{t.everyoneDone}</Empty>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-dust">{t.notDoneHint}</p>
                <textarea
                  ref={textRef}
                  readOnly
                  rows={4}
                  value={text}
                  aria-label={t.notDoneHint}
                  className="w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 text-sm text-parchment outline-none focus:border-zar/70"
                />
                <AdminButton variant="zar" className={TOUCH} onClick={copy}>{t.copy}</AdminButton>
              </div>
            )}
          </AdminCard>

          <AdminCard>
            <div className="flex flex-wrap items-end gap-3">
              {!a.closedAt && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-dust">{t.extendTitle}</span>
                    <AdminButton className={TOUCH} disabled={busy} onClick={() => extendBy(3)}>{t.plus3}</AdminButton>
                    <AdminButton className={TOUCH} disabled={busy} onClick={() => extendBy(7)}>{t.plus7}</AdminButton>
                    <input
                      type="date"
                      value={newDay}
                      min={today}
                      onChange={(e) => setNewDay(e.target.value)}
                      aria-label={t.extendTitle}
                      className={`${FIELD} w-auto`}
                    />
                    <AdminButton className={TOUCH} disabled={busy || newDay < today || !endOfDayIso(newDay)} onClick={extendTo}>{t.saveDate}</AdminButton>
                  </div>
                </>
              )}
              <AdminButton className={TOUCH} onClick={exportCsv}>{t.csv}</AdminButton>
              {!a.closedAt && <AdminButton variant="qon" className={TOUCH} disabled={busy} onClick={closeIt}>{t.closeIt}</AdminButton>}
            </div>
          </AdminCard>
        </>
      )}
    </div>
  );
}
