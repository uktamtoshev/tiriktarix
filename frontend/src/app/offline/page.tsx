/* eslint-disable @next/next/no-img-element */
"use client";

import Container from "@/components/ui/Container";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import MascotImage from "@/components/mascots/MascotImage";
import { useT, type Texts } from "@/lib/lang";

const TXT: Texts<{ title: string; hint: string; retry: string; home: string }> = {
  uz: {
    title: "Internet yo'q",
    hint: "Ilvirs kutib turadi. Internet qaytganda hammasi joyida bo'ladi — XP ham, seriya ham.",
    retry: "Qayta urinish",
    home: "Bosh sahifa",
  },
  ru: {
    title: "Нет интернета",
    hint: "Илвирс подождёт. Когда интернет вернётся, всё будет на месте — и XP, и серия.",
    retry: "Попробовать снова",
    home: "Главная",
  },
  en: {
    title: "No internet",
    hint: "Ilvirs will wait. When the internet is back, everything will be in place — XP and streak too.",
    retry: "Try again",
    home: "Home",
  },
};

/**
 * Oflayn sahifa (B38). Service worker (public/sw.js) internet uzilganda
 * istalgan manzil o'rniga shu sahifani beradi. U STATIK: API'ga murojaat
 * qilmaydi, keshdagi eski XP/seriyani ko'rsatmaydi — hisob faqat haqiqiy
 * serverdan olinadi.
 *
 * Logotip oddiy <img>: next/image `/_next/image` orqali ketadi, u esa
 * oflayn rejimda keshda yo'q. `/logo/…-emblem-512.png` va maskot oldindan keshlangan.
 */
export default function OfflinePage() {
  const t = useT(TXT);
  return (
    <div className="py-16 sm:py-24">
      <Container width="narrow">
        <Panel tone="hollow" corners className="space-y-6 p-8 text-center sm:p-12">
          <div className="flex justify-center">
            <span className="block h-24 w-24 overflow-hidden rounded-full bg-[#faf8f3] ring-1 ring-zar/50">
              <img src="/logo/tirik-tarix-emblem-512.png" alt="" aria-hidden width={96} height={96} className="h-full w-full" />
            </span>
          </div>
          <div className="flex justify-center" aria-hidden>
            <MascotImage code="clay-01" size={120} />
          </div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-marble sm:text-3xl">
            {t.title}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-dust">{t.hint}</p>
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button variant="zar" className="min-h-[44px]" onClick={() => window.location.reload()}>
              {t.retry}
            </Button>
            <ButtonLink href="/" variant="ghost" className="min-h-[44px]">
              {t.home}
            </ButtonLink>
          </div>
        </Panel>
      </Container>
    </div>
  );
}
