"use client";

import { FormEvent, useEffect, useState } from "react";
import { authApi, getToken, MyClass } from "@/lib/api";
import { useT } from "@/lib/lang";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import { Star } from "@/components/ui/Ornament";

const TXT = {
  ru: {
    overline: "Школа",
    title: "Мой класс",
    subtitle: "Введи код от учителя — и он увидит, как ты занимаешься.",
    loading: "Загрузка…",
    guestTitle: "Сначала войди в аккаунт",
    guestHint: "К классу присоединяется только зарегистрированный ученик: учитель смотрит успехи по аккаунту.",
    signIn: "Войти",
    signUp: "Регистрация",
    codeLabel: "Код класса",
    codeHint: "6 символов, учитель пишет его на доске. Регистр и пробелы не важны.",
    placeholder: "K7M3PX",
    join: "Присоединиться",
    joining: "Подключаем…",
    inClass: "Ты в классе",
    school: "Школа",
    code: "Код класса",
    leave: "Выйти из класса",
    leaveHint: "После выхода учитель перестанет видеть твои успехи. XP и награды останутся с тобой.",
    left: "Ты вышел из класса. Можно ввести другой код.",
    howTitle: "Как это работает",
    steps: [
      ["Учитель создаёт класс", "и получает код из 6 символов."],
      ["Ты вводишь код здесь", "один раз — и ты в классе."],
      ["Учитель видит успехи", "XP, серию, тесты и беседы с предками. Только своих учеников."],
    ] as [string, string][],
  },
  uz: {
    overline: "Maktab",
    title: "Mening sinfim",
    subtitle: "O'qituvching bergan kodni kirit — u sening qanday shug'ullanayotganingni ko'radi.",
    loading: "Yuklanmoqda…",
    guestTitle: "Avval hisobingga kir",
    guestHint: "Sinfga faqat ro'yxatdan o'tgan o'quvchi qo'shiladi: o'qituvchi yutuqlarni hisob bo'yicha ko'radi.",
    signIn: "Kirish",
    signUp: "Ro'yxatdan o'tish",
    codeLabel: "Sinf kodi",
    codeHint: "6 belgi, o'qituvchi uni doskaga yozadi. Katta-kichik harf va probel farq qilmaydi.",
    placeholder: "K7M3PX",
    join: "Qo'shilish",
    joining: "Ulanmoqda…",
    inClass: "Sen sinfdasan",
    school: "Maktab",
    code: "Sinf kodi",
    leave: "Sinfdan chiqish",
    leaveHint: "Chiqqaningdan so'ng o'qituvchi yutuqlaringni ko'rmaydi. XP va nishonlar o'zingda qoladi.",
    left: "Sinfdan chiqding. Boshqa kod kiritsang bo'ladi.",
    howTitle: "Bu qanday ishlaydi",
    steps: [
      ["O'qituvchi sinf yaratadi", "va 6 belgili kod oladi."],
      ["Sen kodni shu yerda kiritasan", "bir marta — va sinfdasan."],
      ["O'qituvchi yutuqlarni ko'radi", "XP, seriya, testlar va ajdodlar bilan suhbatlar. Faqat o'z o'quvchilarini."],
    ] as [string, string][],
  },
  uk: {
    overline: "Школа",
    title: "Мій клас",
    subtitle: "Введи код від учителя — і він побачить, як ти займаєшся.",
    loading: "Завантаження…",
    guestTitle: "Спочатку увійди в акаунт",
    guestHint: "До класу приєднується лише зареєстрований учень: учитель дивиться успіхи за акаунтом.",
    signIn: "Увійти",
    signUp: "Реєстрація",
    codeLabel: "Код класу",
    codeHint: "6 символів, учитель пише його на дошці. Регістр і пробіли не важливі.",
    placeholder: "K7M3PX",
    join: "Приєднатися",
    joining: "Підключаємо…",
    inClass: "Ти в класі",
    school: "Школа",
    code: "Код класу",
    leave: "Вийти з класу",
    leaveHint: "Після виходу вчитель перестане бачити твої успіхи. XP і нагороди залишаться з тобою.",
    left: "Ти вийшов із класу. Можна ввести інший код.",
    howTitle: "Як це працює",
    steps: [
      ["Учитель створює клас", "і отримує код із 6 символів."],
      ["Ти вводиш код тут", "один раз — і ти в класі."],
      ["Учитель бачить успіхи", "XP, серію, тести й бесіди з предками. Лише своїх учнів."],
    ] as [string, string][],
  },
};

/** Bola yozgan kodni doskadagi ko'rinishga keltiradi: katta harf, probel va tiresiz. */
function tidyCode(raw: string): string {
  return raw.toUpperCase().replace(/[\s-]/g, "").slice(0, 8);
}

/**
 * «Mening sinfim» — sinfga kod bilan qo'shilish sahifasi (V320 modeli).
 *
 * Ilgari bu forma profil ichida yashirin bo'lim edi; o'qituvchi «kodni
 * kiriting» deganda bola qayerga borishni bilmasdi. Endi alohida manzil
 * bor (/sinfim), uni doskaga yozib ko'rsatish mumkin. Mehmonga forma
 * ko'rsatilmaydi — sinfga faqat hisobi bor bola qo'shiladi.
 */
export default function SinfimPage() {
  const t = useT(TXT);
  /** null — hali tekshirilmadi (SSR da token yo'q, effektgacha kutamiz). */
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [mine, setMine] = useState<MyClass | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [justLeft, setJustLeft] = useState(false);

  useEffect(() => {
    // Token faqat brauzerda bor (localStorage) — holat effektda, lekin
    // sinxron emas: bitta yuklash zanjiri oxirida yoziladi.
    let alive = true;
    const ok = Boolean(getToken());
    const load = ok ? authApi<MyClass | null>("/api/classroom/mine").catch(() => null) : Promise.resolve(null);
    load.then((klass) => {
      if (!alive) return;
      setSignedIn(ok);
      setMine(klass);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const join = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const joined = await authApi<MyClass>("/api/classroom/join", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setMine(joined);
      setCode("");
      setJustLeft(false);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const leave = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await authApi("/api/classroom/leave", { method: "DELETE" });
      setMine(null);
      setJustLeft(true);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const inputClass =
    "w-full rounded-sm border border-steel-2 bg-obsidian/60 px-4 py-4 text-center font-mono text-2xl uppercase tracking-[0.45em] text-marble outline-none transition-colors placeholder:text-dust/40 focus:border-zar/70 sm:text-3xl";

  return (
    <div className="mx-auto max-w-2xl">
      <SectionTitle overline={t.overline} title={t.title} subtitle={t.subtitle} />

      <div className="mt-10">
        {signedIn === null || loading ? (
          <Panel className="p-8 text-center text-sm text-dust" aria-busy>
            {t.loading}
          </Panel>
        ) : !signedIn ? (
          <Panel corners className="p-8 text-center">
            <p className="font-display text-base font-bold uppercase tracking-[0.08em] text-marble">{t.guestTitle}</p>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-dust">{t.guestHint}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/kirish" variant="zar" size="sm">
                {t.signIn}
              </ButtonLink>
              <ButtonLink href="/royxat" variant="ghost" size="sm">
                {t.signUp}
              </ButtonLink>
            </div>
          </Panel>
        ) : mine ? (
          <Panel corners className="p-8">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
              <Star className="h-3 w-3" />
              {t.inClass}
            </p>
            <p className="mt-3 font-display text-2xl font-bold uppercase text-marble sm:text-3xl">{mine.nameUz}</p>
            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              {mine.schoolUz && (
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.24em] text-dust">{t.school}</dt>
                  <dd className="mt-1 text-marble">{mine.schoolUz}</dd>
                </div>
              )}
              <div>
                <dt className="text-[10px] font-semibold uppercase tracking-[0.24em] text-dust">{t.code}</dt>
                <dd className="mt-1 font-mono text-lg tracking-[0.3em] text-zar-bright">{mine.code}</dd>
              </div>
            </dl>
            <p className="mt-6 text-xs leading-relaxed text-dust">{t.leaveHint}</p>
            <div className="mt-4">
              <Button variant="steel" size="sm" onClick={leave} disabled={busy}>
                {t.leave}
              </Button>
            </div>
            {error && <p className="mt-3 text-xs text-[#e0a094]">{error}</p>}
          </Panel>
        ) : (
          <Panel corners className="p-8">
            <form onSubmit={join} className="space-y-4">
              <label htmlFor="sinf-kodi" className="block text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
                {t.codeLabel}
              </label>
              <input
                id="sinf-kodi"
                value={code}
                onChange={(e) => setCode(tidyCode(e.target.value))}
                placeholder={t.placeholder}
                maxLength={8}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                autoFocus
                className={inputClass}
              />
              <p className="text-xs leading-relaxed text-dust">{t.codeHint}</p>
              {justLeft && <p className="text-xs text-zar/85">{t.left}</p>}
              {error && (
                <p role="alert" className="text-sm text-[#e0a094]">
                  {error}
                </p>
              )}
              <Button type="submit" variant="zar" className="w-full" disabled={busy || !code.trim()}>
                {busy ? t.joining : t.join}
              </Button>
            </form>
          </Panel>
        )}
      </div>

      <section className="mt-14">
        <h2 className="flex items-center gap-2.5 font-display text-sm font-bold uppercase tracking-[0.24em] text-zar/85">
          <Star className="h-3.5 w-3.5" />
          {t.howTitle}
        </h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {t.steps.map(([head, body], i) => (
            <li key={head} className="rounded-sm border border-steel-2 bg-steel/40 p-5">
              <span className="font-display text-2xl font-bold text-zar/70">{i + 1}</span>
              <p className="mt-2 font-display text-xs font-bold uppercase tracking-[0.08em] text-marble">{head}</p>
              <p className="mt-2 text-xs leading-relaxed text-dust">{body}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
