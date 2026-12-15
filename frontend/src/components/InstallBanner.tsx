/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { useT, type Texts } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import {
  markInstalled,
  readDismissed,
  readStandalone,
  saveDismissed,
  setInstallPrompt,
  shouldShowInstallBanner,
  useInstallPrompt,
} from "@/lib/pwa";

const TXT: Texts<{ text: string; install: string; later: string; aria: string }> = {
  uz: {
    text: "Telefonga o'rnat — bosh ekrandan bir bosishda ochiladi",
    install: "O'rnatish",
    later: "Keyin",
    aria: "Ilovani o'rnatish taklifi",
  },
  ru: {
    text: "Установи на телефон — открывается одним касанием с главного экрана",
    install: "Установить",
    later: "Позже",
    aria: "Предложение установить приложение",
  },
  en: {
    text: "Install on your phone — opens with one tap from the home screen",
    install: "Install",
    later: "Later",
    aria: "Offer to install the app",
  },
};

/** Test, o'yin, duel va boshqa faol sahifalar: banner tugmalarni yopib qo'ymasin. */
const BUSY_PATHS = ["/testlar", "/oyinlar", "/bellashuv", "/mikro-dars", "/vazifalar", "/boshlash", "/v/", "/kirish", "/royxat"];

/**
 * «Telefonga o'rnat» banneri (B38). Faqat brauzer o'rnatish taklifini bergan
 * bo'lsa (Android Chrome) va sayt hali ilova rejimida ochilmagan bo'lsa
 * chiqadi. «Keyin» — 14 kunga yashiradi. Pastki chapda turadi: o'ngdagi
 * maskotni yopmasin.
 */
export default function InstallBanner() {
  const t = useT(TXT);
  const lite = useLite();
  const prompt = useInstallPrompt();
  const pathname = usePathname();
  const busy = pathname !== null && BUSY_PATHS.some((p) => pathname === p || pathname.startsWith(p.endsWith("/") ? p : `${p}/`));
  // Brauzer holati (localStorage, display-mode) faqat mijozda — gidratatsiyadan keyin o'qiladi
  const [ready, setReady] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [dismissedAt, setDismissedAt] = useState<number | null>(null);
  /** «Hozir» — effektda o'qiladi (render ichida Date.now() chaqirilmaydi). */
  const [now, setNow] = useState(0);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setStandalone(readStandalone());
      setDismissedAt(readDismissed());
      setNow(Date.now());
      setReady(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const show =
    ready &&
    shouldShowInstallBanner({
      hasPrompt: prompt !== null,
      standalone,
      dismissedAt,
      now,
    });
  if (!show || !prompt || busy) return null;

  const later = () => {
    const at = Date.now();
    saveDismissed(at);
    setDismissedAt(at);
  };

  const install = async () => {
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") {
        markInstalled();
        return;
      }
    } catch {
      // brauzer taklifni takroran ko'rsatmasa — pastda yashiramiz
    }
    // Voqea bir martalik: ishlatilgach qayta chaqirib bo'lmaydi
    setInstallPrompt(null);
    later();
  };

  return (
    <div
      role="region"
      aria-label={t.aria}
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-20 z-30 md:bottom-[calc(0.75rem+env(safe-area-inset-bottom))] sm:left-6 sm:right-auto sm:max-w-sm"
    >
      <Panel tone="hollow" className={`${lite ? "" : "tt-reveal"} tt-install-banner p-3`}>
        <div className="flex items-center gap-3">
          <img
            src="/logo/tirik-tarix-icon-192.png"
            alt=""
            aria-hidden
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-lg"
          />
          <p className="min-w-0 text-xs leading-snug text-parchment">{t.text}</p>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Button size="sm" variant="zar" className="min-h-[44px] flex-1" onClick={install}>
            {t.install}
          </Button>
          <Button size="sm" variant="ghost" className="min-h-[44px]" onClick={later}>
            {t.later}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
