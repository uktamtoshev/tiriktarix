"use client";

import { useEffect, useRef, useState } from "react";
import { AdminButton, Notice } from "@/components/admin/ui";
import { AWARD_SKILLS, AWARD_TEXT_MAX, AwardResult, AwardSkillCode, awardPupils, errorText, ruPlural } from "@/lib/teacher";
import { Texts, useLang, useT } from "@/lib/lang";

/** Natija ko'rinib turadigan vaqt — shundan keyin varaq o'zi yopiladi. */
export const AWARD_CLOSE_MS = 1500;

const TXT: Texts<{
  title: string;
  to: string;
  wholeClass: string;
  wholeClassN: (n: number) => string;
  onlyThis: (name: string) => string;
  pick: string;
  xp: (n: number) => string;
  noteLabel: string;
  notePlaceholder: string;
  send: string;
  sending: string;
  cancel: string;
  close: string;
  limit: string;
  sent: (awarded: number, skipped: number) => string;
  failed: string;
}> = {
  uz: {
    title: "Maqtov yuborish",
    to: "Kimga:",
    wholeClass: "Butun sinfga",
    wholeClassN: (n) => `Butun sinfga (${n})`,
    onlyThis: (name) => `Faqat ${name}`,
    pick: "Plitkani tanlang",
    xp: (n) => `+${n} XP`,
    noteLabel: "Ikki og'iz so'z (ixtiyoriy)",
    notePlaceholder: "Bola xatda shuni o'qiydi",
    send: "Yuborish",
    sending: "Yuborilmoqda…",
    cancel: "Bekor qilish",
    close: "Yopish",
    limit: "Bir bolaga kuniga bitta stiker.",
    sent: (a, s) => (s > 0 ? `${a} ta bolaga yuborildi, ${s} ta bugun allaqachon maqtalgan` : `${a} ta bolaga yuborildi`),
    failed: "Maqtov yuborilmadi. Qayta urinib ko'ring.",
  },
  ru: {
    title: "Отправить похвалу",
    to: "Кому:",
    wholeClass: "Всему классу",
    wholeClassN: (n) => `Всему классу (${n})`,
    onlyThis: (name) => `Только ${name}`,
    pick: "Выберите плитку",
    xp: (n) => `+${n} XP`,
    noteLabel: "Пару слов (необязательно)",
    notePlaceholder: "Ребёнок прочитает это в письме",
    send: "Отправить",
    sending: "Отправляем…",
    cancel: "Отмена",
    close: "Закрыть",
    limit: "Один стикер в день на ученика.",
    sent: (a, s) => (s > 0 ? `Отправлено: ${a}. Пропущено (уже хвалили сегодня): ${s}` : `Отправлено: ${a}`),
    failed: "Не удалось отправить похвалу. Попробуйте ещё раз.",
  },
  en: {
    title: "Send praise",
    to: "To:",
    wholeClass: "The whole class",
    wholeClassN: (n) => `The whole class (${n})`,
    onlyThis: (name) => `Only ${name}`,
    pick: "Pick a tile",
    xp: (n) => `+${n} XP`,
    noteLabel: "A few words (optional)",
    notePlaceholder: "The child will read this in the letter",
    send: "Send",
    sending: "Sending…",
    cancel: "Cancel",
    close: "Close",
    limit: "One sticker per day per pupil.",
    sent: (a, s) => (s > 0 ? `Sent: ${a}. Skipped (already praised today): ${s}` : `Sent: ${a}`),
    failed: "Could not send the praise. Please try again.",
  },
};

export type AwardTarget = { profileId: number; name: string };

/**
 * Maqtov varag'i (B30): pastdan chiqadigan panel — oltita plitka, ixtiyoriy ikki og'iz
 * so'z va «Yuborish». Bir bolaga ochilganda ham «Butun sinfga» tugmasi bor.
 *
 * <p>Yuborilgach natija qatori ko'rinadi ({@link AWARD_CLOSE_MS} dan keyin yopiladi);
 * {@code onDone} darrov chaqiriladi — sahifa ma'lumotni yangilab qo'ysin, varaq esa
 * o'chib ketmasin.
 */
export default function AwardSheet({
  classId,
  targets,
  classSize,
  onClose,
  onDone,
}: {
  classId: number | string;
  /** Aniq o'quvchilar yoki butun sinf. */
  targets: AwardTarget[] | "class";
  /** Butun sinfdagi bolalar soni — faqat yozuv uchun. */
  classSize?: number;
  onClose: () => void;
  onDone: (result: AwardResult) => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const [skill, setSkill] = useState<AwardSkillCode | null>(null);
  const [text, setText] = useState("");
  const [whole, setWhole] = useState(targets === "class");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AwardResult | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const single = targets !== "class" && !whole ? targets : null;
  const who = single
    ? single.length === 1
      ? single[0].name
      : `${single.length} ${lang === "ru" ? ruPlural(single.length, "ученик", "ученика", "учеников") : lang === "en" ? "pupils" : "o'quvchi"}`
    : classSize !== undefined
      ? t.wholeClassN(classSize)
      : t.wholeClass;

  /** Bo'sh tanlov butun sinfga ketmasin: server ham 400 beradi, bu yerda esa tugma yopiq. */
  const nobody = single !== null && single.length === 0;

  const send = async () => {
    if (!skill || busy || result || nobody) return;
    setBusy(true);
    setError(null);
    try {
      const ids = single ? single.map((x) => x.profileId) : null;
      const r = await awardPupils(classId, ids, skill, text);
      setResult(r);
      onDone(r);
      timer.current = window.setTimeout(() => onCloseRef.current(), AWARD_CLOSE_MS);
    } catch (e) {
      setError(errorText(e, t.failed, lang));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-obsidian/70"
      />
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tt-award-title"
        className="tt-steel-surface fixed inset-x-0 bottom-0 z-50 mx-auto max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-lg border-t border-zar/40 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 outline-none sm:px-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="tt-award-title" className="font-display text-lg font-bold uppercase tracking-[0.08em] text-marble">
              {t.title}
            </h2>
            <p className="mt-1 truncate text-sm text-dust">
              {t.to} <span className="font-semibold text-zar-bright" data-testid="award-who">{who}</span>
            </p>
          </div>
          {targets !== "class" && (
            <AdminButton
              size="sm"
              className="min-h-11 shrink-0"
              variant={whole ? "zar" : undefined}
              aria-pressed={whole}
              onClick={() => setWhole((v) => !v)}
              disabled={busy || !!result}
            >
              {whole && targets.length === 1 ? t.onlyThis(targets[0].name) : t.wholeClass}
            </AdminButton>
          )}
        </div>

        <div role="group" aria-label={t.pick} className="mt-4 grid grid-cols-3 gap-2">
          {AWARD_SKILLS.map((s) => {
            const on = skill === s.code;
            const title = s.title[lang] ?? s.title.uz;
            return (
              <button
                key={s.code}
                type="button"
                aria-pressed={on}
                disabled={busy || !!result}
                onClick={() => setSkill(s.code)}
                className={`flex min-h-[92px] flex-col items-center justify-center gap-1 rounded-md border px-1.5 py-2 text-center transition disabled:opacity-50 ${
                  on ? "border-zar bg-zar/15 shadow-[0_0_0_2px_rgba(200,162,71,0.35)]" : "border-steel-2 bg-steel/50 hover:border-zar/50"
                }`}
              >
                <span aria-hidden className="text-3xl leading-none">{s.emoji}</span>
                <span className="text-[12px] font-semibold leading-tight text-marble">{title}</span>
                <span className="text-[11px] font-bold text-feruza-bright">{t.xp(s.xp)}</span>
              </button>
            );
          })}
        </div>

        <label className="mt-4 block text-[11px] font-semibold uppercase tracking-[0.14em] text-dust" htmlFor="tt-award-note">
          {t.noteLabel}
        </label>
        <textarea
          id="tt-award-note"
          value={text}
          maxLength={AWARD_TEXT_MAX}
          rows={2}
          disabled={busy || !!result}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.notePlaceholder}
          className="mt-1 w-full resize-none rounded-sm border border-zar/25 bg-steel/70 px-3 py-2 text-sm text-parchment outline-none focus:border-zar/70"
        />
        <p className="mt-1 flex justify-between gap-3 text-[11px] text-dust">
          <span>{t.limit}</span>
          <span data-testid="award-count">{text.length} / {AWARD_TEXT_MAX}</span>
        </p>

        <div aria-live="polite" className="mt-3 empty:hidden">
          {error && <Notice>{error}</Notice>}
          {result && <Notice tone="ok">{t.sent(result.awarded, result.skipped)}</Notice>}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <AdminButton variant="zar" className="min-h-11 flex-1" disabled={!skill || busy || !!result || nobody} onClick={send}>
            {busy && !result ? t.sending : t.send}
          </AdminButton>
          <AdminButton className="min-h-11" onClick={onClose}>
            {result ? t.close : t.cancel}
          </AdminButton>
        </div>
      </div>
    </div>
  );
}
