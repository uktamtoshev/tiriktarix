"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AdminButton } from "@/components/admin/ui";
import Toast from "@/components/ui/Toast";
import { copyText, inviteUrl } from "@/lib/classInvite";
import { Texts, useT } from "@/lib/lang";

const TXT: Texts<{
  copy: string;
  link: string;
  qr: string;
  codeShort: string;
  qrShort: string;
  copied: string;
  linkCopied: string;
  copyFailed: string;
  copyAria: string;
  qrAria: string;
  close: string;
  scan: string;
  qrFailed: string;
}> = {
  uz: {
    copy: "Nusxalash",
    link: "Havola",
    qr: "QR ko'rsatish",
    codeShort: "Kod",
    qrShort: "QR",
    copied: "Nusxalandi",
    linkCopied: "Havola nusxalandi",
    copyFailed: "Nusxalab bo'lmadi — qo'lda belgilab ko'chiring",
    copyAria: "Sinf kodini nusxalash",
    qrAria: "Sinf kodining QR ini ko'rsatish",
    close: "Yopish",
    scan: "Telefon kamerasi bilan skanerla yoki saytda kodni kirit",
    qrFailed: "QR chizilmadi — kodni doskaga yozing",
  },
  ru: {
    copy: "Копировать код",
    link: "Ссылка",
    qr: "Показать QR",
    codeShort: "Код",
    qrShort: "QR",
    copied: "Скопировано",
    linkCopied: "Ссылка скопирована",
    copyFailed: "Не удалось скопировать — выделите вручную",
    copyAria: "Копировать код класса",
    qrAria: "Показать QR-код класса",
    close: "Закрыть",
    scan: "Отсканируй камерой или введи код на сайте",
    qrFailed: "QR не нарисовался — запишите код на доске",
  },
  en: {
    copy: "Copy the code",
    link: "Link",
    qr: "Show QR",
    codeShort: "Code",
    qrShort: "QR",
    copied: "Copied",
    linkCopied: "Link copied",
    copyFailed: "Could not copy — select it manually",
    copyAria: "Copy the class code",
    qrAria: "Show the class QR code",
    close: "Close",
    scan: "Scan with the camera or enter the code on the site",
    qrFailed: "The QR did not draw — write the code on the board",
  },
};

/**
 * Sinfga taklif: kodni nusxalash, havolani nusxalash va proyektor uchun
 * to'liq ekranli QR (B35). QR brauzerda `qrcode` bilan chiziladi; kutubxona
 * faqat oyna ochilganda yuklanadi. Oyna ochiq paytda animatsiya yo'q va
 * canvas bir marta chiziladi — lite rejimga ham mos.
 *
 * `compact` — sinf kartochkasi uchun: faqat ikkita tugma (kod, QR).
 */
export default function ClassInvite({
  code,
  nameUz,
  schoolUz,
  compact = false,
  center = false,
}: {
  code: string;
  nameUz: string;
  schoolUz?: string | null;
  compact?: boolean;
  /** Markazga tekislash (bo'sh holat kartochkasi uchun); odatda o'ngga. */
  center?: boolean;
}) {
  const t = useT(TXT);
  const [toast, setToast] = useState<string | null>(null);
  const [shownUrl, setShownUrl] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const dropToast = useCallback(() => setToast(null), []);
  const closeQr = useCallback(() => setQrOpen(false), []);

  const copy = async (text: string, ok: string) => {
    const done = await copyText(text);
    setToast(done ? ok : t.copyFailed);
  };

  const copyCode = () => copy(code, t.copied);
  const copyLink = async () => {
    const url = inviteUrl(code);
    setShownUrl(url);
    await copy(url, t.linkCopied);
  };

  const size = compact ? "sm" : "md";
  const tap = "min-h-[44px]";

  return (
    <div className={compact ? "mt-3" : `mt-3 flex flex-col gap-2 ${center ? "items-center" : "items-end"}`}>
      <div className={`flex flex-wrap gap-2 ${compact ? "" : center ? "justify-center" : "justify-end"}`}>
        <AdminButton size={size} className={tap} onClick={copyCode} aria-label={t.copyAria} title={t.copy}>
          <span aria-hidden>⧉</span>
          {compact ? t.codeShort : t.copy}
        </AdminButton>
        {!compact && (
          <AdminButton size={size} className={tap} onClick={copyLink}>
            <span aria-hidden>🔗</span>
            {t.link}
          </AdminButton>
        )}
        <AdminButton size={size} className={tap} onClick={() => setQrOpen(true)} aria-label={t.qrAria} title={t.qr}>
          <span aria-hidden>▦</span>
          {compact ? t.qrShort : t.qr}
        </AdminButton>
      </div>
      {!compact && shownUrl && (
        <p
          className={`max-w-full break-all font-mono text-[11px] text-dust ${center ? "text-center" : "text-right"}`}
          data-testid="invite-url"
        >
          {shownUrl}
        </p>
      )}
      {toast && <Toast message={toast} onDone={dropToast} />}
      {qrOpen && <QrOverlay code={code} nameUz={nameUz} schoolUz={schoolUz} onClose={closeQr} />}
    </div>
  );
}

/** Proyektor uchun yorug' (pergament) to'liq ekran: QR, sinf nomi, kod va havola. */
function QrOverlay({
  code,
  nameUz,
  schoolUz,
  onClose,
}: {
  code: string;
  nameUz: string;
  schoolUz?: string | null;
  onClose: () => void;
}) {
  const t = useT(TXT);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const url = inviteUrl(code);

  useEffect(() => {
    // Ochilishdan oldingi fokus (QR tugmasi) — yopilganda o'sha yerga qaytaramiz
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // Oynada faqat bitta boshqaruv bor — Tab fokusni ostidagi sahifaga olib chiqmasin
      if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      opener?.focus();
    };
  }, [onClose]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = Math.max(200, Math.floor(Math.min(window.innerWidth, window.innerHeight) * 0.6));
    import("qrcode")
      .then((m) =>
        m.toCanvas(canvas, url, {
          width,
          margin: 1,
          errorCorrectionLevel: "M",
          color: { dark: "#0a0d13", light: "#f3e9d2" },
        }),
      )
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={nameUz}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 overflow-y-auto bg-[#f3e9d2] px-4 py-6 text-center text-obsidian"
    >
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 min-h-[44px] rounded-sm border border-obsidian/40 px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.12em] hover:bg-obsidian/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-obsidian"
      >
        {t.close}
      </button>
      {failed ? (
        <p role="alert" className="text-xl">{t.qrFailed}</p>
      ) : (
        <canvas ref={canvasRef} aria-label={url} role="img" className="max-h-[70vh] max-w-[70vw]" />
      )}
      {/* Global h2 qoidasi sarlavhani och rangga bo'yaydi — krem fonda ko'rinmay qolmasin */}
      <h2 className="font-display text-4xl font-bold text-obsidian">{nameUz}</h2>
      {schoolUz && <p className="text-lg opacity-70">{schoolUz}</p>}
      <p className="font-mono text-4xl font-bold tracking-[0.2em] sm:text-6xl sm:tracking-[0.3em]">{code}</p>
      <p className="break-all font-mono text-xl">{url}</p>
      <p className="max-w-xl text-base opacity-80">{t.scan}</p>
    </div>
  );
}
