"use client";

import Container from "@/components/ui/Container";
import Logo from "@/components/ui/Logo";
import Panel from "@/components/ui/Panel";
import { ButtonLink } from "@/components/ui/Button";
import { useT, type Texts } from "@/lib/lang";

const TXT: Texts<{ title: string; hint: string; home: string; heroes: string }> = {
  uz: {
    title: "Bunday sahifa yo'q",
    hint: "Balki manzil noto'g'ri yozilgandir. Bosh sahifadan boshlab ko'r.",
    home: "Bosh sahifaga",
    heroes: "Ajdodlar zaliga",
  },
  ru: {
    title: "Такой страницы нет",
    hint: "Может, адрес написан с ошибкой. Начни с главной.",
    home: "На главную",
    heroes: "В зал предков",
  },
  en: {
    title: "There is no such page",
    hint: "Maybe the address has a typo. Start from the home page.",
    home: "Home",
    heroes: "To the Hall of Ancestors",
  },
};

/** 404 — mavjud bo'lmagan manzil. Bolaga yo'l ko'rsatamiz, ayblamaymiz. */
export default function NotFound() {
  const t = useT(TXT);
  return (
    <div className="py-16 sm:py-24">
      <Container width="narrow">
        <Panel tone="hollow" corners className="space-y-6 p-8 text-center sm:p-12">
          <div className="flex justify-center">
            <Logo size="xl" />
          </div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.3em] text-zar">404</p>
          <h1 className="font-display text-2xl font-bold uppercase tracking-[0.06em] text-marble sm:text-3xl">
            {t.title}
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-dust">{t.hint}</p>
          <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <ButtonLink href="/" variant="zar" className="min-h-[44px]">
              {t.home}
            </ButtonLink>
            <ButtonLink href="/qahramonlar" variant="ghost" className="min-h-[44px]">
              {t.heroes}
            </ButtonLink>
          </div>
        </Panel>
      </Container>
    </div>
  );
}
