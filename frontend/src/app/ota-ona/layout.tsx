import type { Metadata } from "next";
import type { ReactNode } from "react";
import Container from "@/components/ui/Container";

const TITLE = "Haftalik karta — Tirik tarix";
const DESCRIPTION = "Farzandingizning Tirik tarixdagi haftasi: faol kunlar, XP va ustoz maqtovlari.";

/**
 * Ota-ona sahifasi (B50) — `(shell)` dan TASHQARIDA: bolalar foni (ShellBackdrop) yo'q,
 * sarlavha/maskot/o'rnatish banneri SiteChrome'da `/ota-ona` prefiksi bo'yicha yashiriladi.
 *
 * Sahifa qidiruvga tushmaydi, tokenli manzil Referer orqali boshqa saytlarga ketmaydi.
 * Telegram oldindan ko'rishida faqat umumiy logotip — server bolaning ma'lumotini bilmaydi.
 */
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/logo/tirik-tarix-og.png", width: 1200, height: 630 }],
  },
};

export default function OtaOnaLayout({ children }: { children: ReactNode }) {
  return (
    <Container width="base" className="py-6 sm:py-10">
      {children}
    </Container>
  );
}
