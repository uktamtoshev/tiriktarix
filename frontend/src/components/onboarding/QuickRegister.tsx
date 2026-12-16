"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { API_URL, AuthResponse, Gender, api, getClientId, saveSession } from "@/lib/api";
import { defaultArchetype } from "@/lib/archetypes";
import { afterSignInPath } from "@/lib/classInvite";
import { clearDone } from "@/lib/starter";
import { suggestUsername, usernameProblem } from "@/lib/username";
import { useT } from "@/lib/lang";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { armWelcome } from "@/components/WelcomeCinematic";

/**
 * «Natijani saqlab qo'yamizmi?» (B34): ro'yxatdan o'tishning eng qisqa shakli.
 *
 * Faqat taxallus va parol; ism, maktab va tug'ilgan sana SO'RALMAYDI — ularni bola
 * sinfga qo'shilganda (/sinfim) yoki o'qituvchi to'ldiradi. Mehmon clientId si
 * `anonymousClientId` bilan ketadi, shuning uchun sandiqdagi XP yangi hisobga o'tadi.
 * Taxallus formati va bandligi /royxat dagi bilan bir xil tekshiriladi.
 */

const TXT = {
  ru: {
    title: "Сохраним результат?",
    note: "Псевдоним и пароль — и всё. Имя и школу спросим позже, когда вступишь в класс.",
    who: "Кто ты?",
    genders: { MALE: "Мальчик", FEMALE: "Девочка" } as Record<Gender, string>,
    username: "Псевдоним",
    usernamePlaceholder: "например: qaldirgoch_21",
    usernameTaken: "Этот псевдоним занят — придумай другой.",
    usernameFree: "Псевдоним свободен!",
    usernameInvalid: (hint: string) =>
      `Только латинские буквы, цифры и _ (3–20 знаков).${hint ? ` Например: ${hint}` : ""}`,
    usernameHint: "3–20 латинских букв, цифр или _. Его увидят в рейтинге.",
    password: "Пароль",
    passwordHint: "Минимум 6 знаков.",
    save: "Сохранить",
    busy: "Сохраняем…",
    later: "Позже",
    error: "Не удалось сохранить",
  },
  en: {
    title: "Save your result?",
    note: "A nickname and a password — that's all. We'll ask for your name and school later, when you join a class.",
    who: "Who are you?",
    genders: { MALE: "Boy", FEMALE: "Girl" } as Record<Gender, string>,
    username: "Nickname",
    usernamePlaceholder: "for example: qaldirgoch_21",
    usernameTaken: "This nickname is taken — think of another.",
    usernameFree: "The nickname is free!",
    usernameInvalid: (hint: string) =>
      `Only Latin letters, digits and _ (3–20 characters).${hint ? ` For example: ${hint}` : ""}`,
    usernameHint: "3–20 Latin letters, digits or _. It will be shown in the ranking.",
    password: "Password",
    passwordHint: "At least 6 characters.",
    save: "Save",
    busy: "Saving…",
    later: "Later",
    error: "Could not save",
  },
  uz: {
    title: "Natijani saqlab qo'yamizmi?",
    note: "Taxallus va parol — bo'ldi. Ism va maktabni keyin, sinfga qo'shilganda so'raymiz.",
    who: "Sen kimsan?",
    genders: { MALE: "O'g'il bola", FEMALE: "Qiz bola" } as Record<Gender, string>,
    username: "Taxallus",
    usernamePlaceholder: "masalan: qaldirgoch_21",
    usernameTaken: "Bu taxallus band — boshqasini o'ylab top.",
    usernameFree: "Taxallus bo'sh!",
    usernameInvalid: (hint: string) =>
      `Faqat lotin harflari, raqam va _ (3–20 belgi).${hint ? ` Masalan: ${hint}` : ""}`,
    usernameHint: "3–20 ta lotin harfi, raqam yoki _. Reytingda shu ko'rinadi.",
    password: "Parol",
    passwordHint: "Kamida 6 ta belgi.",
    save: "Saqlash",
    busy: "Saqlanmoqda…",
    later: "Keyinroq",
    error: "Saqlab bo'lmadi",
  },
};

const FIELD =
  "mt-2 min-h-[56px] w-full rounded-md border bg-steel/70 px-4 py-3 text-base text-parchment outline-none transition-colors placeholder:text-dust/60";
const LABEL = "font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90";

export default function QuickRegister({
  mascot,
  grade,
}: {
  /** 1-qadamda tanlangan maskot. */
  mascot: string | null;
  /** 2-qadamda tanlangan sinf (null — «Boshqa»). */
  grade: number | null;
}) {
  const t = useT(TXT);
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  /** Qahramon rasmi shunga qarab boshlanadi; avval hamma bola «MALE» bo'lib qolardi. Keyin /profil da o'zgaradi. */
  const [gender, setGender] = useState<Gender>("MALE");
  const [taken, setTaken] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const issue = usernameProblem(username);
  const badChars = username.trim().length > 0 && issue === "chars";

  // Bandlik: yozishdan to'xtagach (350 ms). Tarmoq yiqilsa — yo'lni to'smaydi, server baribir tekshiradi.
  useEffect(() => {
    const name = username.trim();
    if (usernameProblem(name) !== null) {
      const reset = window.setTimeout(() => setTaken(null), 0);
      return () => window.clearTimeout(reset);
    }
    const timer = window.setTimeout(() => {
      api<{ valid: boolean; available: boolean }>(
        `/api/auth/username-available?username=${encodeURIComponent(name)}`,
      )
        .then((r) => setTaken(r.valid ? !r.available : null))
        .catch(() => setTaken(null));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [username]);

  const canSave = issue === null && password.length >= 6 && taken !== true && !busy;

  async function save() {
    if (!canSave) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password,
          mascot,
          ...(grade ? { grade } : {}),
          gender,
          archetype: defaultArchetype(gender),
          // Sandiqdagi XP yo'qolmasligi uchun: mehmon profili hisobga biriktiriladi
          anonymousClientId: getClientId(),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.message ?? t.error);
      const auth = body as AuthResponse;
      saveSession(auth.token!, auth.clientId, auth.role, auth.teacherStatus);
      // Sandiq endi hisobniki: keyingi safar saqlash ekrani qayta chiqmasin
      clearDone();
      armWelcome();
      router.push(afterSignInPath());
    } catch (e) {
      setError(e instanceof Error && !(e instanceof TypeError) ? e.message : t.error);
      setBusy(false);
    }
  }

  const hintTone = taken === true || badChars ? "text-[#e8a99f]" : taken === false ? "text-zar/90" : "text-dust";

  return (
    <Panel corners girih className="space-y-5 p-6 sm:p-8">
      <h2 className="text-center font-display text-lg font-bold uppercase tracking-[0.1em] text-marble sm:text-xl">
        {t.title}
      </h2>
      <p className="text-center text-sm leading-relaxed text-dust">{t.note}</p>

      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div role="radiogroup" aria-labelledby="qr-who">
          <p id="qr-who" className={LABEL}>
            {t.who}
          </p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {(["MALE", "FEMALE"] as const).map((g) => (
              <button
                key={g}
                type="button"
                role="radio"
                aria-checked={gender === g}
                onClick={() => setGender(g)}
                className={`min-h-[56px] rounded-md border px-3 py-3 text-base font-semibold transition-colors ${
                  gender === g
                    ? "border-zar/70 bg-zar/15 text-marble"
                    : "border-zar/25 bg-steel/70 text-parchment hover:border-zar/50"
                }`}
              >
                {t.genders[g]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="qr-username" className={LABEL}>
            {t.username}
          </label>
          <input
            id="qr-username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            maxLength={20}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            placeholder={t.usernamePlaceholder}
            aria-invalid={taken === true || badChars}
            className={`${FIELD} ${taken === true || badChars ? "border-qon/70 focus:border-qon" : "border-zar/25 focus:border-zar/70"}`}
          />
          <p role={badChars ? "alert" : undefined} className={`mt-2 text-xs leading-relaxed ${hintTone}`}>
            {badChars
              ? t.usernameInvalid(suggestUsername(username))
              : taken === true
                ? t.usernameTaken
                : taken === false
                  ? t.usernameFree
                  : t.usernameHint}
          </p>
        </div>

        <div>
          <label htmlFor="qr-password" className={LABEL}>
            {t.password}
          </label>
          <input
            id="qr-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            enterKeyHint="go"
            className={`${FIELD} border-zar/25 focus:border-zar/70`}
          />
          <p className="mt-2 text-xs text-dust">{t.passwordHint}</p>
        </div>

        {error && (
          <p role="alert" className="text-center text-sm text-[#e8a99f]">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button type="submit" variant="zar" size="xl" disabled={!canSave} className="w-full sm:flex-1">
            {busy ? t.busy : t.save}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="xl"
            disabled={busy}
            onClick={() => router.push("/")}
            className="w-full sm:flex-1"
          >
            {t.later}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
