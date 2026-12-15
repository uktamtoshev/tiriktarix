"use client";

import { useState } from "react";
import { markAwardSeen, tellMascot, TeacherAwardView, thankAward } from "@/lib/api";
import { useLite } from "@/lib/lite";
import { Lang, Texts, useLang, useT } from "@/lib/lang";
import Button from "@/components/ui/Button";
import Panel from "@/components/ui/Panel";

const TXT: Texts<{
  sealed: string;
  tapToOpen: string;
  from: (name: string) => string;
  xp: (n: number) => string;
  thanks: string;
  thanked: string;
  mascot: string;
  seal: string;
  failed: string;
}> = {
  uz: {
    sealed: "Ustozdan xat 💌",
    tapToOpen: "Ochish uchun bos",
    from: (name) => `— ${name}`,
    xp: (n) => `+${n} XP`,
    thanks: "Rahmat",
    thanked: "Rahmat aytildi ✓",
    mascot: "Ustozing seni maqtadi! 🌟",
    seal: "Muhr",
    failed: "Ulanishda xato. Keyinroq qayta urinib ko'r.",
  },
  ru: {
    sealed: "Письмо от учителя 💌",
    tapToOpen: "Нажми, чтобы открыть",
    from: (name) => `— ${name}`,
    xp: (n) => `+${n} XP`,
    thanks: "Спасибо",
    thanked: "Ты сказал спасибо ✓",
    mascot: "Учитель тебя похвалил! 🌟",
    seal: "Печать",
    failed: "Нет связи. Попробуй чуть позже.",
  },
  en: {
    sealed: "A letter from the teacher 💌",
    tapToOpen: "Tap to open",
    from: (name) => `— ${name}`,
    xp: (n) => `+${n} XP`,
    thanks: "Thank you",
    thanked: "You said thank you ✓",
    mascot: "The teacher praised you! 🌟",
    seal: "Seal",
    failed: "No connection. Try a little later.",
  },
};

function dateOf(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "ru" ? "ru-RU" : lang === "en" ? "en-GB" : "uz-UZ", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Surg'uch muhr: xat ochilmaguncha ustida turadi. */
function WaxSeal({ label }: { label: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-[#7a5f1c] bg-[radial-gradient(circle_at_35%_30%,#f3d98b,#c8a247_60%,#8d6d20)] shadow-[0_4px_10px_-4px_rgba(0,0,0,0.6),inset_0_0_0_3px_rgba(122,95,28,0.35)]"
    >
      <svg viewBox="0 0 24 24" aria-hidden className="h-6 w-6 text-[#3a2f14]" fill="none" stroke="currentColor" strokeWidth="1.5">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 5.5 L13.8 10 L18 12 L13.8 14 L12 18.5 L10.2 14 L6 12 L10.2 10 Z" />
      </svg>
    </span>
  );
}

/**
 * O'qituvchidan «muhrlangan xat» (B30). Ochilmaguncha faqat «Ustozdan xat» va sana
 * ko'rinadi; bosilsa xat ochiladi (server ochilganini yozadi), maskot nishonlaydi.
 * Bola faqat bitta narsa qila oladi — «Rahmat» tugmasi. Kiritish maydoni yo'q: chat yo'q.
 *
 * <p>XP maqtov yuborilgan paytdayoq qo'shilgan; xat ochilganda «tirik-xp» hodisasi
 * sarlavhadagi ko'rsatkichni yangilaydi. Engil rejimda muhr bosish animatsiyasisiz.
 */
export default function AwardLetter({
  award,
  onChange,
}: {
  award: TeacherAwardView;
  /** Xat ochilganda yoki rahmat aytilganda yangilangan holat bilan. */
  onChange?: (next: TeacherAwardView) => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const [a, setA] = useState(award);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const update = (next: TeacherAwardView) => {
    setA(next);
    onChange?.(next);
  };

  const open = async () => {
    if (busy || a.seen) return;
    setBusy(true);
    setFailed(false);
    try {
      update(await markAwardSeen(a.id));
      tellMascot("celebrate", t.mascot);
      window.dispatchEvent(new Event("tirik-xp"));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const thank = async () => {
    if (busy || a.thanked) return;
    setBusy(true);
    setFailed(false);
    try {
      update(await thankAward(a.id));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const title = lang === "ru" && a.titleRu ? a.titleRu : a.titleUz;
  const date = dateOf(a.createdAt, lang);

  return (
    <Panel tone="parchment" className="p-4 sm:p-5">
      {!a.seen ? (
        <button
          type="button"
          onClick={open}
          disabled={busy}
          aria-label={`${t.sealed}${date ? ` — ${date}` : ""}. ${t.tapToOpen}`}
          data-testid="award-sealed"
          className="flex min-h-11 w-full items-center gap-4 text-left disabled:opacity-60"
        >
          <span className={lite ? "" : "tt-seal-stamp"}>
            <WaxSeal label={t.seal} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-bold text-[#3a2f14]">{t.sealed}</span>
            {date && <span className="mt-0.5 block text-xs text-[#5a4a22]">{date}</span>}
            <span className="mt-0.5 block text-xs font-semibold text-[#7a5f1c]">{t.tapToOpen}</span>
          </span>
        </button>
      ) : (
        <div data-testid="award-opened">
          <div className="flex items-start gap-3">
            <span aria-hidden className="text-4xl leading-none">{a.emoji}</span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-lg font-bold text-[#3a2f14]">{title}</h3>
              <p className="mt-0.5 text-xs text-[#5a4a22]">
                {date}
                {a.teacherName ? ` ${t.from(a.teacherName)}` : ""}
              </p>
            </div>
            <span className="shrink-0 rounded-sm border border-[#7a5f1c]/50 bg-[#7a5f1c]/10 px-2 py-1 font-display text-sm font-bold text-[#3a2f14]">
              {t.xp(a.xp)}
            </span>
          </div>
          {a.text && <p className="mt-3 break-words text-sm leading-relaxed text-[#2b2415]">{a.text}</p>}
          <div className="mt-4">
            <Button size="sm" className="min-h-11" onClick={thank} disabled={busy || a.thanked}>
              {a.thanked ? t.thanked : t.thanks}
            </Button>
          </div>
        </div>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-xs text-[#8a2f22]">
          {t.failed}
        </p>
      )}
    </Panel>
  );
}
