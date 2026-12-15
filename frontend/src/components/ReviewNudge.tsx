"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { fetchReviewSummary } from "@/lib/api";
import { useT } from "@/lib/lang";

/**
 * Bosh sahifadagi «Bugun» bloki ostidagi ixcham eslatma (B11): takrorlash vaqti
 * kelgan xatolar bo'lsa — bitta qatorli havola, aks holda hech narsa chizilmaydi.
 * Havola /testlar?daftar=1 ga olib boradi — daftar o'sha yerda darrov ochiladi.
 * Server javob bermasa ham sahifa buzilmaydi: eslatma shunchaki ko'rinmaydi.
 */
const TXT = {
  uz: {
    text: (due: number) => `Xatolarni yop — ${due} ta kutmoqda`,
    cta: "Takrorlash →",
    aria: "Xatolar daftari",
  },
  ru: {
    text: (due: number) => `Закрой ошибки — ждут: ${due}`,
    cta: "Повторить →",
    aria: "Тетрадь ошибок",
  },
  en: {
    text: (due: number) => `Fix your mistakes — waiting: ${due}`,
    cta: "Review →",
    aria: "Mistakes notebook",
  },
};

export default function ReviewNudge() {
  const t = useT(TXT);
  const [due, setDue] = useState(0);

  useEffect(() => {
    let live = true;
    fetchReviewSummary()
      .then((s) => {
        if (live) setDue(s.due);
      })
      .catch(() => {
        if (live) setDue(0);
      });
    return () => {
      live = false;
    };
  }, []);

  if (due <= 0) return null;

  return (
    <section
      aria-label={t.aria}
      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-zar/30 bg-steel/50 px-4 py-2"
    >
      <p className="text-sm font-semibold text-parchment">
        <span aria-hidden className="me-2">
          📓
        </span>
        {t.text(due)}
      </p>
      <ButtonLink href="/testlar?daftar=1" variant="ghost" size="sm" className="min-h-[44px]">
        {t.cta}
      </ButtonLink>
    </section>
  );
}
