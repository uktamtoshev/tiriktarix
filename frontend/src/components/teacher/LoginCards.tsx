"use client";

import { useEffect, useState } from "react";
import type { Credential } from "@/lib/teacher";
import { useT } from "@/lib/lang";

const TXT = {
  uz: { brand: "Tirik tarix", site: "Sayt", login: "Login", password: "Parol", code: "Sinf kodi", qr: "Kirish sahifasi uchun QR kod", scissors: "✂" },
  ru: { brand: "Живая история", site: "Сайт", login: "Логин", password: "Пароль", code: "Код класса", qr: "QR-код страницы входа", scissors: "✂" },
  en: { brand: "Living History", site: "Site", login: "Login", password: "Password", code: "Class code", qr: "Sign-in page QR code", scissors: "✂" },
};

/** Bir A4 sahifaga 2×4 = 8 ta kartochka sig'adi. */
const PER_PAGE = 8;

function chunk<T>(items: T[], size: number): T[][] {
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += size) pages.push(items.slice(i, i + size));
  return pages;
}

/**
 * Chop etiladigan login kartochkalari (B53). Ekranda ko'rinmaydi
 * (`tt-print-only`) — faqat Ctrl+P da chiqadi: har sahifada 8 ta
 * kesiladigan (punktir ramkali) kartochka. QR `qrcode` kutubxonasi bilan
 * ATAYLAB dinamik import qilinadi — bolalar paketi og'irlashmasin; QR
 * chiqmasa, kartochkada faqat manzil matni qoladi.
 */
/** Brauzer manzili yo'q (SSR) bo'lgandagina — ishlab chiqarish manzili. */
const FALLBACK_SITE_URL = "https://tiriktarix.uz";

export default function LoginCards({
  cards,
  classCode,
  className,
  siteUrl,
  onQrSettled,
}: {
  cards: Credential[];
  classCode: string;
  className: string;
  /** Berilmasa — sahifa joylashgan sayt (staging/lokal kartochkalar o'z saytiga olib borsin). */
  siteUrl?: string;
  /** QR tayyor bo'lganda yoki chiqmasligi aniq bo'lganda — «Chop etish» shundan keyin ochiladi. */
  onQrSettled?: () => void;
}) {
  const t = useT(TXT);
  const [qr, setQr] = useState<string | null>(null);
  const base = siteUrl ?? (typeof window !== "undefined" ? window.location.origin : FALLBACK_SITE_URL);
  const loginUrl = `${base.replace(/\/$/, "")}/kirish`;
  const host = base.replace(/^https?:\/\//, "").replace(/\/$/, "");

  useEffect(() => {
    if (cards.length === 0) return;
    let cancelled = false;
    import("qrcode")
      .then((m) => m.toDataURL(loginUrl, { margin: 0, width: 220, errorCorrectionLevel: "M" }))
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr(null);
      })
      .finally(() => {
        if (!cancelled) onQrSettled?.();
      });
    return () => {
      cancelled = true;
    };
    // onQrSettled — ota-komponentning barqaror bo'lmagan callback i: QR uni kutib qayta chizilmasin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards.length, loginUrl]);

  if (cards.length === 0) return null;
  const pages = chunk(cards, PER_PAGE);

  return (
    <div className="tt-print-only" aria-hidden="true">
      {pages.map((page, pi) => (
        <div key={pi} className={`tt-login-cards ${pi < pages.length - 1 ? "tt-page-break" : ""}`}>
          {page.map((c) => (
            <div key={c.profileId} className="tt-login-card" style={{ fontFamily: "system-ui, sans-serif" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "4mm", height: "100%" }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <p style={{ fontSize: "9pt", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
                    {t.brand} <span style={{ fontWeight: 400 }}>· {className}</span>
                  </p>
                  <p style={{ fontSize: "13pt", fontWeight: 700, marginTop: "2mm", lineHeight: 1.2 }}>
                    {c.firstName} {c.lastName}
                  </p>
                  <dl style={{ marginTop: "3mm", fontSize: "10pt", lineHeight: 1.6 }}>
                    <div>{t.site}: <b>{host}</b></div>
                    <div>{t.login}: <b style={{ fontFamily: "ui-monospace, monospace", fontSize: "12pt" }}>{c.username}</b></div>
                    <div>{t.password}: <b style={{ fontFamily: "ui-monospace, monospace", fontSize: "12pt" }}>{c.password}</b></div>
                    <div style={{ fontSize: "8.5pt" }}>{t.code}: {classCode}</div>
                  </dl>
                </div>
                <div style={{ width: "24mm", flexShrink: 0, textAlign: "center", fontSize: "7pt" }}>
                  {qr ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qr} alt={t.qr} style={{ width: "24mm", height: "24mm" }} />
                  ) : null}
                  <div style={{ marginTop: "1mm", wordBreak: "break-all" }}>{host}/kirish</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
