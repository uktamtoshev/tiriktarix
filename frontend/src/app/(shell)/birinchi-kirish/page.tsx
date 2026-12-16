"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { authApi, AuthResponse, getToken } from "@/lib/api";
import { armWelcome } from "@/components/WelcomeCinematic";
import MascotPicker from "@/components/mascots/MascotPicker";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { useT } from "@/lib/lang";

const TXT = {
  ru: {
    overline: "Первый вход",
    title: "Придумай псевдоним",
    subtitle: "Учитель уже создал тебе аккаунт. Выбери псевдоним и маскота — и можно начинать.",
    loading: "Загрузка…",
    nickLabel: "Псевдоним",
    nickHint: "Его увидят одноклассники и все в рейтинге. Настоящее имя не показывается.",
    nickPlaceholder: "например, tarix_fan",
    mascotLabel: "Твой маскот",
    start: "Начать",
    busy: "Сохраняем…",
    nickError: "Псевдоним — от 2 до 20 символов",
    mascotError: "Выбери маскота",
    error: "Ошибка",
  },
  en: {
    overline: "First sign-in",
    title: "Think of a nickname",
    subtitle: "The teacher has already created an account for you. Pick a nickname and a mascot — and you can start.",
    loading: "Loading…",
    nickLabel: "Nickname",
    nickHint: "Classmates and everyone in the ranking will see it. Your real name is not shown.",
    nickPlaceholder: "for example, tarix_fan",
    mascotLabel: "Your mascot",
    start: "Start",
    busy: "Saving…",
    nickError: "The nickname is 2 to 20 characters",
    mascotError: "Choose a mascot",
    error: "Error",
  },
  uz: {
    overline: "Birinchi kirish",
    title: "Taxallus o'ylab top",
    subtitle: "O'qituvching senga hisob ochib berdi. Taxallus va maskotni tanla — boshlasa bo'ladi.",
    loading: "Yuklanmoqda…",
    nickLabel: "Taxallus",
    nickHint: "Uni sinfdoshlaring va reytingda ko'radi. Haqiqiy isming ko'rsatilmaydi.",
    nickPlaceholder: "masalan, tarix_fan",
    mascotLabel: "Sening maskoting",
    start: "Boshlash",
    busy: "Saqlanmoqda…",
    nickError: "Taxallus 2–20 belgi bo'lsin",
    mascotError: "Maskotni tanla",
    error: "Xatolik",
  },
  uk: {
    overline: "Перший вхід",
    title: "Придумай псевдонім",
    subtitle: "Вчитель уже створив тобі акаунт. Обери псевдонім і маскота — і можна починати.",
    loading: "Завантаження…",
    nickLabel: "Псевдонім",
    nickHint: "Його побачать однокласники та всі в рейтингу. Справжнє ім'я не показується.",
    nickPlaceholder: "наприклад, tarix_fan",
    mascotLabel: "Твій маскот",
    start: "Почати",
    busy: "Зберігаємо…",
    nickError: "Псевдонім — від 2 до 20 символів",
    mascotError: "Обери маскота",
    error: "Помилка",
  },
};

/**
 * Birinchi kirish (B53): o'qituvchi yaratgan bolada faqat ism-familiya bor,
 * taxallus va maskot yo'q. Ikkalasi tanlangach — profilga. Allaqachon
 * tanlangan bo'lsa (yoki bu o'quvchi emas) shu zahoti /profil ga o'tadi.
 * Belgi — faqat bo'sh taxallus: maskotsiz o'zi ro'yxatdan o'tgan bola bu yerga tushmaydi.
 */
export default function FirstLoginPage() {
  const t = useT(TXT);
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [nick, setNick] = useState("");
  const [mascot, setMascot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/kirish");
      return;
    }
    let cancelled = false;
    authApi<AuthResponse>("/api/auth/me")
      .then((me) => {
        if (cancelled) return;
        // Taxallus bor — bu «birinchi kirish» emas (maskotni /profil da tanlaydi)
        if (me.role !== "USER" || me.profile.displayName) {
          router.replace("/profil");
          return;
        }
        setNick(me.profile.displayName ?? "");
        setMascot(me.profile.mascot ?? null);
        setReady(true);
      })
      .catch(() => {
        // Sessiya yaroqsiz — qayta kirish
        if (!cancelled) router.replace("/kirish");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const name = nick.trim().replace(/\s+/g, " ");
    if (name.length < 2 || name.length > 20) {
      setError(t.nickError);
      return;
    }
    if (!mascot) {
      setError(t.mascotError);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await authApi("/api/avatar/nickname", { method: "PATCH", body: JSON.stringify({ displayName: name }) });
      await authApi("/api/avatar/mascot", { method: "PATCH", body: JSON.stringify({ mascot }) });
      armWelcome();
      router.push("/profil");
    } catch (err) {
      setError(err instanceof Error ? err.message : t.error);
      setBusy(false);
    }
  }

  if (!ready) {
    return <p className="py-16 text-center text-sm text-dust" role="status">{t.loading}</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      {error && (
        <Panel tone="hollow" className="p-4 text-center">
          <p role="alert" className="text-sm text-[#e8a99f]">{error}</p>
        </Panel>
      )}

      <Panel corners girih className="tt-reveal p-7 sm:p-9">
        <form onSubmit={submit} className="space-y-8">
          <div>
            <label
              htmlFor="nickname"
              className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90"
            >
              {t.nickLabel}
            </label>
            <input
              id="nickname"
              value={nick}
              onChange={(e) => setNick(e.target.value)}
              minLength={2}
              maxLength={20}
              placeholder={t.nickPlaceholder}
              autoComplete="off"
              aria-describedby="nickname-hint"
              className="mt-2 min-h-[44px] w-full rounded-md border border-zar/25 bg-steel/70 px-4 py-3 text-parchment outline-none transition-colors focus:border-zar/70"
            />
            <p id="nickname-hint" className="mt-2 text-[12px] text-dust">{t.nickHint}</p>
          </div>

          <div>
            <p className="mb-4 font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90">
              {t.mascotLabel}
            </p>
            <MascotPicker value={mascot} onChange={setMascot} />
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="zar" size="md" disabled={busy}>
              {busy ? t.busy : t.start}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
