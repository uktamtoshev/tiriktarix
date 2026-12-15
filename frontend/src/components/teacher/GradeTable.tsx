"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLang, useT } from "@/lib/lang";
import {
  DEFAULT_THRESHOLDS, Grade, GradeRow, gradeFor, gradesCsv, gradesTsv, isTransferred, loadThresholds, markTransferred,
  saveThresholds, Thresholds, validThresholds,
} from "@/lib/grades";
import { AdminButton, AdminCard, Empty, Pill } from "@/components/admin/ui";

const TXT = {
  uz: {
    title: "Jurnal uchun",
    head: ["Ism", "Ball", "Baho"],
    copy: "Nusxalash jadval",
    copied: "Nusxalandi — Kundalik yoki Excel ga qo'ying",
    csv: "CSV",
    print: "Chop etish",
    transferred: "Tekshirildi — jurnalga ko'chirildi",
    transferredPill: "Jurnalga ko'chirilgan ✔",
    thresholds: "Baho chegaralari",
    reset: "Standart",
    saved: "saqlandi",
    notDone: "bajarmagan",
    invalid: "Chegaralar kamayib borishi kerak",
    empty: "O'quvchilar yo'q.",
    localNote: "Chegaralar va «tekshirildi» belgisi shu brauzerda saqlanadi.",
    legend: (th: Thresholds) =>
      `Baho: ≥${th.five} → 5, ${th.four}–${th.five - 1} → 4, ${th.three}–${th.four - 1} → 3, <${th.three} → 2, bajarmagan — bo'sh`,
    gradeLabel: (g: Grade | null) => (g === null ? "Baho yo'q" : `Baho ${g}`),
  },
  ru: {
    title: "Для журнала",
    head: ["Имя", "Балл", "Оценка"],
    copy: "Копировать таблицу",
    copied: "Скопировано — вставьте в Kundalik или Excel",
    csv: "CSV",
    print: "Печать",
    transferred: "Проверено — перенесено в журнал",
    transferredPill: "Перенесено ✔",
    thresholds: "Пороги оценок",
    reset: "По умолчанию",
    saved: "сохранено",
    notDone: "не делал",
    invalid: "Пороги должны убывать",
    empty: "Учеников нет.",
    localNote: "Пороги и отметка «проверено» хранятся в этом браузере.",
    legend: (th: Thresholds) =>
      `Оценка: ≥${th.five} → 5, ${th.four}–${th.five - 1} → 4, ${th.three}–${th.four - 1} → 3, <${th.three} → 2, не делал — пусто`,
    gradeLabel: (g: Grade | null) => (g === null ? "Нет оценки" : `Оценка ${g}`),
  },
  en: {
    title: "For the register",
    head: ["Name", "Score", "Grade"],
    copy: "Copy the table",
    copied: "Copied — paste into Kundalik or Excel",
    csv: "CSV",
    print: "Print",
    transferred: "Checked — transferred to the register",
    transferredPill: "Transferred ✔",
    thresholds: "Grade thresholds",
    reset: "Default",
    saved: "saved",
    notDone: "did not take it",
    invalid: "Thresholds must descend",
    empty: "No pupils.",
    localNote: "The thresholds and the \"checked\" mark are stored in this browser.",
    legend: (th: Thresholds) =>
      `Grade: ≥${th.five} → 5, ${th.four}–${th.five - 1} → 4, ${th.three}–${th.four - 1} → 3, <${th.three} → 2, did not take it — empty`,
    gradeLabel: (g: Grade | null) => (g === null ? "No grade" : `Grade ${g}`),
  },
};

const TOUCH = "min-h-[44px]";
const INPUT =
  "min-h-[44px] w-16 rounded-sm border border-zar/25 bg-steel/70 px-2 py-1 text-center text-sm text-parchment outline-none focus:border-zar/70";

const GRADE_TONE: Record<Grade, "ok" | "info" | "dust" | "warn"> = { 5: "ok", 4: "info", 3: "dust", 2: "warn" };

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Bufer: avval zamonaviy API; bo'lmasa (http, eski brauzer) — yashirin textarea + execCommand. */
async function writeClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // quyidagi zaxira yo'l
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } catch {
    // baribir bajarilmadi — o'qituvchi CSV dan foydalanadi
  } finally {
    document.body.removeChild(ta);
  }
}

/**
 * Jurnal jadvali (B79): «Ism · Ball · Baho». Foizdan baho chegaralar bo'yicha
 * hisoblanadi (o'qituvchi o'zgartiradi, brauzerda saqlanadi). Bir bosishda
 * Kundalik/Excel ga qo'yiladigan TSV nusxa, CSV va chop etish. `transferKey`
 * bo'yicha «jurnalga ko'chirildi» belgisi — ikki marta ko'chirmaslik uchun.
 */
export default function GradeTable({
  rows,
  transferKey,
  title,
  onThresholds,
}: {
  rows: GradeRow[];
  transferKey: string;
  title: string;
  onThresholds?: (th: Thresholds) => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const [th, setTh] = useState<Thresholds>(() => loadThresholds());
  const [draft, setDraft] = useState<Record<keyof Thresholds, string>>(() => {
    const cur = loadThresholds();
    return { five: String(cur.five), four: String(cur.four), three: String(cur.three) };
  });
  const [invalid, setInvalid] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mark, setMark] = useState(() => ({ key: transferKey, on: isTransferred(transferKey) }));
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const flash = (set: (v: boolean) => void) => {
    set(true);
    timers.current.push(window.setTimeout(() => set(false), 3000));
  };

  // Chegara o'zgarsa baho qayta hisoblanadi — qatordagi tayyor baho emas, foizdan
  const graded = useMemo(() => rows.map((r) => ({ ...r, grade: gradeFor(r.pct, th) })), [rows, th]);
  const on = mark.key === transferKey ? mark.on : isTransferred(transferKey);

  const edit = (field: keyof Thresholds, value: string) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    const parsed: Thresholds = { five: Number(next.five), four: Number(next.four), three: Number(next.three) };
    const complete = [next.five, next.four, next.three].every((v) => v.trim() !== "");
    if (complete && validThresholds(parsed)) {
      saveThresholds(parsed);
      setTh(parsed);
      setInvalid(false);
      flash(setJustSaved);
      onThresholds?.(parsed);
    } else {
      setInvalid(true);
      setJustSaved(false);
    }
  };

  const resetThresholds = () => {
    saveThresholds(DEFAULT_THRESHOLDS);
    setTh({ ...DEFAULT_THRESHOLDS });
    setDraft({ five: String(DEFAULT_THRESHOLDS.five), four: String(DEFAULT_THRESHOLDS.four), three: String(DEFAULT_THRESHOLDS.three) });
    setInvalid(false);
    flash(setJustSaved);
    onThresholds?.({ ...DEFAULT_THRESHOLDS });
  };

  const copy = async () => {
    await writeClipboard(gradesTsv(graded, lang));
    flash(setCopied);
  };

  const exportCsv = () => {
    const blob = new Blob([gradesCsv(graded, lang)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.replace(/[^\p{L}\p{N}-]+/gu, "_")}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /** Faqat jadval — yangi oynada; popup bloklansa joriy sahifa chop etiladi (.tt-no-print yashiradi). */
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) {
      window.print();
      return;
    }
    // Yangi oyna bu sahifaga (window.opener) qaytib tegolmasin
    w.opener = null;
    const body = graded
      .map((r) => {
        const ball = r.score !== null && r.total !== null ? `${r.score}/${r.total}` : r.pct !== null ? `${r.pct}%` : "";
        return `<tr><td>${escapeHtml(r.name)}</td><td>${ball}</td><td>${r.grade ?? ""}</td></tr>`;
      })
      .join("");
    const date = new Date().toLocaleDateString(lang === "ru" ? "ru-RU" : lang === "en" ? "en-GB" : "uz-UZ");
    w.document.write(
      `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>` +
        `<style>body{font:14px/1.4 Arial,sans-serif;color:#000;background:#fff;margin:24px}h1{font-size:18px;margin:0 0 4px}` +
        `p{margin:0 0 12px;color:#444}table{border-collapse:collapse;width:100%}` +
        `td,th{border:1px solid #000;padding:4px 8px;text-align:left}</style></head><body>` +
        `<h1>${escapeHtml(title)}</h1><p>${date}</p><table><thead><tr>${t.head.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>` +
        `<tbody>${body}</tbody></table></body></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
  };

  const toggle = (checked: boolean) => {
    markTransferred(transferKey, checked);
    setMark({ key: transferKey, on: checked });
  };

  const fields: [keyof Thresholds, string][] = [["five", "5 ≥"], ["four", "4 ≥"], ["three", "3 ≥"]];

  return (
    <AdminCard
      title={
        <span className="inline-flex flex-wrap items-center gap-2">
          {title}
          {on && <Pill tone="ok">{t.transferredPill}</Pill>}
        </span>
      }
      action={
        <div className="tt-no-print flex flex-wrap items-center gap-2" role="group" aria-label={t.thresholds}>
          <span className="text-[11px] text-dust">{t.thresholds}</span>
          {fields.map(([field, label]) => (
            <label key={field} className="inline-flex items-center gap-1 text-[11px] text-dust">
              {label}
              <input
                type="number"
                min={0}
                max={100}
                inputMode="numeric"
                value={draft[field]}
                onChange={(e) => edit(field, e.target.value)}
                aria-label={`${t.thresholds}: ${label}`}
                aria-invalid={invalid}
                className={INPUT}
              />
            </label>
          ))}
          <AdminButton size="sm" className={TOUCH} onClick={resetThresholds}>{t.reset}</AdminButton>
          {justSaved && <Pill tone="ok">{t.saved}</Pill>}
        </div>
      }
    >
      <div className="space-y-4">
        {invalid && (
          <p role="alert" className="text-xs text-[#e8a99f]">{t.invalid}</p>
        )}

        {graded.length === 0 ? (
          <Empty>{t.empty}</Empty>
        ) : (
          <div className="tt-print-area relative overflow-x-auto">
            {/* Birinchi ustun (ism) yopishqoq (M11.4): telefonda aylantirganda ham ko'rinadi */}
            <table className="tt-rtable-scroll w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-zar/20 text-left">
                  {t.head.map((h) => (
                    <th key={h} className="whitespace-nowrap px-2 py-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-zar/80">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {graded.map((r) => (
                  <tr key={r.profileId} className="border-b border-steel-2/60 transition-colors hover:bg-steel/40">
                    <td className="px-2 py-2.5 font-semibold text-marble">{r.name}</td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-parchment">
                      {r.score !== null && r.total !== null ? `${r.score}/${r.total}` : r.pct !== null ? `${r.pct}%` : <span className="text-dust" title={t.notDone}>—</span>}
                    </td>
                    <td className="px-2 py-2.5">
                      {r.grade === null ? (
                        <span className="text-dust" aria-label={t.gradeLabel(null)}>—</span>
                      ) : (
                        <Pill tone={GRADE_TONE[r.grade]}>{r.grade}</Pill>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="text-[11px] text-dust">{t.legend(th)}</p>
        <p className="tt-no-print text-[11px] text-dust">{t.localNote}</p>

        <div className="tt-no-print flex flex-wrap items-center gap-2">
          <AdminButton variant="zar" className={TOUCH} onClick={copy} disabled={graded.length === 0}>{t.copy}</AdminButton>
          <AdminButton className={TOUCH} onClick={exportCsv} disabled={graded.length === 0}>{t.csv}</AdminButton>
          <AdminButton className={TOUCH} onClick={print} disabled={graded.length === 0}>{t.print}</AdminButton>
          {copied && <Pill tone="ok">{t.copied}</Pill>}
        </div>

        <label className="tt-no-print flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-parchment">
          <input
            type="checkbox"
            checked={on}
            onChange={(e) => toggle(e.target.checked)}
            className="h-5 w-5 accent-[#c8a247]"
          />
          {t.transferred}
        </label>
      </div>
    </AdminCard>
  );
}
