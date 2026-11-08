"use client";

import { useEffect } from "react";
import { InstallPromptEvent, markInstalled, setInstallPrompt } from "@/lib/pwa";

/**
 * Service worker'ni ro'yxatdan o'tkazadi va «o'rnatish» voqealarini ushlaydi (B38).
 * Hech narsa chizmaydi. Dev rejimida (`next dev`) SW YO'Q: u eski paketlarni
 * keshlab, tahrirlarni ko'rsatmay qo'yardi.
 *
 * Yangi versiya o'rnatilgach (`installed` + eski nazoratchi bor) darhol
 * faollashtiriladi, lekin sahifa MAJBURAN qayta yuklanmaydi — bola testning
 * o'rtasida bo'lishi mumkin. Yangi qobiq keyingi ochilishda ishlaydi.
 */
export default function PwaRegister() {
  useEffect(() => {
    const onPrompt = (e: Event) => {
      // Chrome'ning o'z mini-paneli chiqmasin — o'zimizning banner ko'rsatadi
      e.preventDefault();
      setInstallPrompt(e as InstallPromptEvent);
    };
    const onInstalled = () => markInstalled();
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          reg.addEventListener("updatefound", () => {
            const worker = reg.installing;
            if (!worker) return;
            worker.addEventListener("statechange", () => {
              if (worker.state === "installed" && navigator.serviceWorker.controller) {
                worker.postMessage({ type: "SKIP_WAITING" });
              }
            });
          });
        })
        .catch(() => {
          // SW ro'yxatdan o'tmasa (maxfiy rejim va h.k.) — sayt odatdagidek ishlaydi
        });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  return null;
}
