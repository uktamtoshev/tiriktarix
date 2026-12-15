"use client";

import { ApiError } from "@/lib/api";
import { useT, type Texts } from "@/lib/lang";
import { ButtonLink } from "./Button";
import Panel from "./Panel";

const TXT: Texts<{ hint: string; signIn: string; signUp: string }> = {
  uz: {
    hint: "Bu qurilmada avval hisob bilan kirilgan edi — davom etish uchun qaytadan kir yoki ro'yxatdan o't.",
    signIn: "Kirish",
    signUp: "Ro'yxatdan o'tish",
  },
  ru: {
    hint: "На этом устройстве раньше входили в аккаунт — чтобы продолжить, войди снова или зарегистрируйся.",
    signIn: "Войти",
    signUp: "Регистрация",
  },
  en: {
    hint: "Someone signed in on this device before — sign in again or sign up to continue.",
    signIn: "Sign in",
    signUp: "Sign up",
  },
};

/**
 * Server «bu profil sizniki emas» (403) dedi: shu qurilmaning clientId si hisobga bog'langan,
 * bola esa chiqib ketgan (yoki token yaroqsiz). Qayta urinish yordam bermaydi — «Aloqa yo'q»
 * o'rniga kirish taklif qilinadi. Begona ma'lumot ko'rsatilmaydi: server baribir bermaydi.
 */
export function needsSignIn(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403;
}

/** Kirish taklifi paneli: sarlavha va izoh sahifadan, tugmalar — /kirish va /royxat. */
export default function SignInNotice({ title, hint }: { title: string; hint?: string }) {
  const t = useT(TXT);
  return (
    <Panel corners className="p-8 text-center">
      <p className="font-display text-base font-bold uppercase tracking-[0.08em] text-marble">{title}</p>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-dust">{hint ?? t.hint}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/kirish" variant="zar" size="sm" className="min-h-[44px]">
          {t.signIn}
        </ButtonLink>
        <ButtonLink href="/royxat" variant="ghost" size="sm" className="min-h-[44px]">
          {t.signUp}
        </ButtonLink>
      </div>
    </Panel>
  );
}
