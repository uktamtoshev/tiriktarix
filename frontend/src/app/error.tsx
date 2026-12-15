"use client";

import { useEffect } from "react";
import Container from "@/components/ui/Container";
import Logo from "@/components/ui/Logo";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import { useT, type Texts } from "@/lib/lang";

const TXT: Texts<{ title: string; hint: string; retry: string; home: string }> = {
  uz: {
    title: "Nimadir buzildi",
    hint: "Bu sening aybing emas. Qayta urinib ko'r yoki bosh sahifaga qayt.",
    retry: "Qayta urinish",
    home: "Bosh sahifaga",
  },
  ru: {
    title: "Что-то сломалось",
    hint: "Это не твоя вина. Попробуй ещё раз или вернись на главную.",
    retry: "Попробовать снова",
    home: "На главную",
  },
  en: {
    title: "Something broke",
    hint: "It is not your fault. Try again or go back to the home page.",
    retry: "Try again",
    home: "Home",
  },
};

/**
 * Kutilmagan xato (sahifa ichidagi komponent yiqilsa) — oq ekran o'rniga shu.
 * Next.js `reset()` ni beradi: u sahifani qayta chizishga urinadi.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useT(TXT);

  useEffect(() => {
    // Xatoni dasturchi konsolida qoldiramiz; bolaga texnik tafsilot ko'rsatilmaydi.
    console.error(error);
  }, [error]);

  return (
    <div className="py-16 sm:py-24">
      <Container width="narrow">
        <Panel tone="hollow" corners className="space-y-6 p-8 text-center sm:p-12">
          <div className="flex justify-center">
            <Logo size="xl" />
          </div>
          <div role="alert" className="space-y-3">
            <h1 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-marble sm:text-3xl">
              {t.title}
            </h1>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-dust">{t.hint}</p>
          </div>
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Button variant="zar" onClick={() => reset()} className="min-h-[44px]">
              {t.retry}
            </Button>
            <ButtonLink href="/" variant="steel" className="min-h-[44px]">
              {t.home}
            </ButtonLink>
          </div>
          {error.digest && <p className="text-[10px] text-dust/60">#{error.digest}</p>}
        </Panel>
      </Container>
    </div>
  );
}
