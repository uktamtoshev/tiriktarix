"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Panel from "@/components/ui/Panel";
import SectionTitle from "@/components/ui/SectionTitle";
import Button, { ButtonLink } from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { Star } from "@/components/ui/Ornament";
import { useLang, useT } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import {
  api,
  ChestResult,
  DailyState,
  Era,
  fetchDaily,
  fetchTodo,
  getClientId,
  getToken,
  openChest,
  Profile,
  readLastEra,
  tellMascot,
  type TodoItem,
} from "@/lib/api";
import { countryQuery, useCountry } from "@/lib/country";
import { formatDue, nextTeacherTask } from "@/lib/todo";
import { PairStreakLine } from "@/components/PairStreak";
import { byLang } from "@/lib/pickText";

/**
 * «Bugun» bloki — kunning uchta topshirig'i va sandiq (bosh sahifa va profil).
 *
 * To'plamni va progressni SERVER hisoblaydi (DailyQuestService): bu yerda
 * faqat chiziladi. Ro'yxat serverdagi tartibda chiziladi va uzunligi qotirilmagan —
 * keyin o'qituvchi topshirig'i (B27/B28) birinchi qator bo'lib shu yerga tushadi.
 *
 * Ko'rinish sharti: kirgan bola YOKI XP si bor mehmon. Mutlaqo yangi mehmonga
 * blok chizilmaydi (bosh sahifa bo'sh turmasin) va topshiriqlar so'ralmaydi.
 * Eslatma: bu server profil yaratilmasligini kafolatlamaydi — GET /api/profile/{clientId}
 * profilni o'zi yaratadi; /daily esa mavjud bo'lmagan profil uchun bo'sh holat qaytaradi.
 */
const TXT = {
  uz: {
    overline: "Bugun",
    title: "Kunning uchta topshirig'i",
    subtitle: "Uchalasini bajar — sandiq ochiladi",
    quest: {
      QUIZ: "1 ta sinov yech",
      CHAT: "Ajdodga 2 ta savol ber",
      RIDDLE: "Kunlik topishmoqni yech",
      FILM: "1 ta film ko'r",
    } as Record<string, string>,
    go: "Bajarish →",
    teacherTask: "O'qituvchi topshirig'i",
    teacherLate: "Kechikdi",
    lessonName: "Mikro-dars",
    lessonHint: "3 daqiqa: 5 karta, 3 savol, +XP",
    lessonGo: "Boshlash →",
    extra: "Qo'shimcha",
    done: "Bajarildi",
    chestLocked: "Sandiq: uchalasini bajar",
    chestReady: "Sandiqni och",
    chestOpened: (xp: number) => `Bugungi sandiq ochildi: +${xp} XP`,
    chestToast: (xp: number) => `Sandiq ochildi! +${xp} XP`,
    opening: "Ochilmoqda…",
    streakKept: "Bugungi seriya saqlandi 🔥",
    unlocked: (name: string) => `Yangi jihoz: ${name}`,
    listLabel: "Bugungi topshiriqlar",
    progressOf: (name: string, progress: number, target: number) =>
      `${name}: ${progress} / ${target}`,
  },
  ru: {
    overline: "Сегодня",
    title: "Три задания дня",
    subtitle: "Выполни все три — откроется сундук",
    quest: {
      QUIZ: "Реши 1 тест",
      CHAT: "Задай предку 2 вопроса",
      RIDDLE: "Разгадай загадку дня",
      FILM: "Посмотри 1 фильм",
    } as Record<string, string>,
    go: "Выполнить →",
    teacherTask: "Задание учителя",
    teacherLate: "Просрочено",
    lessonName: "Микро-урок",
    lessonHint: "3 минуты: 5 карточек, 3 вопроса, +XP",
    lessonGo: "Начать →",
    extra: "Дополнительно",
    done: "Готово",
    chestLocked: "Сундук: выполни все три",
    chestReady: "Открыть сундук",
    chestOpened: (xp: number) => `Сундук на сегодня открыт: +${xp} XP`,
    chestToast: (xp: number) => `Сундук открыт! +${xp} XP`,
    opening: "Открываем…",
    streakKept: "Серия на сегодня сохранена 🔥",
    unlocked: (name: string) => `Новый предмет: ${name}`,
    listLabel: "Задания на сегодня",
    progressOf: (name: string, progress: number, target: number) =>
      `${name}: ${progress} / ${target}`,
  },
  en: {
    overline: "Today",
    title: "Three tasks of the day",
    subtitle: "Complete all three — a chest will open",
    quest: {
      QUIZ: "Solve 1 quiz",
      CHAT: "Ask an ancestor 2 questions",
      RIDDLE: "Solve the riddle of the day",
      FILM: "Watch 1 film",
    } as Record<string, string>,
    go: "Do it →",
    teacherTask: "Teacher's assignment",
    teacherLate: "Overdue",
    lessonName: "Micro-lesson",
    lessonHint: "3 minutes: 5 cards, 3 questions, +XP",
    lessonGo: "Start →",
    extra: "Extra",
    done: "Done",
    chestLocked: "Chest: complete all three",
    chestReady: "Open the chest",
    chestOpened: (xp: number) => `Today's chest is open: +${xp} XP`,
    chestToast: (xp: number) => `Chest opened! +${xp} XP`,
    opening: "Opening…",
    streakKept: "Today's streak is saved 🔥",
    unlocked: (name: string) => `New item: ${name}`,
    listLabel: "Tasks for today",
    progressOf: (name: string, progress: number, target: number) =>
      `${name}: ${progress} / ${target}`,
  },
};

/** Tur belgisi — emoji: ekran o'quvchisi uchun yashirin (matn alohida). */
const ICON: Record<string, string> = {
  QUIZ: "🏹",
  CHAT: "🗣️",
  RIDDLE: "📜",
  FILM: "🎬",
};

/** Sandiq ochilganda konfetti: engil rejimda va «harakatni kamaytir» da yo'q. */
function reducedMotion(): boolean {
  return typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function DailyQuests({ compact = false }: { compact?: boolean }) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const { country } = useCountry();
  const [daily, setDaily] = useState<DailyState | null>(null);
  const [busy, setBusy] = useState(false);
  const [lessonEra, setLessonEra] = useState<string | null>(null);
  /** O'qituvchi topshirig'i (B28): ro'yxatning birinchi qatori; sandiq shartiga kirmaydi. */
  const [task, setTask] = useState<TodoItem | null>(null);
  const [toasts, setToasts] = useState<string[]>([]);
  const alive = useRef(true);
  /** So'rovlar tartibi: faqat eng oxirgi so'rovning javobi qo'llanadi (eski javob yangisini bosib ketmasin). */
  const reqSeq = useRef(0);

  /* Mehmon XP si 0 bo'lsa — blok yo'q va topshiriqlar so'ralmaydi. */
  const load = useCallback(() => {
    const seq = ++reqSeq.current;
    const gate = getToken()
      ? Promise.resolve(true)
      : api<Profile>(`/api/profile/${getClientId()}`).then((profile) => profile.xp > 0);
    return gate
      .then((allowed) => (allowed ? fetchDaily() : null))
      .then((state) => {
        if (alive.current && seq === reqSeq.current) setDaily(state);
      })
      // Tarmoq xatosi — blok chizilmaydi, sahifa buzilmaydi
      .catch(() => {
        if (alive.current && seq === reqSeq.current) setDaily(null);
      });
  }, []);

  useEffect(() => {
    alive.current = true;
    void load();
    /* Test boshqa sahifada/yorliqda yechilgan bo'lishi mumkin: XP voqeasi va
       fokus qaytganda qayta so'raymiz. */
    const refresh = () => void load();
    window.addEventListener("tirik-xp", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive.current = false;
      window.removeEventListener("tirik-xp", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);

  /* Mikro-dars (B71): oxirgi ko'rilgan davr, bo'lmasa — birinchi davr. Server
     to'plamiga (va sandiq shartiga) kirmaydi: bu qo'shimcha, ixtiyoriy qator. */
  const hasDaily = daily !== null;
  useEffect(() => {
    if (!hasDaily) return;
    let live = true;
    void (async () => {
      const stored = readLastEra();
      if (stored) {
        if (live) setLessonEra(stored);
        return;
      }
      try {
        const eras = await api<Era[]>(`/api/eras${countryQuery(country)}`);
        if (live && Array.isArray(eras) && eras.length > 0) {
          setLessonEra([...eras].sort((a, b) => a.ordinal - b.ordinal)[0].code);
        }
      } catch {
        // davrlar kelmadi — mikro-dars qatori chizilmaydi, blok buzilmaydi
      }
    })();
    return () => {
      live = false;
    };
  }, [hasDaily, country]);

  useEffect(() => {
    if (!hasDaily || !getToken()) return;
    let live = true;
    const loadTask = (fresh: boolean) =>
      fetchTodo(fresh)
        .then((board) => {
          if (live) setTask(nextTeacherTask(board));
        })
        // Topshiriqlar kelmadi — blok qolgan qatorlar bilan chizilaveradi
        .catch(() => {
          if (live) setTask(null);
        });
    const onXp = () => void loadTask(true);
    void loadTask(false);
    window.addEventListener("tirik-xp", onXp);
    return () => {
      live = false;
      window.removeEventListener("tirik-xp", onXp);
    };
  }, [hasDaily]);

  const dropToast = useCallback(() => setToasts((q) => q.slice(1)), []);

  const celebrate = async (result: ChestResult) => {
    const message = t.chestToast(result.xpEarned);
    const items = result.newlyUnlocked.map((item) =>
      t.unlocked(byLang(lang, item.nameUz, item.nameRu, item.nameEn)),
    );
    setToasts((q) => [...q, message, ...items]);
    tellMascot("celebrate", message);
    if (!lite && !reducedMotion()) {
      try {
        const { default: confetti } = await import("canvas-confetti");
        confetti({ particleCount: 90, spread: 70, origin: { x: 0.5, y: 0.7 } });
      } catch {
        // konfetti bezak — yuklanmasa ham sandiq ochilgan
      }
    }
  };

  const onOpen = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await openChest();
      // Sandiq ochilgach uchib yurgan eski (ochilmagan holatli) so'rov javobi yangisini bosib ketmasin
      reqSeq.current++;
      setDaily((d) => (d ? { ...d, chestOpened: true } : d));
      /* Sarlavhadagi XP yangilanadi (Header shu voqeani tinglaydi). */
      window.dispatchEvent(new Event("tirik-xp"));
      if (result.opened) await celebrate(result);
    } catch {
      // Sandiq ochilmadi (tarmoq) — holatni serverdan qayta o'qiymiz
      void load();
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  if (!daily || daily.quests.length === 0) return null;

  const body = (
    <Panel corners girih className={`${compact ? "p-6 sm:p-7" : "p-6 sm:p-8"} ${lite ? "" : "tt-reveal"}`}>
      <div data-testid="daily-quests">
        {compact ? (
          <div>
            <p className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
              <Star className="h-3 w-3" />
              {t.overline}
            </p>
            <h2 className="mt-2 font-display text-lg font-bold uppercase tracking-[0.05em] text-marble">
              {t.title}
            </h2>
          </div>
        ) : (
          <SectionTitle align="left" overline={t.overline} title={t.title} subtitle={t.subtitle} />
        )}

        <ul aria-label={t.listLabel} className="mt-6 space-y-3">
          {task && (
            <li
              data-testid="quest-TEACHER"
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-zar/40 bg-zar/[0.07] px-4 py-3"
            >
              <span aria-hidden className="text-2xl">
                🎓
              </span>
              <div className="min-w-[10rem] flex-1">
                <p className="text-sm font-semibold text-parchment sm:text-base">
                  {t.teacherTask}: {lang === "ru" ? task.titleRu || task.titleUz : task.titleUz}
                </p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold tracking-[0.06em] text-dust">
                  {task.status === "OVERDUE" && <Badge tone="qon">{t.teacherLate}</Badge>}
                  {task.dueAt && <span>{formatDue(task.dueAt)}</span>}
                </p>
              </div>
              <ButtonLink
                href={task.link}
                variant="zar"
                size="sm"
                className="min-h-[44px] shrink-0"
                aria-label={`${t.go.replace(" →", "")}: ${t.teacherTask}`}
              >
                {t.go}
              </ButtonLink>
            </li>
          )}
          {daily.quests.map((q) => {
            const name = t.quest[q.kind] ?? q.kind;
            const pct = q.target > 0 ? Math.min(100, Math.round((q.progress / q.target) * 100)) : 0;
            return (
              <li
                key={q.kind}
                data-testid={`quest-${q.kind}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-zar/15 bg-obsidian/40 px-4 py-3"
              >
                <span aria-hidden className="text-2xl">
                  {ICON[q.kind] ?? "⭐"}
                </span>
                <div className="min-w-[10rem] flex-1">
                  <p className={`text-sm font-semibold sm:text-base ${q.done ? "text-dust line-through decoration-zar/40" : "text-parchment"}`}>
                    {name}
                  </p>
                  <div className="mt-2 flex items-center gap-3">
                    <div
                      role="progressbar"
                      aria-label={t.progressOf(name, q.progress, q.target)}
                      aria-valuemin={0}
                      aria-valuemax={q.target}
                      aria-valuenow={q.progress}
                      className="h-1.5 flex-1 overflow-hidden rounded-sm bg-obsidian/70"
                    >
                      <div
                        data-testid={`quest-fill-${q.kind}`}
                        className="h-full bg-[linear-gradient(90deg,#7a5f1c,#c8a247)] transition-[width] duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-semibold tabular-nums tracking-[0.1em] text-dust">
                      {q.progress} / {q.target}
                    </span>
                  </div>
                </div>
                {q.done ? (
                  <Badge tone="zar">{t.done}</Badge>
                ) : (
                  <ButtonLink
                    href={q.href}
                    variant="steel"
                    size="sm"
                    className="min-h-[44px] shrink-0"
                    aria-label={`${t.go.replace(" →", "")}: ${name}`}
                  >
                    {t.go}
                  </ButtonLink>
                )}
              </li>
            );
          })}
        </ul>

        {lessonEra && (
          <div
            data-testid="micro-lesson-row"
            className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-dashed border-zar/25 bg-obsidian/25 px-4 py-3"
          >
            <span aria-hidden className="text-2xl">
              🧩
            </span>
            <div className="min-w-[10rem] flex-1">
              <p className="text-sm font-semibold text-parchment sm:text-base">{t.lessonName}</p>
              <p className="mt-0.5 text-[11px] font-semibold tracking-[0.06em] text-dust">
                {t.extra} · {t.lessonHint}
              </p>
            </div>
            <ButtonLink
              href={`/mikro-dars/era/${encodeURIComponent(lessonEra)}`}
              variant="steel"
              size="sm"
              className="min-h-[44px] shrink-0"
              aria-label={`${t.lessonName}: ${t.lessonGo.replace(" →", "")}`}
            >
              {t.lessonGo}
            </ButtonLink>
          </div>
        )}

        {/* Juft seriya (B89): faqat faol juftlikda; sandiq shartiga kirmaydi */}
        <PairStreakLine />

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-zar/15 pt-5">
          {daily.chestOpened ? (
            <p data-testid="chest-opened" className="flex items-center gap-2 text-sm font-semibold text-zar-bright">
              <span aria-hidden>🎁</span>
              {t.chestOpened(daily.chestXp)}
            </p>
          ) : (
            <Button
              variant="zar"
              size="md"
              className="min-h-[44px]"
              disabled={!daily.allDone || busy}
              onClick={onOpen}
            >
              <span aria-hidden>🎁</span>
              {busy ? t.opening : daily.allDone ? t.chestReady : t.chestLocked}
            </Button>
          )}
          {daily.activeToday && daily.streakDays > 0 && (
            <p className="text-xs font-semibold text-dust">{t.streakKept}</p>
          )}
        </div>
      </div>
    </Panel>
  );

  /* Tost Panel (overflow-hidden, tt-reveal) dan tashqarida: fixed element
     transformli ota ichida ekranga emas, otasiga nisbatan joylashib qolardi. */
  const toast = toasts.length > 0 && (
    <Toast key={toasts[0] + toasts.length} message={toasts[0]} onDone={dropToast} />
  );

  /* Bo'shliq (py-10) blokning O'ZIDA: blok chizilmaganda (yangi mehmon) bosh
     sahifada bo'sh joy qolmasin. Profilda tashqi oraliq sahifaniki. */
  return (
    <>
      {compact ? body : <div className="py-10">{body}</div>}
      {toast}
    </>
  );
}
