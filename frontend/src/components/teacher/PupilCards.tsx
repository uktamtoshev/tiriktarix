"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import CharacterLazy from "@/components/art/CharacterLazy";
import MascotImage from "@/components/mascots/MascotImage";
import type { Avatar } from "@/components/ui/AvatarFigure";
import { isMascot } from "@/lib/mascots";
import { AdminButton, Empty } from "@/components/admin/ui";
import BottomSheet from "@/components/ui/BottomSheet";
import { ClassPupil, inLang, isIdle, Period, PERIOD_LABEL, PERIODS, resetPupilPassword, ruPlural, xpFor } from "@/lib/teacher";
import { useLang, useT } from "@/lib/lang";

/**
 * Bola rasmi (maskot yoki qahramon). ui/AvatarFigure bilan bir xil qoida, lekin qahramon
 * figurasi ALOHIDA JS bo'lagidan yuklanadi (B44): sinf sahifasi birinchi yuklanishda og'ir
 * SVG lug'atini kutmasin.
 */
function PupilAvatar({
  avatar,
  size,
  crop = "full",
  mascotSize,
}: {
  avatar: Avatar | null | undefined;
  size: number;
  crop?: "full" | "head";
  mascotSize: number;
}) {
  if (isMascot(avatar?.mascot)) return <MascotImage code={avatar?.mascot} size={mascotSize} />;
  return (
    <CharacterLazy
      gender={avatar?.gender}
      archetype={avatar?.archetype}
      equipped={avatar?.equipped ?? {}}
      size={size}
      crop={crop}
    />
  );
}

const TXT = {
  uz: {
    badgeLabel: "Doiradagi ochko:",
    totalXp: "jami XP",
    quizXp: "sinovlardan olingan XP",
    random: "🎲 Tasodifiy o'quvchi",
    notFound: "Bunday ism topilmadi.",
    wholeClass: "Butun sinf",
    pupilsN: (n: number) => `${n} o'quvchi`,
    levelOf: (n: number) => `${n}-daraja`,
    quietWeek: "Bu hafta jim",
    weekLine: (s: number, q: number, c: number) => `🔥 ${s} · ${q} test · ${c} suhbat`,
    note: "Kartochka ustiga bosing — batafsil sahifa. Kulrang doira va xira qahramon — bola bu hafta hech narsa qilmagan.",
    award: "Maqtash",
    awardAria: (name: string) => `Maqtash: ${name}`,
    awardedToday: "Bugun maqtalgan",
    open: "Batafsil sahifa",
    reset: "Parolni tiklash",
    confirmReset: (name: string) => `${name} uchun yangi parol yaratilsinmi? Eski parol ishlamay qoladi.`,
    newPassword: "Yangi parol",
    resetFailed: "Parol tiklanmadi — internetni tekshirib, qayta urining.",
    qr: "Kirish sahifasi uchun QR kod",
    close: "Yopish",
  },
  ru: {
    badgeLabel: "Очки в кружке:",
    totalXp: "общий XP",
    quizXp: "XP из тестов",
    random: "🎲 Случайный ученик",
    notFound: "Такое имя не найдено.",
    wholeClass: "Весь класс",
    pupilsN: (n: number) => `${n} ${ruPlural(n, "ученик", "ученика", "учеников")}`,
    levelOf: (n: number) => `${n}-й уровень`,
    quietWeek: "На этой неделе тихо",
    weekLine: (s: number, q: number, c: number) => `🔥 ${s} · ${q} ${ruPlural(q, "тест", "теста", "тестов")} · ${c} ${ruPlural(c, "беседа", "беседы", "бесед")}`,
    note: "Нажмите на карточку — подробная страница. Серый кружок и бледный герой — ребёнок на этой неделе ничего не делал.",
    award: "Похвалить",
    awardAria: (name: string) => `Похвалить: ${name}`,
    awardedToday: "Сегодня уже хвалили",
    open: "Подробная страница",
    reset: "Сбросить пароль",
    confirmReset: (name: string) => `Создать новый пароль для ${name}? Старый перестанет работать.`,
    newPassword: "Новый пароль",
    resetFailed: "Пароль не сброшен — проверьте интернет и попробуйте ещё раз.",
    qr: "QR-код страницы входа",
    close: "Закрыть",
  },
  en: {
    open: "Details page",
    reset: "Reset password",
    confirmReset: (name: string) => `Create a new password for ${name}? The old one will stop working.`,
    newPassword: "New password",
    resetFailed: "Password was not reset — check your connection and try again.",
    qr: "QR code for the sign-in page",
    close: "Close",
    badgeLabel: "Points in the circle:",
    totalXp: "total XP",
    quizXp: "XP from quizzes",
    random: "🎲 Random pupil",
    notFound: "No such name found.",
    wholeClass: "Whole class",
    pupilsN: (n: number) => `${n} ${n === 1 ? "pupil" : "pupils"}`,
    levelOf: (n: number) => `Level ${n}`,
    quietWeek: "A quiet week",
    weekLine: (s: number, q: number, c: number) => `🔥 ${s} · ${q} ${q === 1 ? "quiz" : "quizzes"} · ${c} ${c === 1 ? "chat" : "chats"}`,
    note: "Tap a card for the detail page. A grey circle and a pale hero mean the child did nothing this week.",
    award: "Praise",
    awardAria: (name: string) => `Praise: ${name}`,
    awardedToday: "Already praised today",
  },
};

/** Haqiqiy ism yoki taxallus — kartochkada qisqa, qavssiz. */
function shortName(p: ClassPupil): string {
  const real = [p.firstName, p.lastName].filter(Boolean).join(" ");
  return real || p.displayName?.trim() || `#${p.profileId}`;
}

/** Yuqori o'ng burchakdagi ochko doirasi — ClassDojo dagi yashil «badge» kabi. */
function Badge({ value, muted }: { value: number; muted?: boolean }) {
  return (
    <span
      className={`absolute -right-3 -top-3 grid h-11 min-w-11 place-items-center rounded-full border-4 border-obsidian px-2 font-display text-base font-bold shadow-[0_6px_16px_-6px_rgba(0,0,0,0.8)] ${
        muted ? "bg-steel-2 text-dust" : "bg-[linear-gradient(180deg,#5dd9b6,#22a583)] text-obsidian"
      }`}
    >
      {value}
    </span>
  );
}

/**
 * Sinf — kartochkalar bilan (ClassDojo «Classroom» ekrani uslubi): har bir
 * bolaning qahramoni, ismi va davr ochkosi burchakdagi doirada; birinchi
 * kartochka — butun sinf. O'qituvchi bolani yuzidan (qahramonidan) taniydi,
 * jadvaldagi qatorlar orasidan ismini qidirmaydi.
 *
 * «Tasodifiy» — doskaga chaqirish uchun: bitta kartochka yonadi.
 */
export default function PupilCards({
  pupils,
  period,
  onPeriod,
  onAward,
  classId,
}: {
  pupils: ClassPupil[];
  period: Period;
  onPeriod: (p: Period) => void;
  /** Maqtov varag'ini shu bola uchun ochadi (B30); berilmasa tugma chizilmaydi. */
  onAward?: (p: ClassPupil) => void;
  /** Berilsa, telefondagi varaqda «Parolni tiklash» chiqadi (M11.5). */
  classId?: number | string;
}) {
  const t = useT(TXT);
  const periodLabel = useT(PERIOD_LABEL);
  const { lang } = useLang();
  const [picked, setPicked] = useState<number | null>(null);
  /** Telefonda (M11.5) kartochka bosilganda — sahifaga o'tish o'rniga amallar varag'i. */
  const [sheet, setSheet] = useState<ClassPupil | null>(null);
  const [newPw, setNewPw] = useState<string | null>(null);
  const [loginQr, setLoginQr] = useState<string | null>(null);
  // Parol tiklangach — kirish sahifasi QR kodi (LoginCards dagi kabi `qrcode`, kerak bo'lgandagina yuklanadi)
  useEffect(() => {
    if (!newPw || loginQr) return;
    let cancelled = false;
    import("qrcode")
      .then((m) => m.toDataURL(`${window.location.origin}/kirish`, { margin: 0, width: 220, errorCorrectionLevel: "M" }))
      .then((url) => {
        if (!cancelled) setLoginQr(url);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [newPw, loginQr]);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState(false);
  const openSheet = (p: ClassPupil) => {
    setSheet(p);
    setNewPw(null);
    setPwError(false);
  };
  const resetPw = async (p: ClassPupil) => {
    if (classId === undefined || pwBusy) return;
    if (!window.confirm(t.confirmReset(shortName(p)))) return;
    setPwBusy(true);
    setPwError(false);
    try {
      const c = await resetPupilPassword(classId, p.profileId);
      setNewPw(c.password);
    } catch {
      setPwError(true);
    } finally {
      setPwBusy(false);
    }
  };
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const pickRandom = () => {
    if (pupils.length === 0) return;
    const next = pupils[Math.floor(Math.random() * pupils.length)].profileId;
    setPicked(next);
    document.getElementById(`pupil-card-${next}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPicked(null), 6000);
  };

  const total = pupils.reduce((n, p) => n + xpFor(p, period), 0);
  const heads = pupils.slice(0, 4);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-dust">{t.badgeLabel}</span>
        {PERIODS.map((p) => (
          <AdminButton key={p} size="sm" variant={period === p ? "zar" : undefined} onClick={() => onPeriod(p)} aria-pressed={period === p}>
            {periodLabel[p]}
          </AdminButton>
        ))}
        <span className="text-[11px] text-dust">{period === "ALL" ? t.totalXp : t.quizXp}</span>
        <AdminButton size="sm" className="ml-auto" onClick={pickRandom} disabled={pupils.length === 0}>
          {t.random}
        </AdminButton>
      </div>

      {pupils.length === 0 ? (
        <Empty>{t.notFound}</Empty>
      ) : (
        <ul className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <li className="relative rounded-md border border-zar/30 bg-[linear-gradient(180deg,rgba(200,162,71,0.14),rgba(200,162,71,0.04))] p-4">
            <Badge value={total} />
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-end justify-center -space-x-5">
                {heads.map((p) => (
                  <span key={p.profileId} className="grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-zar/40 bg-steel/70">
                    <PupilAvatar avatar={p.avatar} size={40} crop="head" mascotSize={34} />
                  </span>
                ))}
              </div>
              <div>
                <p className="font-display text-sm font-bold uppercase tracking-[0.08em] text-zar-bright">{t.wholeClass}</p>
                <p className="mt-1 text-[11px] text-dust">{t.pupilsN(pupils.length)}</p>
              </div>
            </div>
          </li>

          {pupils.map((p) => {
            const off = isIdle(p);
            const lit = picked === p.profileId;
            return (
              <li
                key={p.profileId}
                id={`pupil-card-${p.profileId}`}
                className={`relative rounded-md border bg-steel/40 p-4 transition ${
                  lit
                    ? "scale-[1.03] border-zar-bright shadow-[0_0_0_4px_rgba(243,217,139,0.25),0_18px_40px_-20px_rgba(243,217,139,0.7)]"
                    : "border-zar/20 hover:border-zar/50"
                }`}
              >
                <Badge value={xpFor(p, period)} muted={off && xpFor(p, period) === 0} />
                <Link
                  href={`/oqituvchi/oquvchi/${p.profileId}`}
                  onClick={(e) => {
                    // Telefon: avval amallar varag'i (batafsil, maqtash, parol) — 1–2 tap
                    if (window.matchMedia?.("(max-width: 639px)").matches) {
                      e.preventDefault();
                      openSheet(p);
                    }
                  }}
                  className={`flex items-center gap-4 ${onAward ? "pr-12" : ""}`}
                >
                  <span className={`grid h-20 w-20 shrink-0 place-items-center overflow-hidden ${off ? "opacity-60 grayscale-[0.4]" : ""}`}>
                    <PupilAvatar avatar={p.avatar} size={80} mascotSize={76} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-marble">{shortName(p)}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-dust">
                      {t.levelOf(p.level)} · {inLang(p.rankRu, p.rankUz, lang)}
                    </span>
                    <span className={`mt-1 block text-[11px] ${off ? "text-[#e8a99f]" : "text-dust"}`}>
                      {off ? t.quietWeek : t.weekLine(p.streakDays, p.quizzesWeek, p.chatsWeek)}
                    </span>
                  </span>
                </Link>
                {onAward && (
                  <button
                    type="button"
                    onClick={() => onAward(p)}
                    title={p.awardedToday ? t.awardedToday : t.award}
                    aria-label={`${t.awardAria(shortName(p))}${p.awardedToday ? ` — ${t.awardedToday}` : ""}`}
                    data-testid={`award-${p.profileId}`}
                    className={`absolute bottom-2 right-2 grid h-11 w-11 place-items-center rounded-full border text-xl transition ${
                      p.awardedToday
                        ? "border-feruza/50 bg-feruza/12 hover:border-feruza"
                        : "border-zar/40 bg-steel/70 hover:border-zar hover:bg-zar/15"
                    }`}
                  >
                    <span aria-hidden>🌟</span>
                    {p.awardedToday && (
                      <span
                        aria-hidden
                        className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-feruza text-[11px] font-bold leading-none text-obsidian"
                      >
                        ✓
                      </span>
                    )}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-[11px] text-dust">{t.note}</p>

      <BottomSheet open={sheet !== null} onClose={() => setSheet(null)} title={sheet ? shortName(sheet) : ""} closeLabel={t.close}>
        {sheet && (
          <div className="space-y-4" data-testid="pupil-sheet">
            <div className="flex items-center gap-4">
              <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden">
                <PupilAvatar avatar={sheet.avatar} size={80} mascotSize={76} />
              </span>
              <span className="min-w-0 text-sm">
                <span className="block text-dust">
                  {t.levelOf(sheet.level)} · {inLang(sheet.rankRu, sheet.rankUz, lang)}
                </span>
                <span className={`mt-1 block ${isIdle(sheet) ? "text-[#e8a99f]" : "text-dust"}`}>
                  {isIdle(sheet) ? t.quietWeek : t.weekLine(sheet.streakDays, sheet.quizzesWeek, sheet.chatsWeek)}
                </span>
              </span>
            </div>
            <div className="grid gap-2">
              <Link
                href={`/oqituvchi/oquvchi/${sheet.profileId}`}
                className="flex min-h-12 items-center justify-center rounded-sm border border-zar/50 bg-zar/12 text-sm font-semibold text-zar-bright"
              >
                {t.open}
              </Link>
              {onAward && (
                <button
                  type="button"
                  onClick={() => {
                    const p = sheet;
                    setSheet(null);
                    onAward(p);
                  }}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-sm border border-steel-2 bg-steel/50 text-sm font-semibold text-parchment"
                >
                  <span aria-hidden>🌟</span> {sheet.awardedToday ? `${t.award} · ${t.awardedToday}` : t.award}
                </button>
              )}
              {classId !== undefined && (
                <button
                  type="button"
                  disabled={pwBusy}
                  onClick={() => resetPw(sheet)}
                  className="min-h-12 rounded-sm border border-steel-2 bg-steel/50 text-sm font-semibold text-parchment disabled:opacity-50"
                >
                  {t.reset}
                </button>
              )}
            </div>
            {newPw && (
              <div className="rounded-sm border border-zar/40 bg-zar/10 p-3 text-center text-sm text-dust" role="status">
                <p>
                  {t.newPassword}:{" "}
                  <code className="font-mono text-lg font-bold text-zar-bright">{newPw}</code>
                </p>
                {loginQr && (
                  // QR — kirish sahifasi: o'quvchi telefon kamerasi bilan ochib, yangi parolni kiritadi
                  // eslint-disable-next-line @next/next/no-img-element -- data: URL, optimallashtirish kerak emas
                  <img src={loginQr} alt={t.qr} width={132} height={132} className="mx-auto mt-3 rounded-sm bg-white p-2" />
                )}
              </div>
            )}
            {pwError && (
              <p role="alert" className="text-sm text-[#e8a99f]">
                {t.resetFailed}
              </p>
            )}
          </div>
        )}
      </BottomSheet>
    </div>
  );
}
