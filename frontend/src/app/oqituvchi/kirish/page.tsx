"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { adoptSiteSession, teacherLogin } from "@/lib/teacher";
import { useT } from "@/lib/lang";
import { AdminButton, Notice } from "@/components/admin/ui";
import Logo from "@/components/ui/Logo";
import LangSwitch from "@/components/ui/LangSwitch";

const TXT = {
  uz: {
    platform: "O'qituvchi platformasi",
    username: "Taxallus",
    password: "Parol",
    wait: "Kuting…",
    signIn: "Kirish",
    note: "Hisob saytdagi bilan bir xil. O'qituvchi ruxsatini metodist beradi. Saytga o'qituvchi hisobi bilan kirgan bo'lsangiz — panel o'zi ochiladi.",
    failed: "Kirib bo'lmadi",
  },
  ru: {
    platform: "Платформа учителя",
    username: "Ник",
    password: "Пароль",
    wait: "Подождите…",
    signIn: "Войти",
    note: "Аккаунт тот же, что на сайте. Доступ учителя выдаёт методист. Если вы вошли на сайт учительским аккаунтом — панель откроется сама.",
    failed: "Не удалось войти",
  },
  en: {
    platform: "Teacher platform",
    username: "Nickname",
    password: "Password",
    wait: "Please wait…",
    signIn: "Sign in",
    note: "The account is the same as on the site. Teacher access is granted by the methodologist. If you signed in to the site with a teacher account, the panel opens by itself.",
    failed: "Could not sign in",
  },
};

/** Platformaga kirish. Bola kirishidan alohida sahifa va alohida token. */
export default function OqituvchiKirishPage() {
  const t = useT(TXT);
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Saytda o'qituvchi/admin sessiyasi tirik bo'lsa — forma kerak emas (B51)
  useEffect(() => {
    if (adoptSiteSession()) router.replace("/oqituvchi");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await teacherLogin(username.trim(), password);
      router.replace("/oqituvchi");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.failed);
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "mt-2 w-full rounded-sm border border-zar/25 bg-steel/70 px-3 py-2.5 text-sm text-parchment outline-none transition-colors focus:border-zar/70";

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <div className="w-full max-w-sm">
        <header className="mb-6 text-center">
          <Logo size="lg" className="mx-auto mb-4" />
          <p className="font-display text-lg font-bold uppercase tracking-[0.22em] text-marble">Tirik tarix</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-zar/90">{t.platform}</p>
          <LangSwitch className="mx-auto mt-3 w-fit" />
        </header>
        <form onSubmit={submit} className="space-y-4 rounded-md border border-zar/25 bg-basalt/80 p-6 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.9)]">
          {error && <Notice>{error}</Notice>}
          <div>
            <label htmlFor="t-username" className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.username}</label>
            <input id="t-username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus className={inputClass} />
          </div>
          <div>
            <label htmlFor="t-password" className="font-display text-[10px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.password}</label>
            <input id="t-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={inputClass} />
          </div>
          <AdminButton type="submit" variant="zar" className="w-full" disabled={busy}>{busy ? t.wait : t.signIn}</AdminButton>
          <p className="text-center text-[11px] leading-relaxed text-dust">{t.note}</p>
        </form>
      </div>
    </div>
  );
}
