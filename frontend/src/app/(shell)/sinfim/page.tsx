"use client";

import { FormEvent, useDeferredValue, useEffect, useState, useSyncExternalStore } from "react";
import { AuthResponse, authApi, ClassPreview, DetailsRequest, getClientId, getToken, MyClass } from "@/lib/api";
import { readInviteCodeFromUrl, rememberInviteCode } from "@/lib/classInvite";
import { GRADE_OPTIONS, getGrade, setGrade } from "@/lib/grade";
import { isPersonName } from "@/lib/username";
import { type Texts, useT } from "@/lib/lang";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button, { ButtonLink } from "@/components/ui/Button";
import { Star } from "@/components/ui/Ornament";
import AssignmentCard from "@/components/AssignmentCard";
import ClassLeaderboard from "@/components/ClassLeaderboard";
import PairStreakCard from "@/components/PairStreak";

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
    confirm: "Да, присоединиться",
    previewTitle: "Приглашение в класс",
    previewJoin: (n: string) => `Ты присоединишься к классу «${n}»`,
    previewSchool: (s: string) => `Школа: ${s}`,
    previewPupils: (n: number) => `Учеников: ${n}`,
    guestCode: (c: string) => `Код класса: ${c} — присоединишься после входа`,
    otherClass: "Это код другого класса — сначала выйди из текущего.",
    joining: "Подключаем…",
    checking: "Проверяем код…",
    retry: "Проверить ещё раз",
    previewFailed: "Не удалось проверить код (нет связи). Можно нажать «Присоединиться» — код проверит сервер.",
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
  en: {
    overline: "School",
    title: "My class",
    subtitle: "Enter the code from your teacher — and they will see how you practise.",
    loading: "Loading…",
    guestTitle: "Sign in first",
    guestHint: "Only a registered pupil can join a class: the teacher views progress by account.",
    signIn: "Sign in",
    signUp: "Sign up",
    codeLabel: "Class code",
    codeHint: "6 characters, the teacher writes it on the board. Case and spaces don't matter.",
    placeholder: "K7M3PX",
    join: "Join",
    confirm: "Yes, join",
    previewTitle: "Invitation to a class",
    previewJoin: (n: string) => `You will join the class "${n}"`,
    previewSchool: (s: string) => `School: ${s}`,
    previewPupils: (n: number) => `Pupils: ${n}`,
    guestCode: (c: string) => `Class code: ${c} — you will join after signing in`,
    otherClass: "This is the code of another class — leave the current one first.",
    joining: "Connecting…",
    checking: "Checking the code…",
    retry: "Check again",
    previewFailed: "Could not check the code (no connection). You can press \"Join\" — the server will check the code.",
    inClass: "You are in the class",
    school: "School",
    code: "Class code",
    leave: "Leave the class",
    leaveHint: "After leaving, the teacher will no longer see your progress. XP and rewards stay with you.",
    left: "You left the class. You can enter another code.",
    howTitle: "How it works",
    steps: [
      ["The teacher creates a class", "and gets a 6-character code."],
      ["You enter the code here", "once — and you are in the class."],
      ["The teacher sees progress", "XP, streak, quizzes and chats with ancestors. Only their own pupils."],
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
    confirm: "Ha, qo'shilish",
    previewTitle: "Sinfga taklif",
    previewJoin: (n: string) => `Sen «${n}» sinfiga qo'shilmoqchisan`,
    previewSchool: (s: string) => `Maktab: ${s}`,
    previewPupils: (n: number) => `O'quvchilar: ${n}`,
    guestCode: (c: string) => `Sinf kodi: ${c} — kirgandan so'ng qo'shilasan`,
    otherClass: "Bu boshqa sinf kodi — avval hozirgi sinfdan chiq.",
    joining: "Ulanmoqda…",
    checking: "Kod tekshirilmoqda…",
    retry: "Qayta tekshirish",
    previewFailed: "Kodni tekshirib bo'lmadi (aloqa yo'q). «Qo'shilish» tugmasini bossang ham bo'ladi — kodni server tekshiradi.",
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
    confirm: "Так, приєднатися",
    previewTitle: "Запрошення до класу",
    previewJoin: (n: string) => `Ти приєднаєшся до класу «${n}»`,
    previewSchool: (s: string) => `Школа: ${s}`,
    previewPupils: (n: number) => `Учнів: ${n}`,
    guestCode: (c: string) => `Код класу: ${c} — приєднаєшся після входу`,
    otherClass: "Це код іншого класу — спочатку вийди з поточного.",
    joining: "Підключаємо…",
    checking: "Перевіряємо код…",
    retry: "Перевірити ще раз",
    previewFailed: "Не вдалося перевірити код (немає зв'язку). Можна натиснути «Приєднатися» — код перевірить сервер.",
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

/*
  Ism so'rovi (B34). Ro'yxatdan o'tish qisqa — ism, familiya va maktab sinfga qo'shilganda
  so'raladi, shunda o'qituvchi hisobotda bolani taniydi. Istagan o'tkazib yuboradi.
*/
const DETAILS_TXT: Texts<{
  title: string;
  hint: string;
  firstName: string;
  lastName: string;
  school: string;
  schoolOptional: string;
  grade: string;
  gradeUnit: (n: number) => string;
  nameLetters: string;
  save: string;
  saving: string;
  skip: string;
  saved: string;
}> = {
  uz: {
    title: "O'qituvching seni tanishi uchun ismingni yoz",
    hint: "Ismingni faqat o'qituvching va loyiha xodimlari ko'radi. Sinfdoshlar taxallusingni ko'radi.",
    firstName: "Ism",
    lastName: "Familiya",
    school: "Maktab",
    schoolOptional: "ixtiyoriy",
    grade: "Sinf",
    gradeUnit: (n) => `${n}-sinf`,
    nameLetters: "Faqat harflar, chiziqcha va apostrof — raqamsiz.",
    save: "Saqlash",
    saving: "Saqlanmoqda…",
    skip: "O'tkazib yuborish",
    saved: "Rahmat! Endi o'qituvching seni taniydi.",
  },
  ru: {
    title: "Напиши имя, чтобы учитель тебя узнал",
    hint: "Имя видят только учитель и сотрудники проекта. Одноклассники видят твой псевдоним.",
    firstName: "Имя",
    lastName: "Фамилия",
    school: "Школа",
    schoolOptional: "по желанию",
    grade: "Класс",
    gradeUnit: (n) => `${n} класс`,
    nameLetters: "Только буквы, дефис и апостроф — без цифр.",
    save: "Сохранить",
    saving: "Сохраняем…",
    skip: "Пропустить",
    saved: "Спасибо! Теперь учитель тебя узнает.",
  },
  en: {
    title: "Write your name so the teacher knows you",
    hint: "Only the teacher and the project staff see the name. Classmates see your nickname.",
    firstName: "First name",
    lastName: "Last name",
    school: "School",
    schoolOptional: "optional",
    grade: "Grade",
    gradeUnit: (n) => `Grade ${n}`,
    nameLetters: "Only letters, hyphen and apostrophe — no digits.",
    save: "Save",
    saving: "Saving…",
    skip: "Skip",
    saved: "Thank you! Now the teacher will know you.",
  },
};

const SKIP_KEY = "tirik-details-skip";

function wasSkipped(): boolean {
  try {
    return sessionStorage.getItem(SKIP_KEY) === getClientId();
  } catch {
    return false;
  }
}

function DetailsAsk({ onDone }: { onDone: (saved: boolean) => void }) {
  const t = useT(DETAILS_TXT);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [school, setSchool] = useState("");
  const [grade, setGradeChoice] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Brauzerdagi sinf faqat effektda o'qiladi (serverda localStorage yo'q)
  useEffect(() => {
    const timer = window.setTimeout(() => setGradeChoice(getGrade()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const firstBad = firstName.trim().length > 0 && !isPersonName(firstName);
  const lastBad = lastName.trim().length > 0 && !isPersonName(lastName);
  const canSave =
    !busy && isPersonName(firstName) && isPersonName(lastName) && school.trim().length <= 120;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!canSave) return;
    setBusy(true);
    setError(null);
    const body: DetailsRequest = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(school.trim() ? { school: school.trim() } : {}),
      ...(grade ? { grade } : {}),
    };
    try {
      await authApi<AuthResponse>("/api/auth/me/details", { method: "PATCH", body: JSON.stringify(body) });
      if (grade) setGrade(grade);
      onDone(true);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  function skip() {
    try {
      sessionStorage.setItem(SKIP_KEY, getClientId());
    } catch {
      // saqlash yopiq — shu ochilishda yopiladi, keyingisida yana so'raladi
    }
    onDone(false);
  }

  const field =
    "mt-2 min-h-[56px] w-full rounded-md border bg-steel/70 px-4 py-3 text-base text-parchment outline-none transition-colors placeholder:text-dust/60";
  const label = "block font-display text-[10px] font-semibold uppercase tracking-[0.28em] text-zar/90";

  return (
    <Panel corners className="mt-6 p-6 sm:p-8">
      <form onSubmit={save} className="space-y-5" aria-label={t.title}>
        <h2 className="font-display text-base font-bold uppercase leading-snug tracking-[0.06em] text-marble sm:text-lg">
          {t.title}
        </h2>
        <p className="text-xs leading-relaxed text-dust">{t.hint}</p>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="det-first" className={label}>
              {t.firstName}
            </label>
            <input
              id="det-first"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              maxLength={60}
              autoComplete="given-name"
              aria-invalid={firstBad}
              className={`${field} ${firstBad ? "border-qon/70" : "border-zar/25 focus:border-zar/70"}`}
            />
            {firstBad && <p className="mt-2 text-xs text-[#e8a99f]">{t.nameLetters}</p>}
          </div>
          <div className="min-w-0">
            <label htmlFor="det-last" className={label}>
              {t.lastName}
            </label>
            <input
              id="det-last"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              maxLength={60}
              autoComplete="family-name"
              aria-invalid={lastBad}
              className={`${field} ${lastBad ? "border-qon/70" : "border-zar/25 focus:border-zar/70"}`}
            />
            {lastBad && <p className="mt-2 text-xs text-[#e8a99f]">{t.nameLetters}</p>}
          </div>
          <div className="min-w-0 sm:col-span-2">
            <label htmlFor="det-school" className={label}>
              {t.school} <span className="normal-case tracking-normal text-dust">({t.schoolOptional})</span>
            </label>
            <input
              id="det-school"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              maxLength={120}
              autoComplete="off"
              className={`${field} border-zar/25 focus:border-zar/70`}
            />
          </div>
        </div>

        <div>
          <p className={label}>{t.grade}</p>
          <div role="group" aria-label={t.grade} className="mt-2 flex flex-wrap gap-2">
            {GRADE_OPTIONS.map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={grade === g}
                aria-label={t.gradeUnit(g)}
                onClick={() => setGradeChoice(grade === g ? null : g)}
                className={`min-h-11 min-w-11 rounded-md border px-4 font-display text-base font-bold transition-colors ${
                  grade === g
                    ? "border-zar/80 bg-zar/15 text-zar-bright"
                    : "border-zar/25 bg-steel/60 text-marble hover:border-zar/60"
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-[#e0a094]">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-3 sm:flex-row-reverse">
          <Button type="submit" variant="zar" size="xl" disabled={!canSave} className="w-full sm:flex-1">
            {busy ? t.saving : t.save}
          </Button>
          <Button type="button" variant="ghost" size="xl" disabled={busy} onClick={skip} className="w-full sm:flex-1">
            {t.skip}
          </Button>
        </div>
      </form>
    </Panel>
  );
}

/** Manzil qatori tashqi do'kon sifatida o'qiladi (voqealar sahifasidagi kabi): useSearchParams Suspense talab qiladi. */
const NO_SUBSCRIBE = () => () => {};
const serverCode = () => "";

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
  /** null — bola hali yozmagan: maydon taklif havolasidagi (?kod=) qiymat bilan to'ladi. */
  const [typed, setTyped] = useState<string | null>(null);
  const urlCode = useSyncExternalStore(NO_SUBSCRIBE, readInviteCodeFromUrl, serverCode);
  const code = typed ?? tidyCode(urlCode);
  const deferredCode = useDeferredValue(code);
  const [preview, setPreview] = useState<{ code: string; data?: ClassPreview; error?: string; notFound?: boolean } | null>(
    null,
  );
  /** «Qayta tekshirish» bosilganda oshadi — xato keshlanmaydi, so'rov qayta yuboriladi. */
  const [recheck, setRecheck] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [justLeft, setJustLeft] = useState(false);
  /** Ism so'rovi (B34): "ask" — forma ko'rinadi, "saved" — rahmat, null — kerak emas. */
  const [details, setDetails] = useState<"ask" | "saved" | null>(null);
  const detailsT = useT(DETAILS_TXT);

  // Sinfdagi bola ismini yozmagan bo'lsa (qisqa ro'yxatdan o'tgan) — bir marta so'raymiz (B34)
  const inClass = Boolean(mine);
  useEffect(() => {
    if (!signedIn || !inClass || wasSkipped()) return;
    let alive = true;
    authApi<AuthResponse>("/api/auth/me")
      .then((me) => {
        if (alive && me.profile.detailsComplete === false) setDetails("ask");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [signedIn, inClass]);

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

  // Mehmon taklif bilan keldi: kirgandan/ro'yxatdan o'tgandan so'ng shu kodga qaytariladi
  useEffect(() => {
    // Faqat tozalangan kod (<= 8 belgi) saqlanadi: havoladagi uzun/begona qator sessionStorage ga tushmasin
    const clean = tidyCode(urlCode);
    if (signedIn === false && clean.length >= 6) rememberInviteCode(clean);
  }, [signedIn, urlCode]);

  // Qo'shilishdan oldin sinf nomi va maktabni ko'rsatamiz — kod adashgan bo'lsa shu yerda bilinadi
  useEffect(() => {
    if (!signedIn || mine || deferredCode.length < 6) return;
    let alive = true;
    authApi<ClassPreview>(`/api/classroom/preview/${encodeURIComponent(deferredCode)}`)
      .then((data) => alive && setPreview({ code: deferredCode, data }))
      .catch(
        (err: Error & { status?: number }) =>
          alive && setPreview({ code: deferredCode, error: err.message, notFound: err.status === 404 }),
      );
    return () => {
      alive = false;
    };
  }, [signedIn, mine, deferredCode, recheck]);

  /** Faqat hozirgi maydon qiymatiga tegishli natija — eskirgan javob ko'rsatilmaydi. */
  const current = preview && preview.code === code && code.length >= 6 ? preview : null;
  const otherClass = Boolean(mine && urlCode && tidyCode(urlCode) !== mine.code);
  /** Kod to'liq yozilgan, lekin javob hali kelmagan (yoki yangi qiymat kutilmoqda). */
  const checking = code.length >= 6 && !current;
  /** Tarmoq/5xx xatosi: kod noto'g'ri deb bo'lmaydi — serverning o'zi qo'shilishda tekshiradi. */
  const previewFailed = Boolean(current?.error && !current.notFound);
  const canJoin = Boolean(current?.data) || previewFailed;

  const join = async (e: FormEvent) => {
    e.preventDefault();
    if (!canJoin || busy) return;
    setBusy(true);
    setError(null);
    try {
      const joined = await authApi<MyClass>("/api/classroom/join", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setMine(joined);
      setTyped("");
      setPreview(null);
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
            {urlCode && (
              <p className="mx-auto mt-4 max-w-md rounded-sm border border-zar/40 bg-zar/10 px-4 py-3 text-sm text-zar-bright">
                {t.guestCode(tidyCode(urlCode))}
              </p>
            )}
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
          <>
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
            {otherClass && (
              <p role="status" className="mt-5 rounded-sm border border-zar/40 bg-zar/10 px-4 py-3 text-sm text-zar-bright">
                {t.otherClass}
              </p>
            )}
            <p className="mt-6 text-xs leading-relaxed text-dust">{t.leaveHint}</p>
            <div className="mt-4">
              <Button variant="steel" size="sm" onClick={leave} disabled={busy}>
                {t.leave}
              </Button>
            </div>
            {error && <p className="mt-3 text-xs text-[#e0a094]">{error}</p>}
          </Panel>
          {/* Ism so'rovi (B34): o'qituvchi hisobotda bolani taniydi; o'tkazib yuborish mumkin */}
          {details === "ask" && <DetailsAsk onDone={(saved) => setDetails(saved ? "saved" : null)} />}
          {details === "saved" && (
            <p role="status" className="mt-6 rounded-sm border border-zar/40 bg-zar/10 px-4 py-3 text-sm text-zar-bright">
              {detailsT.saved}
            </p>
          )}
          {/* Ustoz topshirig'i (B27): sinfdagi bolaga muddatli topshiriq, bo'lmasa karta chizilmaydi */}
          <AssignmentCard />
          {/* Juft seriya (B89): sinfdosh bilan umumiy olov */}
          <PairStreakCard inClass />
          {/* Sinf reytingi (B25): o'rin, haftalik podium va sinf ro'yxati */}
          <ClassLeaderboard />
          </>
        ) : (
          <Panel corners className="p-8">
            <form onSubmit={join} className="space-y-4">
              <label htmlFor="sinf-kodi" className="block text-[11px] font-semibold uppercase tracking-[0.3em] text-zar/90">
                {t.codeLabel}
              </label>
              <input
                id="sinf-kodi"
                value={code}
                onChange={(e) => {
                  setTyped(tidyCode(e.target.value));
                  setError(null);
                }}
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
              {/* aria-live konteyneri doim sahifada: ichidagi matn paydo bo'lganda skrinrider o'qiydi */}
              <div aria-live="polite">
                {checking && <p className="text-xs text-dust">{t.checking}</p>}
                {current?.data && (
                  <Panel tone="hollow" className="p-4 text-left">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-zar/90">{t.previewTitle}</p>
                    <p className="mt-2 font-display text-base font-bold text-marble">{t.previewJoin(current.data.nameUz)}</p>
                    <p className="mt-2 text-sm text-dust">
                      {current.data.schoolUz && <span className="mr-4">{t.previewSchool(current.data.schoolUz)}</span>}
                      <span>{t.previewPupils(current.data.pupils)}</span>
                    </p>
                  </Panel>
                )}
                {previewFailed && <p className="text-xs text-dust">{t.previewFailed}</p>}
              </div>
              {(error ?? current?.error) && (
                <p role="alert" className="text-sm text-[#e0a094]">
                  {error ?? current?.error}
                </p>
              )}
              {current?.error && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={() => {
                    setPreview(null);
                    setRecheck((n) => n + 1);
                  }}
                >
                  {t.retry}
                </Button>
              )}
              <Button type="submit" variant="zar" className="w-full min-h-[44px]" disabled={busy || !canJoin}>
                {busy ? t.joining : current?.data ? t.confirm : t.join}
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
