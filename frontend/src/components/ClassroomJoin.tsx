"use client";

import { useEffect, useState } from "react";
import { authApi, getToken, MyClass } from "@/lib/api";
import { useT } from "@/lib/lang";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";

const TXT = {
  ru: {
    title: "Класс", hint: "Учитель дал код класса? Введи его — учитель увидит твои успехи.",
    placeholder: "K7M3PX", join: "Присоединиться", leave: "Выйти из класса",
    inClass: (name: string) => `Ты в классе «${name}»`, school: (s: string) => `Школа: ${s}`,
  },
  uz: {
    title: "Sinf", hint: "O'qituvching sinf kodini berdimi? Kirit — u sening yutuqlaringni ko'radi.",
    placeholder: "K7M3PX", join: "Qo'shilish", leave: "Sinfdan chiqish",
    inClass: (name: string) => `Sen «${name}» sinfidasan`, school: (s: string) => `Maktab: ${s}`,
  },
  uk: {
    title: "Клас", hint: "Учитель дав код класу? Введи його — вчитель побачить твої успіхи.",
    placeholder: "K7M3PX", join: "Приєднатися", leave: "Вийти з класу",
    inClass: (name: string) => `Ти в класі «${name}»`, school: (s: string) => `Школа: ${s}`,
  },
};

/**
 * Profil sahifasidagi «Sinf» bo'limi (V320): kod kiritish yoki chiqish.
 * Mehmonga ko'rinmaydi — sinfga faqat hisobi bor bola qo'shiladi.
 */
export default function ClassroomJoin() {
  const t = useT(TXT);
  const [signedIn, setSignedIn] = useState(false);
  const [mine, setMine] = useState<MyClass | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ok = Boolean(getToken());
    setSignedIn(ok);
    if (ok) authApi<MyClass | null>("/api/classroom/mine").then(setMine).catch(() => setMine(null));
  }, []);

  if (!signedIn) return null;

  const join = async () => {
    if (!code.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      setMine(await authApi<MyClass>("/api/classroom/join", { method: "POST", body: JSON.stringify({ code }) }));
      setCode("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    await authApi("/api/classroom/leave", { method: "DELETE" });
    setMine(null);
  };

  return (
    <section>
      <h2 className="font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">{t.title}</h2>
      <Panel corners className="mt-3 p-6">
        {mine ? (
          <>
            <p className="font-display text-base font-bold uppercase tracking-[0.05em] text-marble">{t.inClass(mine.nameUz)}</p>
            {mine.schoolUz && <p className="mt-1 text-xs text-dust">{t.school(mine.schoolUz)}</p>}
            <div className="mt-4">
              <Button variant="steel" size="sm" onClick={leave}>{t.leave}</Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-dust">{t.hint}</p>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && join()}
                placeholder={t.placeholder}
                maxLength={8}
                className="flex-1 rounded-sm border border-steel-2 bg-obsidian/60 px-4 py-3 font-mono text-lg tracking-[0.3em] text-marble outline-none focus:border-zar/60"
              />
              <Button variant="zar" onClick={join} disabled={busy || !code.trim()}>{t.join}</Button>
            </div>
            {error && <p className="mt-3 text-xs text-[#e0a094]">{error}</p>}
          </>
        )}
      </Panel>
    </section>
  );
}
