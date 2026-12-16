"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchTodo, getClientId, getToken, type TodoBoard, type TodoItem } from "@/lib/api";
import { useLang, useT } from "@/lib/lang";
import { GAME_GOAL_TXT, HONEST_TXT } from "@/lib/assignments";
import { useLite } from "@/lib/lite";
import { MASCOTS } from "@/lib/mascots";
import {
  badgeCount,
  filterByDay,
  formatDue,
  isAllClear,
  isToday,
  itemsOn,
  weekDays,
  writeBadgeCache,
} from "@/lib/todo";
import SectionTitle from "@/components/ui/SectionTitle";
import SignInNotice from "@/components/ui/SignInNotice";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import FilterChip from "@/components/ui/FilterChip";
import MascotImage from "@/components/mascots/MascotImage";

const TXT = {
  uz: {
    overline: "Mening ishlarim",
    title: "Vazifalar",
    subtitle: "O'qituvchi topshiriqlari, kunlik topishmoq va seriya — bir joyda.",
    loading: "Yuklanmoqda…",
    failed: "Vazifalarni yuklab bo'lmadi (aloqa yo'q).",
    retry: "Qayta urinish",
    guestTitle: "Vazifalar faqat hisobga kirganlarga ko'rinadi",
    guestHint: "Topshiriqlar hisobga bog'langan: avval kir yoki ro'yxatdan o't.",
    tabs: { assigned: "Tayinlangan", overdue: "Kechikkan", done: "Bajarilgan" },
    tabsLabel: "Vazifalar bo'limlari",
    weekLabel: "Hafta",
    dayAria: (label: string, date: number, n: number) => `${label}, ${date}-kun: ${n} ta ish`,
    dayReset: "Hamma kunlar",
    due: "Muddat",
    tomorrow: "Ertaga!",
    overdue: "Kechikdi",
    doneBadge: "Bajarildi",
    doIt: "Bajarish →",
    doItAria: (title: string) => `Bajarish: ${title}`,
    play: "O'ynash →",
    playAria: (title: string) => `O'ynash: ${title}`,
    riddleTitle: "Kunlik topishmoq",
    riddleDone: "Bugun yechildi ✔",
    streakRisk: "Seriya xavf ostida — bitta test yetadi!",
    streakGo: "Test yechish →",
    teacherTask: "O'qituvchi topshirig'i",
    tabEmpty: "Bu yerda hozircha hech narsa yo'q.",
    dayEmpty: "Bu kunga ish yo'q.",
    empty: "Bugun hammasi tayyor — ajdodlar bilan suhbatlash",
    emptyGo: "Ajdodlarga o'tish →",
  },
  ru: {
    overline: "Мои дела",
    title: "Задания",
    subtitle: "Задания учителя, ежедневная загадка и серия — в одном месте.",
    loading: "Загрузка…",
    failed: "Не удалось загрузить задания (нет связи).",
    retry: "Повторить",
    guestTitle: "Задания видны только после входа",
    guestHint: "Задания привязаны к аккаунту: сначала войди или зарегистрируйся.",
    tabs: { assigned: "Назначено", overdue: "Просрочено", done: "Сделано" },
    tabsLabel: "Разделы заданий",
    weekLabel: "Неделя",
    dayAria: (label: string, date: number, n: number) => `${label}, ${date}-е число: дел — ${n}`,
    dayReset: "Все дни",
    due: "Срок",
    tomorrow: "Завтра!",
    overdue: "Просрочено",
    doneBadge: "Сделано",
    doIt: "Выполнить →",
    doItAria: (title: string) => `Выполнить: ${title}`,
    play: "Играть →",
    playAria: (title: string) => `Играть: ${title}`,
    riddleTitle: "Ежедневная загадка",
    riddleDone: "Сегодня решена ✔",
    streakRisk: "Серия под угрозой — хватит одного теста!",
    streakGo: "Решить тест →",
    teacherTask: "Задание учителя",
    tabEmpty: "Пока здесь ничего нет.",
    dayEmpty: "На этот день дел нет.",
    empty: "На сегодня всё готово — поговори с предками",
    emptyGo: "К предкам →",
  },
  en: {
    overline: "My tasks",
    title: "Assignments",
    subtitle: "The teacher's assignments, the daily riddle and the streak — in one place.",
    loading: "Loading…",
    failed: "Could not load the assignments (no connection).",
    retry: "Retry",
    guestTitle: "Assignments are visible only after signing in",
    guestHint: "Assignments are tied to an account: sign in or sign up first.",
    tabs: { assigned: "Assigned", overdue: "Overdue", done: "Done" },
    tabsLabel: "Assignment sections",
    weekLabel: "Week",
    dayAria: (label: string, date: number, n: number) => `${label}, the ${date}th: tasks — ${n}`,
    dayReset: "All days",
    due: "Due",
    tomorrow: "Tomorrow!",
    overdue: "Overdue",
    doneBadge: "Done",
    doIt: "Do it →",
    doItAria: (title: string) => `Do: ${title}`,
    play: "Play →",
    playAria: (title: string) => `Play: ${title}`,
    riddleTitle: "Daily riddle",
    riddleDone: "Solved today ✔",
    streakRisk: "The streak is at risk — one quiz is enough!",
    streakGo: "Take a quiz →",
    teacherTask: "Teacher's assignment",
    tabEmpty: "Nothing here yet.",
    dayEmpty: "No tasks for this day.",
    empty: "All done for today — talk to the ancestors",
    emptyGo: "To the ancestors →",
  },
};

type Tab = "assigned" | "overdue" | "done";
const TABS: Tab[] = ["assigned", "overdue", "done"];

/** Nuqta rangi holatga qarab: kechikkan — qizil, tayinlangan — oltin, bajarilgan — firuza. */
const DOT: Record<TodoItem["status"], string> = {
  OVERDUE: "bg-qon",
  ASSIGNED: "bg-zar",
  DONE: "bg-feruza",
};

const TONE = { OVERDUE: "qon", ASSIGNED: "zar", DONE: "feruza" } as const;

/**
 * «Vazifalar» — o'quvchining ishlar ro'yxati (B28): o'qituvchi topshiriqlari
 * (tayinlangan / kechikkan / bajarilgan), kunlik topishmoq va xavf ostidagi seriya.
 * Hamma narsani server yig'adi (GET /api/classroom/todo); bu yerda faqat chiziladi.
 * Mehmonga ro'yxat yo'q — topshiriqlar hisobga bog'langan.
 */
export default function VazifalarPage() {
  const t = useT(TXT);
  const goalTxt = useT(GAME_GOAL_TXT);
  const honestTxt = useT(HONEST_TXT);
  const { lang } = useLang();
  const lite = useLite();
  /** null — hali tekshirilmadi (SSR da token yo'q; effektdan keyin aniq bo'ladi). */
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [board, setBoard] = useState<TodoBoard | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [tab, setTab] = useState<Tab>("assigned");
  const [day, setDay] = useState<Date | null>(null);
  const alive = useRef(true);
  const seq = useRef(0);

  const load = useCallback((fresh = false) => {
    const mine = ++seq.current;
    return fetchTodo(fresh)
      .then((data) => {
        if (!alive.current || mine !== seq.current) return;
        setBoard(data);
        setNow(new Date());
        setFailed(false);
        // Sarlavhadagi belgi shu ma'lumot bilan bir xil bo'lsin
        const count = badgeCount(data);
        writeBadgeCache(getClientId(), count);
        window.dispatchEvent(new CustomEvent("tirik-vazifa", { detail: count }));
      })
      .catch(() => {
        if (alive.current && mine === seq.current) setFailed(true);
      });
  }, []);

  useEffect(() => {
    alive.current = true;
    const ok = Boolean(getToken());
    // Token faqat brauzerda bor: holat effektda yoziladi
    const start = window.setTimeout(() => {
      setSignedIn(ok);
      if (ok) void load();
    }, 0);
    const refresh = () => {
      if (getToken()) void load(true);
    };
    window.addEventListener("tirik-xp", refresh);
    window.addEventListener("tirik-notify", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive.current = false;
      window.clearTimeout(start);
      window.removeEventListener("tirik-xp", refresh);
      window.removeEventListener("tirik-notify", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [load]);

  const titleOf = (item: TodoItem) => (lang === "ru" ? item.titleRu || item.titleUz : item.titleUz);

  if (signedIn === null) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />
        <div aria-busy className="mt-10">
          <Panel className="p-8 text-center text-sm text-dust">{t.loading}</Panel>
        </div>
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />
        <div className="mt-10">
          <SignInNotice title={t.guestTitle} hint={t.guestHint} />
        </div>
      </div>
    );
  }

  if (!board) {
    return (
      <div className="mx-auto max-w-3xl">
        <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />
        <div aria-busy={!failed} className="mt-10">
        <Panel className="p-8 text-center text-sm text-dust">
          {failed ? (
            <>
              <p role="alert">{t.failed}</p>
              <Button variant="steel" size="sm" className="mt-4 min-h-[44px]" onClick={() => void load()}>
                {t.retry}
              </Button>
            </>
          ) : (
            t.loading
          )}
        </Panel>
        </div>
      </div>
    );
  }

  const today = now ?? new Date();
  const week = weekDays(today, lang);
  const list = filterByDay(board[tab], day);
  const riddle = board.riddle;
  const riddleOpen = riddle !== null && riddle.status !== "DONE";
  const clear = isAllClear(board);
  const mascot = MASCOTS[0];

  return (
    <div className="mx-auto max-w-3xl">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {/* Hafta chizig'i: Du–Ya, bugun zar ramkada, ostida muddat nuqtalari */}
      <ol aria-label={t.weekLabel} className="mt-10 grid grid-cols-7 gap-1.5 sm:gap-2">
        {week.map(({ date, label }) => {
          const items = itemsOn(board, date);
          const selected = day !== null && day.getTime() === date.getTime();
          const current = isToday(date, today);
          return (
            <li key={date.getTime()}>
              <button
                type="button"
                aria-pressed={selected}
                aria-label={t.dayAria(label, date.getDate(), items.length)}
                onClick={() => setDay(selected ? null : date)}
                className={`flex min-h-[64px] w-full flex-col items-center justify-center gap-1 rounded-lg border bg-basalt/60 px-1 py-2 transition-colors ${
                  selected ? "bg-zar/12 " : ""
                }${current ? "border-zar" : selected ? "border-zar/60" : "border-zar/20 hover:border-zar/45"}`}
              >
                <span className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-dust">
                  {label}
                </span>
                <span className={`text-base font-bold tabular-nums ${current ? "text-zar-bright" : "text-marble"}`}>
                  {date.getDate()}
                </span>
                <span aria-hidden className="flex h-2 items-center gap-0.5">
                  {items.slice(0, 4).map((item) => (
                    <span key={item.id} data-testid={`dot-${item.status}`} className={`h-1.5 w-1.5 rounded-full ${DOT[item.status]}`} />
                  ))}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      {day && (
        <div className="mt-3">
          <FilterChip active={false} onClick={() => setDay(null)}>
            {t.dayReset}
          </FilterChip>
        </div>
      )}

      {/* Kunlik topishmoq va seriya — tablardan yuqorida */}
      <div className="mt-8 space-y-3">
        {riddle && (
          <div
            data-testid="todo-riddle"
            className="relative flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-zar/20 bg-obsidian/40 px-4 py-3"
          >
            <span aria-hidden className="text-2xl">
              📜
            </span>
            <p className="min-w-[10rem] flex-1 text-sm font-semibold text-parchment sm:text-base">{t.riddleTitle}</p>
            {riddleOpen ? (
              <ButtonLink
                href={riddle.link}
                variant="steel"
                size="sm"
                className="min-h-[44px] shrink-0"
                aria-label={t.doItAria(t.riddleTitle)}
              >
                {t.doIt}
              </ButtonLink>
            ) : (
              <Badge tone="feruza">{t.riddleDone}</Badge>
            )}
          </div>
        )}
        {board.streak.atRisk && (
          <div
            data-testid="todo-streak"
            role="status"
            className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-qon/60 bg-qon/10 px-4 py-3"
          >
            <span aria-hidden className="text-2xl">
              🔥
            </span>
            <p className="min-w-[10rem] flex-1 text-sm font-semibold text-[#e8a99f] sm:text-base">{t.streakRisk}</p>
            <ButtonLink href="/testlar" variant="steel" size="sm" className="min-h-[44px] shrink-0">
              {t.streakGo}
            </ButtonLink>
          </div>
        )}
      </div>

      {clear ? (
        <div data-testid="todo-empty" className="mt-8">
        <Panel girih corners className="p-8 text-center">
          {mascot && (
            <div className="flex justify-center">
              <MascotImage code={mascot} size={96} className={lite ? "" : "tt-reveal"} />
            </div>
          )}
          <p className="mx-auto mt-4 max-w-md font-display text-base font-bold uppercase tracking-[0.06em] text-marble">
            {t.empty}
          </p>
          <ButtonLink href="/qahramonlar" variant="zar" size="md" className="mt-6 min-h-[44px]">
            {t.emptyGo}
          </ButtonLink>
        </Panel>
        </div>
      ) : (
        <>
          <div role="group" aria-label={t.tabsLabel} className="mt-8 flex flex-wrap gap-2">
            {TABS.map((key) => (
              <FilterChip
                key={key}
                active={tab === key}
                onClick={() => setTab(key)}
              >
                {`${t.tabs[key]} (${board[key].length})`}
              </FilterChip>
            ))}
          </div>

          {list.length === 0 ? (
            <p className="mt-6 text-sm text-dust">{day ? t.dayEmpty : t.tabEmpty}</p>
          ) : (
            <ul className="mt-6 space-y-3">
              {list.map((item) => {
                // O'yin-topshiriq (B90): ballar va «O'ynash →» — havola darrov kerakli o'yin va davrga
                const game = item.assignmentKind === "GAME" && !!item.goalPoints;
                return (
                <li
                  key={item.id}
                  data-testid={`todo-${item.id}`}
                  className="relative flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-zar/15 bg-obsidian/40 px-4 py-3"
                >
                  <div className="min-w-[10rem] flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/80">{t.teacherTask}</p>
                    {/* Butun qator bosiladi: sarlavha havolasi qatorni to'ldiradi, tugma ustida turadi */}
                    <Link
                      href={item.link}
                      className="mt-0.5 block text-sm font-semibold text-parchment after:absolute after:inset-0 hover:text-zar-bright sm:text-base"
                    >
                      {titleOf(item)}
                    </Link>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={TONE[item.status]}>
                        {item.status === "OVERDUE" ? t.overdue : item.status === "DONE" ? t.doneBadge : t.tabs.assigned}
                      </Badge>
                      {item.soon && <Badge tone="qon">{t.tomorrow}</Badge>}
                      {game && item.status !== "DONE" && (
                        <Badge tone="zar">🎲 {goalTxt.points(item.points ?? 0, item.goalPoints ?? 0)}</Badge>
                      )}
                      {item.dueAt && (
                        <span className="text-[11px] font-semibold tracking-[0.06em] text-dust">
                          {t.due}: {formatDue(item.dueAt)}
                        </span>
                      )}
                      {/* Halol nazorat (B91): yuborilgan — foiz o'rniga natija ochiladigan sana */}
                      {item.answersHidden && (
                        <Badge tone="dust">{honestTxt.resultOn(formatDue(item.dueAt))}</Badge>
                      )}
                      {item.status === "DONE" && !item.answersHidden && item.scorePct !== null && (
                        <span className="text-[11px] font-bold tabular-nums text-feruza-bright">{item.scorePct}%</span>
                      )}
                    </div>
                  </div>
                  {item.status !== "DONE" && (
                    <ButtonLink
                      href={item.link}
                      variant="zar"
                      size="sm"
                      className="relative z-10 min-h-[44px] shrink-0"
                      aria-label={game ? t.playAria(titleOf(item)) : t.doItAria(titleOf(item))}
                    >
                      {game ? t.play : t.doIt}
                    </ButtonLink>
                  )}
                </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
