"use client";

import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { Star } from "@/components/ui/Ornament";
import { useMyClass } from "@/lib/catalog";
import { type Texts, useLang, useT, useUz } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import {
  acceptPair,
  cancelPair,
  declinePair,
  endPair,
  FLAME_SIZE,
  flameTier,
  invitePair,
  nudgePair,
  type PairAction,
  type PairErrKey,
  pairErrorKey,
  type PairInvite,
  type PairPhase,
  type PairState,
  pairPhase,
  partnerName,
  usePairStreak,
} from "@/lib/pairStreak";
import { friendlyError, httpStatus } from "@/lib/serverError";

/**
 * «Juft seriya» (B89): sinfdosh bilan umumiy olov.
 *
 * Karta /sinfim da (to'liq: taklif, qabul, «Turtki», uzish) va profilda (qisqa) chiziladi;
 * «Bugun» blokida — bitta qator ({@link PairStreakLine}). Hammasi bitta kesh kalitini
 * o'qiydi (lib/pairStreak `usePairStreak`), har amaldan keyin api.ts holatni qayta yuklaydi.
 * Olovni server hisoblaydi — bu yerda faqat chiziladi.
 */
type T = {
  overline: string;
  title: string;
  streakAria: (n: number) => string;
  partnerLabel: (name: string) => string;
  best: (n: number) => string;
  me: string;
  doneToday: string;
  notYet: string;
  weekAria: (n: number) => string;
  phase: Record<Exclude<PairPhase, "noClass" | "pick" | "outgoing" | "incoming">, (name: string) => string>;
  phaseShort: Record<Exclude<PairPhase, "noClass" | "pick" | "outgoing" | "incoming">, (name: string) => string>;
  nudge: string;
  nudgeAria: (name: string) => string;
  nudged: string;
  nudgeToast: string;
  end: string;
  endAsk: string;
  endYes: string;
  endNo: string;
  invitedBy: (name: string) => string;
  accept: string;
  acceptAria: (name: string) => string;
  decline: string;
  declineAria: (name: string) => string;
  incomingLabel: string;
  outgoing: (name: string) => string;
  cancelInvite: string;
  pickHint: string;
  pickTitle: string;
  invite: string;
  inviteAria: (name: string) => string;
  empty: string;
  teaser: string;
  teaserGo: string;
  failed: string;
  errors: Record<PairErrKey, string>;
  lineTitle: (n: number) => string;
  open: string;
  openAria: string;
};

const TXT: Texts<T> = {
  uz: {
    overline: "Juft seriya",
    title: "Sinfdosh bilan umumiy olov",
    streakAria: (n) => `Juft seriya: ${n} kun`,
    partnerLabel: (name) => `Jufting: ${name}`,
    best: (n) => `Eng uzun: ${n} kun`,
    me: "Sen",
    doneToday: "bugun ✓",
    notYet: "hali yo'q",
    weekAria: (n) => `Oxirgi 7 kun: ikkalangiz faol bo'lgan kunlar — ${n} / 7`,
    phase: {
      bothDone: () => "Ikkalang ham bugun shug'ullandingiz — olov yonmoqda 🔥",
      waitPartner: (name) => `Sen tayyorsan. Endi navbat juftingda: ${name}`,
      waitMe: (name) => `${name} bugun shug'ullandi — navbat senda!`,
      atRisk: () => "Olov so'nmasin: bugun ikkalang ham bitta mashq qiling.",
      cold: () => "Bugun birga boshlang!",
    },
    phaseShort: {
      bothDone: () => "Ikkalang ham bugun ✓",
      waitPartner: (name) => `Jufting kutilmoqda: ${name}`,
      waitMe: () => "Navbat senda!",
      atRisk: () => "Olov so'nmasin — bugun mashq qiling",
      cold: () => "Bugun birga boshlang!",
    },
    nudge: "Turtki",
    nudgeAria: (name) => `Turtki yuborish: ${name}`,
    nudged: "Turtki yuborildi — ertaga yana mumkin",
    nudgeToast: "Turtki yuborildi 👋",
    end: "Juftni uzish",
    endAsk: "Rostdan ham uzasanmi? Umumiy olov yo'qoladi.",
    endYes: "Ha, uzish",
    endNo: "Yo'q",
    invitedBy: (name) => `${name} seni juft seriyaga taklif qilmoqda`,
    accept: "Qabul qilish",
    acceptAria: (name) => `${name}: taklifni qabul qilish`,
    decline: "Rad etish",
    declineAria: (name) => `${name}: taklifni rad etish`,
    incomingLabel: "Senga kelgan takliflar",
    outgoing: (name) => `Taklif yuborildi: ${name}. Javobini kutamiz.`,
    cancelInvite: "Taklifni bekor qilish",
    pickHint: "Sinfdoshingni tanla. Ikkalang bir kunda shug'ullansangiz — umumiy olov o'sadi.",
    pickTitle: "Kimni taklif qilasan?",
    invite: "Taklif qilish",
    inviteAria: (name) => `${name}: taklif qilish`,
    empty: "Hozircha taklif qiladigan sinfdosh yo'q: hamma juftli yoki sinfdoshlar hali ro'yxatdan o'tmagan.",
    teaser: "Sinfdosh bilan umumiy seriya boshla",
    teaserGo: "Sinfdosh tanlash →",
    failed: "Bo'lmadi. Keyinroq urinib ko'r.",
    errors: {
      taken: "Sende yoki sinfdoshingda allaqachon juft yoki ochiq taklif bor.",
      later: "Hozircha bo'lmaydi — keyinroq urinib ko'r.",
      notFound: "Bu sinfdosh endi ro'yxatda yo'q.",
      stale: "Bu taklif endi amal qilmaydi.",
      nudgeTomorrow: "Bugun turtki yuborilgan — ertaga yana mumkin.",
      partnerDone: "Jufting bugun allaqachon shug'ullandi.",
      noPair: "Juft seriya endi yo'q.",
    },
    lineTitle: (n) => `Juft seriya · ${n} kun`,
    open: "Ochish →",
    openAria: "Juft seriyani ochish",
  },
  ru: {
    overline: "Общая серия",
    title: "Общий огонёк с одноклассником",
    streakAria: (n) => `Общая серия: ${n} дн.`,
    partnerLabel: (name) => `Твоя пара: ${name}`,
    best: (n) => `Рекорд: ${n} дн.`,
    me: "Ты",
    doneToday: "сегодня ✓",
    notYet: "ещё нет",
    weekAria: (n) => `Последние 7 дней: дни, когда занимались оба — ${n} / 7`,
    phase: {
      bothDone: () => "Вы оба сегодня занимались — огонёк горит 🔥",
      waitPartner: (name) => `Ты молодец. Ждём ${name}.`,
      waitMe: (name) => `${name} сегодня уже занимался — твоя очередь!`,
      atRisk: () => "Не дай огоньку погаснуть: позанимайтесь сегодня оба.",
      cold: () => "Начните сегодня вместе!",
    },
    phaseShort: {
      bothDone: () => "Вы оба сегодня ✓",
      waitPartner: (name) => `Ждём ${name}`,
      waitMe: () => "Твоя очередь!",
      atRisk: () => "Не дай огоньку погаснуть",
      cold: () => "Начните сегодня вместе!",
    },
    nudge: "Подтолкнуть",
    nudgeAria: (name) => `Подтолкнуть ${name}`,
    nudged: "Уже подтолкнул — завтра снова можно",
    nudgeToast: "Отправлено 👋",
    end: "Разорвать пару",
    endAsk: "Точно разорвать? Общий огонёк пропадёт.",
    endYes: "Да, разорвать",
    endNo: "Нет",
    invitedBy: (name) => `${name} зовёт тебя в общую серию`,
    accept: "Принять",
    acceptAria: (name) => `Принять приглашение: ${name}`,
    decline: "Отклонить",
    declineAria: (name) => `Отклонить приглашение: ${name}`,
    incomingLabel: "Приглашения для тебя",
    outgoing: (name) => `Приглашение для ${name} отправлено. Ждём ответа.`,
    cancelInvite: "Отменить приглашение",
    pickHint: "Выбери одноклассника. Если вы оба позанимаетесь в один день — общий огонёк растёт.",
    pickTitle: "Кого пригласишь?",
    invite: "Пригласить",
    inviteAria: (name) => `Пригласить ${name}`,
    empty: "Пока некого пригласить: у всех уже есть пара или одноклассники ещё не зарегистрировались.",
    teaser: "Начни общую серию с одноклассником",
    teaserGo: "Выбрать одноклассника →",
    failed: "Не получилось. Попробуй позже.",
    errors: {
      taken: "У тебя или у одноклассника уже есть пара или приглашение.",
      later: "Пока нельзя — попробуй позже.",
      notFound: "Этого одноклассника больше нет в списке.",
      stale: "Приглашение устарело.",
      nudgeTomorrow: "Подтолкнуть можно завтра.",
      partnerDone: "Твоя пара сегодня уже занималась.",
      noPair: "Общей серии больше нет.",
    },
    lineTitle: (n) => `Общая серия · ${n} дн.`,
    open: "Открыть →",
    openAria: "Открыть общую серию",
  },
  en: {
    overline: "Shared streak",
    title: "A shared flame with a classmate",
    streakAria: (n) => `Shared streak: ${n} d.`,
    partnerLabel: (name) => `Your partner: ${name}`,
    best: (n) => `Record: ${n} d.`,
    me: "You",
    doneToday: "today ✓",
    notYet: "not yet",
    weekAria: (n) => `The last 7 days: days when both practised — ${n} / 7`,
    phase: {
      bothDone: () => "You both practised today — the flame is burning 🔥",
      waitPartner: (name) => `Well done. We're waiting for ${name}.`,
      waitMe: (name) => `${name} has already practised today — your turn!`,
      atRisk: () => "Don't let the flame go out: both of you practise today.",
      cold: () => "Start together today!",
    },
    phaseShort: {
      bothDone: () => "You both today ✓",
      waitPartner: (name) => `Waiting for ${name}`,
      waitMe: () => "Your turn!",
      atRisk: () => "Don't let the flame go out",
      cold: () => "Start together today!",
    },
    nudge: "Nudge",
    nudgeAria: (name) => `Nudge ${name}`,
    nudged: "Already nudged — you can again tomorrow",
    nudgeToast: "Sent 👋",
    end: "End the pair",
    endAsk: "Really end it? The shared flame will be lost.",
    endYes: "Yes, end it",
    endNo: "No",
    invitedBy: (name) => `${name} invites you to a shared streak`,
    accept: "Accept",
    acceptAria: (name) => `Accept the invitation: ${name}`,
    decline: "Decline",
    declineAria: (name) => `Decline the invitation: ${name}`,
    incomingLabel: "Invitations for you",
    outgoing: (name) => `The invitation for ${name} was sent. Waiting for a reply.`,
    cancelInvite: "Cancel the invitation",
    pickHint: "Pick a classmate. If you both practise on the same day, the shared flame grows.",
    pickTitle: "Whom will you invite?",
    invite: "Invite",
    inviteAria: (name) => `Invite ${name}`,
    empty: "No one to invite yet: everyone already has a pair, or your classmates have not registered yet.",
    teaser: "Start a shared streak with a classmate",
    teaserGo: "Pick a classmate →",
    failed: "It did not work. Try later.",
    errors: {
      taken: "You or your classmate already has a pair or an invitation.",
      later: "Not possible yet — try later.",
      notFound: "This classmate is no longer in the list.",
      stale: "The invitation is out of date.",
      nudgeTomorrow: "You can nudge tomorrow.",
      partnerDone: "Your partner has already practised today.",
      noPair: "The shared streak is gone.",
    },
    lineTitle: (n) => `Shared streak · ${n} d.`,
    open: "Open →",
    openAria: "Open the shared streak",
  },
  uk: {
    overline: "Спільна серія",
    title: "Спільний вогник з однокласником",
    streakAria: (n) => `Спільна серія: ${n} дн.`,
    partnerLabel: (name) => `Твоя пара: ${name}`,
    best: (n) => `Рекорд: ${n} дн.`,
    me: "Ти",
    doneToday: "сьогодні ✓",
    notYet: "ще ні",
    weekAria: (n) => `Останні 7 днів: дні, коли займалися обоє — ${n} / 7`,
    phase: {
      bothDone: () => "Ви обоє сьогодні займалися — вогник горить 🔥",
      waitPartner: (name) => `Ти молодець. Чекаємо ${name}.`,
      waitMe: (name) => `${name} сьогодні вже займався — твоя черга!`,
      atRisk: () => "Не дай вогнику згаснути: позаймайтеся сьогодні обоє.",
      cold: () => "Почніть сьогодні разом!",
    },
    phaseShort: {
      bothDone: () => "Ви обоє сьогодні ✓",
      waitPartner: (name) => `Чекаємо ${name}`,
      waitMe: () => "Твоя черга!",
      atRisk: () => "Не дай вогнику згаснути",
      cold: () => "Почніть сьогодні разом!",
    },
    nudge: "Підштовхнути",
    nudgeAria: (name) => `Підштовхнути ${name}`,
    nudged: "Вже підштовхнув — завтра знову можна",
    nudgeToast: "Надіслано 👋",
    end: "Розірвати пару",
    endAsk: "Точно розірвати? Спільний вогник зникне.",
    endYes: "Так, розірвати",
    endNo: "Ні",
    invitedBy: (name) => `${name} кличе тебе у спільну серію`,
    accept: "Прийняти",
    acceptAria: (name) => `Прийняти запрошення: ${name}`,
    decline: "Відхилити",
    declineAria: (name) => `Відхилити запрошення: ${name}`,
    incomingLabel: "Запрошення для тебе",
    outgoing: (name) => `Запрошення для ${name} надіслано. Чекаємо відповіді.`,
    cancelInvite: "Скасувати запрошення",
    pickHint: "Обери однокласника. Якщо ви обоє позаймаєтеся в один день — спільний вогник росте.",
    pickTitle: "Кого запросиш?",
    invite: "Запросити",
    inviteAria: (name) => `Запросити ${name}`,
    empty: "Поки нема кого запросити: у всіх уже є пара або однокласники ще не зареєструвалися.",
    teaser: "Почни спільну серію з однокласником",
    teaserGo: "Обрати однокласника →",
    failed: "Не вийшло. Спробуй пізніше.",
    errors: {
      taken: "У тебе або в однокласника вже є пара чи запрошення.",
      later: "Поки не можна — спробуй пізніше.",
      notFound: "Цього однокласника більше немає у списку.",
      stale: "Запрошення застаріло.",
      nudgeTomorrow: "Підштовхнути можна завтра.",
      partnerDone: "Твоя пара сьогодні вже займалася.",
      noPair: "Спільної серії більше немає.",
    },
    lineTitle: (n) => `Спільна серія · ${n} дн.`,
    open: "Відкрити →",
    openAria: "Відкрити спільну серію",
  },
};

/** Langar: qo'ng'iroqchadagi havola (/sinfim#juft-seriya) shu yerga olib keladi. */
const ANCHOR = "juft-seriya";

/** Tugmalar: barmoq uchun kamida 44 px. */
const TAP = "min-h-[44px]";

/**
 * Amallar holati: band paytida hamma tugma o'chiq, takror bosish e'tiborsiz; xato — HTTP kodi
 * va amal bo'yicha joriy tildagi matn (server matni faqat o'zbekcha — u faqat uz rejimida,
 * zaxira sifatida chiqadi); muvaffaqiyatli «Turtki» — tost. Holatni api.ts (afterWrite) qayta yuklaydi.
 */
function usePairAction(t: Pick<T, "failed" | "errors">) {
  const { lang } = useLang();
  const uz = useUz();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const busyRef = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = useCallback(
    async (kind: PairAction, action: () => Promise<unknown>, success?: string): Promise<boolean> => {
      if (busyRef.current) return false;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      try {
        await action();
        if (alive.current && success) setToast(success);
        return true;
      } catch (e) {
        if (alive.current) {
          const key = pairErrorKey(httpStatus(e), kind);
          setError(friendlyError(e, key ? t.errors[key] : null, lang, uz, t.failed));
        }
        return false;
      } finally {
        busyRef.current = false;
        if (alive.current) setBusy(false);
      }
    },
    [t, lang, uz],
  );
  const dropToast = useCallback(() => setToast(null), []);
  return { busy, error, toast, run, dropToast };
}

/**
 * Tost — portal orqali body ga: «Bugun» paneli (tt-reveal) transformli, fixed element
 * uning ichida ekranga emas, panelga nisbatan joylashib qolardi.
 */
function PairToast({ message, onDone }: { message: string | null; onDone: () => void }) {
  if (!message || typeof document === "undefined") return null;
  return createPortal(<Toast message={message} onDone={onDone} />, document.body);
}

function ErrorLine({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-4 rounded-sm border border-qon/50 bg-qon/10 px-4 py-3 text-sm text-[#e0a094]">
      {error}
    </p>
  );
}

/** Umumiy olov: 🔥 va son. Engil rejimda «lipillash» yo'q. */
function Flame({ days, lite, label }: { days: number; lite: boolean; label: string }) {
  const tier = flameTier(days);
  return (
    <div role="img" aria-label={label} className="flex shrink-0 items-end gap-2 leading-none">
      <span aria-hidden data-testid="pair-flame" className={`${lite ? "" : "tt-flame"} ${FLAME_SIZE[tier]}`}>
        🔥
      </span>
      <span aria-hidden className="font-display text-4xl font-bold tabular-nums text-zar-bright sm:text-5xl">
        {days}
      </span>
    </div>
  );
}

/** 7 nuqta (kun-6 … bugun): ikkalasi ham faol bo'lgan kunlar. */
function PairWeek({ week, label }: { week: boolean[]; label: (n: number) => string }) {
  const days = week.length === 7 ? week : [false, false, false, false, false, false, false];
  const count = days.filter(Boolean).length;
  return (
    <div role="img" aria-label={label(count)} className="flex items-center gap-2">
      {days.map((on, i) => (
        <span
          key={i}
          aria-hidden
          data-testid="pair-week-dot"
          data-active={on ? "true" : "false"}
          className={`h-3.5 w-3.5 rounded-full border ${
            on ? "border-zar-bright bg-zar" : i === 6 ? "border-zar/70 bg-transparent" : "border-steel-2 bg-obsidian/50"
          }`}
        />
      ))}
    </div>
  );
}

/** Asosiy karta: /sinfim (`full`) va profil (`profile`). Sinfda bo'lmasa — hech narsa chizilmaydi. */
export default function PairStreakCard({
  variant = "full",
  inClass,
}: {
  variant?: "full" | "profile";
  inClass?: boolean;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const known = inClass !== undefined;
  const klass = useMyClass(!known);
  const member = known ? Boolean(inClass) : klass.inClass;
  const { data } = usePairStreak(member);
  const { busy, error, toast, run, dropToast } = usePairAction(t);
  const headingId = useId();
  const nudgedId = useId();
  const rootRef = useRef<HTMLElement | null>(null);
  const scrolled = useRef(false);
  const [confirming, setConfirming] = useState(false);
  const noRef = useRef<HTMLButtonElement | null>(null);
  const endRef = useRef<HTMLButtonElement | null>(null);
  const confirmWasOpen = useRef(false);

  const ready = member && data !== undefined && data.status !== "NO_CLASS";

  /* Qo'ng'iroqchadagi havola: ma'lumot kelgach karta bir marta ko'rinishga suriladi. */
  useEffect(() => {
    if (!ready || scrolled.current) return;
    scrolled.current = true;
    if (typeof window === "undefined" || window.location.hash !== `#${ANCHOR}`) return;
    rootRef.current?.scrollIntoView?.({ block: "start", behavior: lite ? "auto" : "smooth" });
  }, [ready, lite]);

  /* Tasdiq ochilganda fokus «Yo'q» ga; yopilganda — «Juftni uzish» ga qaytadi. */
  useEffect(() => {
    if (confirming) {
      confirmWasOpen.current = true;
      noRef.current?.focus();
    } else if (confirmWasOpen.current) {
      confirmWasOpen.current = false;
      endRef.current?.focus();
    }
  }, [confirming]);

  if (!ready || !data) return null;

  const phase = pairPhase(data);
  const name = (n: string | null | undefined) => partnerName(n, lang);
  const full = variant === "full";

  const header = (
    <div>
      <p className="flex items-center gap-2 font-display text-[10px] font-semibold uppercase tracking-[0.34em] text-zar/90">
        <Star className="h-3 w-3" />
        {t.overline}
      </p>
      <h2 id={headingId} className="mt-2 font-display text-lg font-bold uppercase tracking-[0.05em] text-marble">
        {t.title}
      </h2>
    </div>
  );

  let body: ReactNode;
  if (data.status === "ACTIVE" && data.partner) {
    const partner = name(data.partner.displayName);
    const key = phase as keyof T["phase"];
    body = (
      <>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Flame days={data.streakDays} lite={lite} label={t.streakAria(data.streakDays)} />
          <div className="min-w-[10rem] flex-1">
            <p className="text-sm font-semibold text-parchment sm:text-base">
              {data.partner.rankEmoji && (
                <span aria-hidden className="mr-1.5">
                  {data.partner.rankEmoji}
                </span>
              )}
              {t.partnerLabel(partner)}
            </p>
            <p className="mt-1 text-[11px] font-semibold tracking-[0.06em] text-dust">{t.best(data.bestDays)}</p>
          </div>
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-3">
          {[
            { who: t.me, done: data.meToday },
            { who: partner, done: data.partnerToday },
          ].map((row, i) => (
            <li
              key={i}
              data-testid="pair-today"
              className={`rounded-sm border px-3 py-2.5 ${row.done ? "border-zar/50 bg-zar/10" : "border-steel-2/70 bg-obsidian/40"}`}
            >
              <p className="truncate text-sm font-semibold text-parchment">{row.who}</p>
              <p className={`mt-0.5 text-xs font-semibold ${row.done ? "text-zar-bright" : "text-dust"}`}>
                {row.done ? t.doneToday : t.notYet}
              </p>
            </li>
          ))}
        </ul>

        <div className="mt-4">
          <PairWeek week={data.week} label={t.weekAria} />
        </div>

        <p aria-live="polite" className="mt-4 text-sm text-parchment">
          {t.phase[key]?.(partner)}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {!data.partnerToday && (
            <Button
              variant="zar"
              size="sm"
              className={TAP}
              aria-label={t.nudgeAria(partner)}
              aria-describedby={data.nudgedToday ? nudgedId : undefined}
              disabled={!data.canNudge || busy}
              onClick={() => void run("nudge", nudgePair, t.nudgeToast)}
            >
              <span aria-hidden>👋</span>
              {t.nudge}
            </Button>
          )}
          {full && !confirming && (
            <Button
              ref={endRef}
              variant="ghost"
              size="sm"
              className={TAP}
              disabled={busy}
              onClick={() => setConfirming(true)}
            >
              {t.end}
            </Button>
          )}
        </div>
        {!data.partnerToday && data.nudgedToday && (
          <p id={nudgedId} className="mt-2 text-xs font-semibold text-dust">
            {t.nudged}
          </p>
        )}
        {full && confirming && (
          <div className="mt-4 rounded-sm border border-qon/40 bg-qon/10 px-4 py-3">
            <p className="text-sm text-parchment">{t.endAsk}</p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button
                variant="qon"
                size="sm"
                className={TAP}
                disabled={busy}
                onClick={async () => {
                  const ok = await run("end", endPair);
                  if (ok) {
                    confirmWasOpen.current = false;
                    setConfirming(false);
                  }
                }}
              >
                {t.endYes}
              </Button>
              <Button ref={noRef} variant="ghost" size="sm" className={TAP} disabled={busy} onClick={() => setConfirming(false)}>
                {t.endNo}
              </Button>
            </div>
          </div>
        )}
      </>
    );
  } else if (!full) {
    body = <ProfileNone data={data} t={t} name={name} busy={busy} run={run} />;
  } else {
    body = <FullNone data={data} t={t} name={name} busy={busy} run={run} />;
  }

  return (
    <section
      ref={rootRef}
      id={ANCHOR}
      aria-labelledby={headingId}
      data-testid="pair-streak-card"
      className={`scroll-mt-24 ${full ? "mt-6" : ""}`}
    >
      <Panel corners className="p-6 sm:p-7">
        {header}
        {body}
        <ErrorLine error={error} />
      </Panel>
      <PairToast message={toast} onDone={dropToast} />
    </section>
  );
}

type NoneProps = {
  data: PairState;
  t: T;
  name: (n: string | null | undefined) => string;
  busy: boolean;
  run: (kind: PairAction, action: () => Promise<unknown>, success?: string) => Promise<boolean>;
};

/** Kiruvchi taklif qatori: «Qabul qilish» va «Rad etish». */
function IncomingRow({ invite, t, name, busy, run }: Omit<NoneProps, "data"> & { invite: PairInvite }) {
  const who = name(invite.displayName);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-sm border border-zar/40 bg-zar/[0.07] px-4 py-3">
      <p className="min-w-[10rem] flex-1 text-sm font-semibold text-parchment">
        {invite.rankEmoji && (
          <span aria-hidden className="mr-1.5">
            {invite.rankEmoji}
          </span>
        )}
        {t.invitedBy(who)}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="zar"
          size="sm"
          className={TAP}
          aria-label={t.acceptAria(who)}
          disabled={busy}
          onClick={() => void run("respond", () => acceptPair(invite.id))}
        >
          {t.accept}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={TAP}
          aria-label={t.declineAria(who)}
          disabled={busy}
          onClick={() => void run("respond", () => declinePair(invite.id))}
        >
          {t.decline}
        </Button>
      </div>
    </li>
  );
}

/** /sinfim: kiruvchi takliflar, chiquvchi taklif yoki sinfdosh tanlash. */
function FullNone({ data, t, name, busy, run }: NoneProps) {
  const many = data.candidates.length > 8;
  return (
    <>
      {data.incoming.length > 0 && (
        <ul aria-label={t.incomingLabel} className="mt-5 space-y-3">
          {data.incoming.map((invite) => (
            <IncomingRow key={invite.id} invite={invite} t={t} name={name} busy={busy} run={run} />
          ))}
        </ul>
      )}
      {data.outgoing ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3">
          <p className="min-w-[10rem] flex-1 text-sm text-parchment">{t.outgoing(name(data.outgoing.displayName))}</p>
          <Button
            variant="ghost"
            size="sm"
            className={TAP}
            disabled={busy}
            onClick={() => {
              const id = data.outgoing?.id;
              if (id != null) void run("respond", () => cancelPair(id));
            }}
          >
            {t.cancelInvite}
          </Button>
        </div>
      ) : (
        <div className="mt-5">
          <p className="text-sm text-dust">{t.pickHint}</p>
          <h3 className="mt-4 font-display text-xs font-semibold uppercase tracking-[0.2em] text-zar/90">
            {t.pickTitle}
          </h3>
          {data.candidates.length === 0 ? (
            <p className="mt-3 text-sm text-dust">{t.empty}</p>
          ) : (
            <ul
              data-testid="pair-candidates"
              className={`mt-3 divide-y divide-steel-2/50 ${many ? "max-h-80 overflow-y-auto pr-1" : ""}`}
            >
              {data.candidates.map((c) => {
                const who = name(c.displayName);
                return (
                  <li key={c.profileId} className="flex min-h-[44px] items-center gap-3 py-1.5">
                    <span aria-hidden className="w-6 shrink-0 text-center">
                      {c.rankEmoji}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-parchment">{who}</span>
                    <Button
                      variant="steel"
                      size="sm"
                      className={`${TAP} shrink-0`}
                      aria-label={t.inviteAria(who)}
                      disabled={busy}
                      onClick={() => void run("invite", () => invitePair(c.profileId))}
                    >
                      {t.invite}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </>
  );
}

/** Profil: birinchi kiruvchi taklif, chiquvchi taklif holati yoki /sinfim ga havola. */
function ProfileNone({ data, t, name, busy, run }: NoneProps) {
  const first = data.incoming[0];
  if (first) {
    return (
      <ul aria-label={t.incomingLabel} className="mt-5">
        <IncomingRow invite={first} t={t} name={name} busy={busy} run={run} />
      </ul>
    );
  }
  if (data.outgoing) {
    return <p className="mt-4 text-sm text-parchment">{t.outgoing(name(data.outgoing.displayName))}</p>;
  }
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
      <p className="min-w-[10rem] flex-1 text-sm text-dust">{t.teaser}</p>
      <ButtonLink href={`/sinfim#${ANCHOR}`} variant="steel" size="sm" className={TAP}>
        {t.teaserGo}
      </ButtonLink>
    </div>
  );
}

/**
 * «Bugun» blokidagi qator: faqat faol juftlikda chiziladi (aks holda hech narsa).
 * Sherik bugun hali shug'ullanmagan bo'lsa — «Turtki», bo'lmasa — kartaga havola.
 */
export function PairStreakLine() {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const { data } = usePairStreak();
  const { busy, error, toast, run, dropToast } = usePairAction(t);

  if (!data || data.status !== "ACTIVE" || !data.partner) return null;
  const partner = partnerName(data.partner.displayName, lang);
  const key = pairPhase(data) as keyof T["phaseShort"];
  const showNudge = !data.partnerToday && !data.nudgedToday;

  return (
    <div
      data-testid="pair-streak-row"
      className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-sm border border-dashed border-zar/25 bg-obsidian/25 px-4 py-3"
    >
      <span aria-hidden className={`${lite ? "" : "tt-flame"} text-2xl`}>
        🔥
      </span>
      <div className="min-w-[10rem] flex-1">
        <p className="text-sm font-semibold text-parchment sm:text-base">{t.lineTitle(data.streakDays)}</p>
        <p className="mt-0.5 text-[11px] font-semibold tracking-[0.06em] text-dust">
          {t.phaseShort[key]?.(partner)}
        </p>
        {error && (
          <p role="alert" className="mt-1 text-xs text-[#e0a094]">
            {error}
          </p>
        )}
      </div>
      {showNudge ? (
        <Button
          variant="zar"
          size="sm"
          className={`${TAP} shrink-0`}
          aria-label={t.nudgeAria(partner)}
          disabled={!data.canNudge || busy}
          onClick={() => void run("nudge", nudgePair, t.nudgeToast)}
        >
          <span aria-hidden>👋</span>
          {t.nudge}
        </Button>
      ) : (
        <ButtonLink
          href={`/sinfim#${ANCHOR}`}
          variant="steel"
          size="sm"
          className={`${TAP} shrink-0`}
          aria-label={t.openAria}
        >
          {t.open}
        </ButtonLink>
      )}
      <PairToast message={toast} onDone={dropToast} />
    </div>
  );
}
