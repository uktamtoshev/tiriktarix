"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { API_URL, AuthResponse, Gender, api, getClientId, saveSession } from "@/lib/api";
import {
  Archetype,
  ArchetypeCode,
  archetypeName,
  archetypeTagline,
  archetypesOf,
  defaultArchetype,
  fetchArchetypes,
} from "@/lib/archetypes";
import { fetchRegions, OTHER_DISTRICT, Region, districtsOf } from "@/lib/regions";
import { isPersonName, suggestUsername, usernameProblem } from "@/lib/username";
import { GRADE_OPTIONS, getGrade, setGrade } from "@/lib/grade";
import { randomMascot } from "@/lib/mascots";
import { afterSignInPath } from "@/lib/classInvite";
import MascotPicker from "@/components/mascots/MascotPicker";
import { armWelcome } from "@/components/WelcomeCinematic";
import Character from "@/components/art/Character";
import SectionTitle from "@/components/ui/SectionTitle";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import { CornerFrame } from "@/components/ui/Ornament";
import RegisterSteps from "@/components/RegisterSteps";
import { isLastStep, RegisterRole, stepsFor, teacherPayload } from "@/lib/register";
import { useLang, useT, type Texts } from "@/lib/lang";

/*
  Viloyat va tuman NOMLARI tarjima qilinmaydi: ular atoqli ot va aynan shu
  holda bazaga yoziladi (regions.ts dagi izohga qarang). Bu yerda faqat
  yorliqlar, ko'rsatmalar va tugmalar tarjima qilinadi.
*/
const TXT = {
  ru: {
    genders: { MALE: "Мальчик", FEMALE: "Девочка" } as Record<Gender, string>,
    steps: {
      1: {
        overline: "Первый шаг",
        title: "Регистрация",
        subtitle: "Псевдоним и пароль — по всему сайту виден именно псевдоним.",
        label: "Аккаунт",
      },
      2: {
        overline: "Второй шаг",
        title: "О себе",
        subtitle:
          "Заполни, если хочешь — чтобы учитель узнал тебя в классе. Можно и позже.",
        label: "Данные",
      },
      3: {
        overline: "Третий шаг",
        title: "Выбери своего героя",
        subtitle: "Мальчик или девочка — тип выберешь следом.",
        label: "Герой",
      },
      4: {
        overline: "Четвёртый шаг",
        title: "Выбери тип",
        subtitle: "Все типы открыты и бесплатны. Его можно сменить в любой момент.",
        label: "Тип",
      },
      5: {
        overline: "Пятый шаг",
        title: "Выбери маскота",
        subtitle: "Это твой значок: его увидят учитель и одноклассники. Поменять можно в любой момент.",
        label: "Маскот",
      },
    },
    stepsAria: "Шаги регистрации",
    registerError: "Ошибка при регистрации",
    error: "Ошибка",
    username: "Псевдоним",
    usernamePlaceholder: "например: qaldirgoch_21",
    usernameTaken: "Этот псевдоним занят — придумай другой.",
    usernameFree: "Псевдоним свободен — можно брать!",
    usernameInvalid: (hint: string) =>
      `Только латинские буквы, цифры и _ (3–20 знаков). Без пробелов, апострофов и кириллицы.${hint ? ` Например: ${hint}` : ""}`,
    usernameHint:
      "На сайте будет виден именно этот псевдоним — и в рейтинге, и в беседе. 3–20 латинских букв, цифр или знаков подчёркивания.",
    password: "Пароль",
    passwordHint: "Минимум 6 знаков.",
    haveAccount: "У меня есть аккаунт",
    next: "Продолжить →",
    whoAreYou: "Кто ты",
    firstName: "Имя",
    nameLetters: "Только буквы, дефис и апостроф — без цифр и точек.",
    lastName: "Фамилия",
    birthDate: "Дата рождения",
    tooYoung: "Регистрация — с 5 лет.",
    years: (n: number) => `${n} лет`,
    dateHint: "День, месяц и год.",
    whereStudy: "Где ты учишься",
    region: "Область",
    district: "Район",
    pickRegionFirst: "Сначала выбери область.",
    choose: "— выбери —",
    otherDistrict: "Другой район",
    districtNamePlaceholder: "Напиши название своего района",
    districtNameAria: "Название района",
    school: "Школа",
    schoolHint: "Например: 45-я школа или название школы.",
    schoolPlaceholder: "45-maktab",
    firstNamePlaceholder: "Ulug'bek",
    lastNamePlaceholder: "Rahimov",
    privacyA: "Эти данные",
    privacyB: "не видны другим ученикам",
    privacyC:
      ": и в рейтинге, и в беседе остаётся твой псевдоним. Имя и школа нужны только твоему учителю и сотрудникам проекта.",
    back: "← Назад",
    missing: "Не заполнено:",
    missingFields: {
      firstName: "имя",
      lastName: "фамилия",
      birthDate: "дата рождения",
      region: "область",
      district: "район",
      school: "школа",
    } as Record<string, string>,
    busy: "Подождите…",
    start: "Начинаем!",
    skip: "Пропустить →",
    gradeLabel: "Класс",
    gradeUnit: (n: number) => `${n} класс`,
  },
  en: {
    genders: { MALE: "Boy", FEMALE: "Girl" } as Record<Gender, string>,
    steps: {
      1: {
        overline: "First step",
        title: "Sign up",
        subtitle: "A nickname and a password — the nickname is what shows across the whole site.",
        label: "Account",
      },
      2: {
        overline: "Second step",
        title: "About you",
        subtitle:
          "Fill it in if you like — so the teacher knows you in class. You can do it later too.",
        label: "Details",
      },
      3: {
        overline: "Third step",
        title: "Choose your hero",
        subtitle: "A boy or a girl — you pick the type next.",
        label: "Hero",
      },
      4: {
        overline: "Fourth step",
        title: "Choose a type",
        subtitle: "All types are open and free. You can change it at any time.",
        label: "Type",
      },
      5: {
        overline: "Fifth step",
        title: "Choose a mascot",
        subtitle: "This is your badge: the teacher and classmates will see it. You can change it at any time.",
        label: "Mascot",
      },
    },
    stepsAria: "Sign-up steps",
    registerError: "Sign-up error",
    error: "Error",
    username: "Nickname",
    usernamePlaceholder: "for example: qaldirgoch_21",
    usernameTaken: "This nickname is taken — think of another.",
    usernameFree: "The nickname is free — you can take it!",
    usernameInvalid: (hint: string) =>
      `Only Latin letters, digits and _ (3–20 characters). No spaces, apostrophes or Cyrillic.${hint ? ` For example: ${hint}` : ""}`,
    usernameHint:
      "This very nickname is shown on the site — in the ranking and in chats. 3–20 Latin letters, digits or underscores.",
    password: "Password",
    passwordHint: "At least 6 characters.",
    haveAccount: "I have an account",
    next: "Continue →",
    whoAreYou: "Who are you",
    firstName: "First name",
    nameLetters: "Only letters, hyphen and apostrophe — no digits or dots.",
    lastName: "Last name",
    birthDate: "Date of birth",
    tooYoung: "Sign-up is from age 5.",
    years: (n: number) => `${n} years`,
    dateHint: "Day, month and year.",
    whereStudy: "Where you study",
    region: "Region",
    district: "District",
    pickRegionFirst: "Pick a region first.",
    choose: "— choose —",
    otherDistrict: "Another district",
    districtNamePlaceholder: "Write the name of your district",
    districtNameAria: "District name",
    school: "School",
    schoolHint: "For example: school No. 45 or the school's name.",
    schoolPlaceholder: "45-maktab",
    firstNamePlaceholder: "Ulug'bek",
    lastNamePlaceholder: "Rahimov",
    privacyA: "This data is",
    privacyB: "not visible to other pupils",
    privacyC:
      ": your nickname stays both in the ranking and in chats. The name and school are needed only by your teacher and the project staff.",
    back: "← Back",
    missing: "Not filled in:",
    missingFields: {
      firstName: "first name",
      lastName: "last name",
      birthDate: "date of birth",
      region: "region",
      district: "district",
      school: "school",
    } as Record<string, string>,
    busy: "Please wait…",
    start: "Let's start!",
    skip: "Skip →",
    gradeLabel: "Grade",
    gradeUnit: (n: number) => `Grade ${n}`,
  },
  uz: {
    genders: { MALE: "O'g'il bola", FEMALE: "Qiz bola" } as Record<Gender, string>,
    steps: {
      1: {
        overline: "Birinchi qadam",
        title: "Ro'yxatdan o'tish",
        subtitle: "Taxallus va parol — sayt bo'ylab shu taxallus ko'rinadi.",
        label: "Hisob",
      },
      2: {
        overline: "Ikkinchi qadam",
        title: "O'zing haqingda",
        subtitle:
          "Istasang to'ldir — o'qituvching sinfda seni tanishi uchun. Keyin ham mumkin.",
        label: "Ma'lumotlar",
      },
      3: {
        overline: "Uchinchi qadam",
        title: "Qahramoningni tanla",
        subtitle: "O'g'il bolami yoki qiz bola — keyin tipini tanlaysan.",
        label: "Qahramon",
      },
      4: {
        overline: "To'rtinchi qadam",
        title: "Tipni tanla",
        subtitle: "Barcha tiplar ochiq va bepul. Uni keyin ham almashtirsa bo'ladi.",
        label: "Tip",
      },
      5: {
        overline: "Beshinchi qadam",
        title: "Maskotni tanla",
        subtitle: "Bu sening belging: uni o'qituvching va sinfdoshlaring ko'radi. Keyin ham almashtirsa bo'ladi.",
        label: "Maskot",
      },
    },
    stepsAria: "Ro'yxatdan o'tish qadamlari",
    registerError: "Ro'yxatdan o'tishda xatolik",
    error: "Xatolik",
    username: "Taxallus",
    usernamePlaceholder: "masalan: qaldirgoch_21",
    usernameTaken: "Bu taxallus band — boshqasini o'ylab top.",
    usernameFree: "Taxallus bo'sh — olsang bo'ladi!",
    usernameInvalid: (hint: string) =>
      `Faqat lotin harflari, raqam va _ (3–20 belgi). Bo'shliq, apostrof va kirill harflarisiz.${hint ? ` Masalan: ${hint}` : ""}`,
    usernameHint:
      "Saytda aynan shu taxallus ko'rinadi — reytingda ham, suhbatda ham. 3–20 ta lotin harfi, raqam yoki pastki chiziq.",
    password: "Parol",
    passwordHint: "Kamida 6 ta belgi.",
    haveAccount: "Hisobim bor",
    next: "Davom etish →",
    whoAreYou: "Sen kimsan",
    firstName: "Ism",
    nameLetters: "Faqat harflar, chiziqcha va apostrof — raqam va nuqtasiz.",
    lastName: "Familiya",
    birthDate: "Tug'ilgan sana",
    tooYoung: "Ro'yxatdan o'tish 5 yoshdan boshlanadi.",
    years: (n: number) => `${n} yosh`,
    dateHint: "Kun, oy va yil.",
    whereStudy: "Qayerda o'qiysan",
    region: "Viloyat",
    district: "Tuman",
    pickRegionFirst: "Avval viloyatni tanlang.",
    choose: "— tanlang —",
    otherDistrict: OTHER_DISTRICT,
    districtNamePlaceholder: "Tumaning nomini yoz",
    districtNameAria: "Tuman nomi",
    school: "Maktab",
    schoolHint: "Masalan: 45-maktab yoki maktab nomi.",
    schoolPlaceholder: "45-maktab",
    firstNamePlaceholder: "Ulug'bek",
    lastNamePlaceholder: "Rahimov",
    privacyA: "Bu ma'lumotlar",
    privacyB: "boshqa o'quvchilarga ko'rinmaydi",
    privacyC:
      ": reytingda ham, suhbatda ham taxallusing turadi. Ism va maktab faqat o'qituvching va loyiha xodimlari uchun kerak.",
    back: "← Orqaga",
    missing: "To'ldirilmagan:",
    missingFields: {
      firstName: "ism",
      lastName: "familiya",
      birthDate: "tug'ilgan sana",
      region: "viloyat",
      district: "tuman",
      school: "maktab",
    } as Record<string, string>,
    busy: "Kutib turing…",
    start: "Boshlaymiz!",
    skip: "O'tkazib yuborish →",
    gradeLabel: "Sinf",
    gradeUnit: (n: number) => `${n}-sinf`,
  },
  uk: {
    genders: { MALE: "Хлопчик", FEMALE: "Дівчинка" } as Record<Gender, string>,
    steps: {
      1: {
        overline: "Перший крок",
        title: "Реєстрація",
        subtitle: "Псевдонім і пароль — по всьому сайту видно саме псевдонім.",
        label: "Акаунт",
      },
      2: {
        overline: "Другий крок",
        title: "Про себе",
        subtitle:
          "Заповни, якщо хочеш — щоб учитель впізнав тебе в класі. Можна й пізніше.",
        label: "Дані",
      },
      3: {
        overline: "Третій крок",
        title: "Обери свого героя",
        subtitle: "Хлопчик чи дівчинка — тип обереш далі.",
        label: "Герой",
      },
      4: {
        overline: "Четвертий крок",
        title: "Обери тип",
        subtitle: "Усі типи відкриті й безкоштовні. Його можна змінити будь-коли.",
        label: "Тип",
      },
      5: {
        overline: "П'ятий крок",
        title: "Обери маскота",
        subtitle: "Це твій значок: його побачать учитель і однокласники. Змінити можна будь-коли.",
        label: "Маскот",
      },
    },
    stepsAria: "Кроки реєстрації",
    registerError: "Помилка під час реєстрації",
    error: "Помилка",
    username: "Псевдонім",
    usernamePlaceholder: "наприклад: qaldirgoch_21",
    usernameTaken: "Цей псевдонім зайнято — придумай інший.",
    usernameFree: "Псевдонім вільний — можна брати!",
    usernameInvalid: (hint: string) =>
      `Лише латинські літери, цифри та _ (3–20 знаків). Без пробілів, апострофів і кирилиці.${hint ? ` Наприклад: ${hint}` : ""}`,
    usernameHint:
      "На сайті буде видно саме цей псевдонім — і в рейтингу, і в бесіді. 3–20 латинських літер, цифр або знаків підкреслення.",
    password: "Пароль",
    passwordHint: "Щонайменше 6 знаків.",
    haveAccount: "У мене є акаунт",
    next: "Продовжити →",
    whoAreYou: "Хто ти",
    firstName: "Ім'я",
    nameLetters: "Лише літери, дефіс і апостроф — без цифр і крапок.",
    lastName: "Прізвище",
    birthDate: "Дата народження",
    tooYoung: "Реєстрація — з 5 років.",
    years: (n: number) => `${n} років`,
    dateHint: "День, місяць і рік.",
    whereStudy: "Де ти навчаєшся",
    region: "Область",
    district: "Район",
    pickRegionFirst: "Спершу обери область.",
    choose: "— обери —",
    otherDistrict: "Інший район",
    districtNamePlaceholder: "Напиши назву свого району",
    districtNameAria: "Назва району",
    school: "Школа",
    schoolHint: "Наприклад: 45-та школа або назва школи.",
    schoolPlaceholder: "45-maktab",
    firstNamePlaceholder: "Ulug'bek",
    lastNamePlaceholder: "Rahimov",
    privacyA: "Ці дані",
    privacyB: "не видно іншим учням",
    privacyC:
      ": і в рейтингу, і в бесіді лишається твій псевдонім. Ім'я та школа потрібні лише твоєму вчителю й співробітникам проєкту.",
    back: "← Назад",
    missing: "Не заповнено:",
    missingFields: {
      firstName: "ім'я",
      lastName: "прізвище",
      birthDate: "дата народження",
      region: "область",
      district: "район",
      school: "школа",
    } as Record<string, string>,
    busy: "Зачекайте…",
    start: "Починаємо!",
    skip: "Пропустити →",
    gradeLabel: "Клас",
    gradeUnit: (n: number) => `${n} клас`,
  },
};


/*
  «Men o'qituvchiman» yo'li (B52). Alohida lug'at: sahifaning asosiy TXT i uch tilli
  va katta, o'qituvchi matnlari esa faqat uz/ru.
*/
const TEACHER_TXT: Texts<{
  checkbox: string;
  hint: string;
  step2Title: string;
  step2Subtitle: string;
  submit: string;
  busy: string;
  usernameHint: string;
  whoAreYou: string;
  whereWork: string;
  privacy: string;
}> = {
  uz: {
    checkbox: "Men o'qituvchiman",
    hint: "O'qituvchi hisobi: maskot va qahramon yo'q, metodist tasdiqlagach o'qituvchi paneli ochiladi.",
    step2Title: "O'zingiz haqingizda",
    step2Subtitle:
      "Ism, familiya va maktab — metodist arizani shu bo'yicha tekshiradi. Bu ma'lumotlarni o'quvchilar ko'rmaydi.",
    submit: "Ariza yuborish",
    busy: "Yuborilmoqda…",
    usernameHint:
      "Bu taxallus bilan tizimga kirasiz. 3–20 ta lotin harfi, raqam yoki pastki chiziq.",
    whoAreYou: "Siz haqingizda",
    whereWork: "Qayerda ishlaysiz",
    privacy:
      "Bu ma'lumotlarni faqat metodist ko'radi; o'quvchilarga ko'rsatilmaydi va reytingda yo'q.",
  },
  ru: {
    checkbox: "Я учитель",
    hint: "Учительский аккаунт: без маскота и героя; после подтверждения методистом откроется панель учителя.",
    step2Title: "О вас",
    step2Subtitle:
      "Имя, фамилия и школа — методист проверит заявку по этим данным. Ученики этих данных не видят.",
    submit: "Отправить заявку",
    busy: "Отправляем…",
    usernameHint:
      "С этим логином вы будете входить на сайт. 3–20 латинских букв, цифр или знаков подчёркивания.",
    whoAreYou: "О вас",
    whereWork: "Где вы работаете",
    privacy:
      "Эти данные видит только методист; ученикам они не показываются, в рейтинге вас нет.",
  },
  en: {
    checkbox: "I am a teacher",
    hint: "A teacher account: no mascot or hero; after the methodologist confirms it, the teacher panel opens.",
    step2Title: "About you",
    step2Subtitle:
      "First name, last name and school — the methodologist will check the application by this data. Pupils do not see it.",
    submit: "Send the application",
    busy: "Sending…",
    usernameHint:
      "You will sign in to the site with this login. 3–20 Latin letters, digits or underscores.",
    whoAreYou: "About you",
    whereWork: "Where you work",
    privacy:
      "Only the methodologist sees this data; pupils do not see it, and you are not in the ranking.",
  },
};

const GENDERS: Gender[] = ["MALE", "FEMALE"];

type Step = 1 | 2 | 3 | 4 | 5;

const FIELD_CLASS =
  "mt-2 w-full rounded-md border border-zar/25 bg-steel/70 px-4 py-3 text-parchment outline-none transition-colors placeholder:text-dust/60 focus:border-zar/70";

/** Kiritilgan sanadan to'la yosh. Bola «necha yosh chiqdi» ni ko'rib tursin. */
function ageOf(iso: string): number | null {
  if (!iso) return null;
  const born = new Date(iso);
  if (Number.isNaN(born.getTime())) return null;
  const now = new Date();
  let years = now.getFullYear() - born.getFullYear();
  const monthDiff = now.getMonth() - born.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < born.getDate())) years--;
  return years;
}

/** Maydonlar guruhining sarlavhasi — shakl bir uyum input bo'lib qolmasin. */
function GroupTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-3 pt-2 font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/80">
      {children}
      <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-zar/35 to-transparent" />
    </p>
  );
}

const HINT_TONE = {
  dust: "text-dust",
  ok: "text-zar/90",
  warn: "text-[#e8a99f]",
} as const;

/** Bitta maydon: yorliq, maydonning o'zi va (kerak bo'lsa) qisqa izoh. */
function Field({
  id,
  label,
  hint,
  tone = "dust",
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  /** Izohning ohangi: oddiy, tasdiq (yosh chiqdi) yoki ogohlantirish. */
  tone?: keyof typeof HINT_TONE;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90"
      >
        {label}
      </label>
      {children}
      {hint && <p className={`mt-2 text-xs leading-relaxed ${HINT_TONE[tone]}`}>{hint}</p>}
    </div>
  );
}

export default function RegisterPage() {
  const t = useT(TXT);
  const { lang } = useLang();
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  // «Men o'qituvchiman» (B52): qisqa yo'l — faqat 1 va 2-qadam
  const [teacher, setTeacher] = useState(false);
  const role: RegisterRole = teacher ? "teacher" : "pupil";
  const tt = useT(TEACHER_TXT);
  // /boshlash dagi «Men o'qituvchiman» havolasi (?teacher=1) o'qituvchi yo'lini tayyor ochadi
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (new URLSearchParams(window.location.search).get("teacher") === "1") setTeacher(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<Gender>("MALE");
  const [archetype, setArchetype] = useState<ArchetypeCode>("oddiy-yigit");
  /*
    Maskot (V324) — boshlang'ich tanlov tasodifiy, lekin faqat brauzerda:
    serverda ham tasodif olinsa, gidratsiyada ikki xil rasm chiqadi.
  */
  const [mascot, setMascot] = useState<string | null>(null);
  useEffect(() => {
    const t0 = window.setTimeout(() => setMascot((m) => m ?? randomMascot()), 0);
    return () => window.clearTimeout(t0);
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Shaxsiy ma'lumotlar (V91)
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [region, setRegion] = useState("");
  const [district, setDistrict] = useState("");
  const [otherDistrict, setOtherDistrict] = useState("");
  /* Viloyatlar bazadan keladi (V106). Ro'yxat kelmasa shakl baribir ishlaydi:
     tumanlar ro'yxatida «Boshqa tuman» qoladi va bola nomini o'zi yozadi. */
  const [regions, setRegions] = useState<Region[]>([]);
  /* Tiplar ro'yxati bazadan (V107): nom va ta'rif u yerda, chizmasi esa
     kodda — shuning uchun `defaultArchetype` serverga bog'liq emas. */
  const [archetypes, setArchetypes] = useState<Archetype[]>([]);

  useEffect(() => {
    fetchRegions().then(setRegions);
    fetchArchetypes().then(setArchetypes);
  }, []);
  const [school, setSchool] = useState("");
  /* Sinf (B34) — ixtiyoriy chip; «Boshlash» oqimida tanlangan bo'lsa shu yerda tayyor turadi.
     Brauzer qiymati faqat effektda o'qiladi (serverda localStorage yo'q). */
  const [grade, setGradeChoice] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setGradeChoice((g) => g ?? getGrade()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  /*
    Taxallus bandligi BIRINCHI qadamda tekshiriladi. Ilgari bandlik faqat
    yakuniy yuborishda ma'lum bo'lardi — bola to'rt qadamni to'ldirib bo'lib,
    «Bu taxallus band» xatosiga urilardi. Endi yozayotganda darhol ko'rinadi.
    Tarmoq yiqilsa holat "unknown" bo'lib qoladi va yo'lni to'smaydi — yakuniy
    tekshiruv baribir serverda bor.
  */
  const [usernameTaken, setUsernameTaken] = useState<boolean | null>(null);

  /*
    FORMAT birinchi qadamda, mijozda tekshiriladi (`lib/username.ts`, qoida
    serverdagi bilan bir xil). Ilgari faqat uzunlik va bandlik qaralardi:
    kirill yoki apostrofli taxallus («Уктам», «G'ozal») shu qadamdan o'tib,
    to'rtinchi qadamda serverdan «3–20 ta harf…» xatosi bilan qaytardi.
  */
  const usernameIssue = usernameProblem(username);
  const usernameBadChars = username.trim().length > 0 && usernameIssue === "chars";

  useEffect(() => {
    const name = username.trim();
    // setState taymer ichida — effekt tanasida sinxron chaqirilmasin
    if (usernameProblem(name) !== null) {
      const reset = window.setTimeout(() => setUsernameTaken(null), 0);
      return () => window.clearTimeout(reset);
    }
    const timer = window.setTimeout(() => {
      api<{ valid: boolean; available: boolean }>(
        `/api/auth/username-available?username=${encodeURIComponent(name)}`
      )
        .then((r) => setUsernameTaken(r.valid ? !r.available : null))
        .catch(() => setUsernameTaken(null));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [username]);

  const canContinue = usernameIssue === null && password.length >= 6 && usernameTaken !== true;
  const districts = districtsOf(regions, region);
  /** «Boshqa tuman» tanlansa — tuman nomi qo'lda yoziladi. */
  const districtValue = district === OTHER_DISTRICT ? otherDistrict.trim() : district;
  const age = ageOf(birthDate);
  /* Nima to'ldirilmagani ochiq yoziladi: o'chirilgan tugma sababini
     aytmasa, bola qaysi maydonni o'tkazib yuborganini topa olmaydi. */
  /*
    Ism formati serverdagi qoida bilan (harflar, apostrof, chiziqcha) shu
    yerda tekshiriladi. Ilgari faqat uzunlik qaralardi: «Uktam1» ikkinchi
    qadamdan o'tib, beshinchi qadamda «Ism faqat harflardan iborat bo'lsin»
    xatosi bilan qaytardi — bola maskot tanlayotganda ism haqida eshitardi.
  */
  /* O'quvchida (B34) ism ixtiyoriy, lekin yozilgan bo'lsa format serverdagi bilan bir xil
     (bir belgi ham xato); o'qituvchida avvalgidek ikki belgidan tekshiriladi. */
  const nameMin = teacher ? 2 : 1;
  const firstNameBad = firstName.trim().length >= nameMin && !isPersonName(firstName);
  const lastNameBad = lastName.trim().length >= nameMin && !isPersonName(lastName);
  const missing = [
    firstName.trim().length < 2 && "firstName",
    lastName.trim().length < 2 && "lastName",
    !teacher && !birthDate && "birthDate",
    !region && "region",
    !districtValue && "district",
    school.trim().length < 2 && "school",
  ]
    .filter((x): x is string => typeof x === "string")
    .map((key) => t.missingFields[key]);
  // Yosh chegarasi serverda ham tekshiriladi — bu yerda oldindan aytiladi
  const tooYoung = !teacher && age !== null && age < 5;
  /* O'quvchida to'ldirilmagan maydon «Davom etish» ni to'smaydi (B34): faqat noto'g'ri format
     va 5 yoshdan kichiklik. O'qituvchi arizasida hammasi avvalgidek majburiy. */
  const canContinueDetails = (!teacher || missing.length === 0) && !tooYoung && !firstNameBad && !lastNameBad;
  const options = archetypesOf(archetypes, gender);

  /** Jins almashsa, tip ham yangi jinsning oddiy tipiga qaytadi. */
  function chooseGender(next: Gender) {
    setGender(next);
    setArchetype(defaultArchetype(next));
  }

  /** «O'tkazib yuborish» (B34): 2-qadam maydonlari tozalanadi (yarim yozilgani xato bermasin), sinf qoladi. */
  function skipDetails() {
    setFirstName("");
    setLastName("");
    setBirthDate("");
    setRegion("");
    setDistrict("");
    setOtherDistrict("");
    setSchool("");
    setStep(3);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          teacher
            ? teacherPayload({
                username,
                password,
                firstName,
                lastName,
                region,
                district: districtValue,
                school,
              })
            : {
                username: username.trim(),
                password,
                gender,
                archetype,
                mascot,
                // Bo'sh maydonlar yuborilmaydi (B34): server ularni keyin, sinfga qo'shilganda so'raydi
                ...(firstName.trim() ? { firstName: firstName.trim() } : {}),
                ...(lastName.trim() ? { lastName: lastName.trim() } : {}),
                ...(birthDate ? { birthDate } : {}),
                ...(region ? { region } : {}),
                ...(districtValue ? { district: districtValue } : {}),
                ...(school.trim() ? { school: school.trim() } : {}),
                ...(grade ? { grade } : {}),
                // Mehmon sifatida to'plagan XP yo'qolmasligi uchun
                anonymousClientId: getClientId(),
              }
        ),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(body?.message ?? t.registerError);
      }
      const auth = body as AuthResponse;
      saveSession(auth.token!, auth.clientId, auth.role, auth.teacherStatus);
      // Sinf qurilmada ham eslab qolinadi: bosh sahifa va sinovlar shu sinf davrini birinchi qo'yadi
      if (!teacher && grade) setGrade(grade);
      if (teacher) {
        // Ariza yuborildi: kinematik kirish bolalar uchun — o'qituvchi to'g'ri profilga
        // (u yerda ariza holati ko'rinadi), sinf taklifi esa unga taalluqli emas
        router.push("/profil");
        return;
      }
      // Ro'yxatdan o'tgach bir martalik kinematik kirish (WelcomeCinematic)
      armWelcome();
      // Sinf taklifi bilan kelgan bola — sinf ko'rinishiga qaytadi (B35)
      router.push(afterSignInPath());
    } catch (e) {
      setError(e instanceof Error ? e.message : t.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <SectionTitle
        overline={t.steps[step].overline}
        title={teacher && step === 2 ? tt.step2Title : t.steps[step].title}
        subtitle={teacher && step === 2 ? tt.step2Subtitle : t.steps[step].subtitle}
      />

      <RegisterSteps
        steps={stepsFor(role)}
        step={step}
        labels={{
          1: t.steps[1].label,
          2: t.steps[2].label,
          3: t.steps[3].label,
          4: t.steps[4].label,
          5: t.steps[5].label,
        }}
        ariaLabel={t.stepsAria}
      />

      {error && (
        <Panel tone="hollow" className="p-4 text-center">
          <p className="text-sm text-[#e8a99f]">{error}</p>
        </Panel>
      )}

      {step === 1 && (
        <Panel corners girih className="tt-reveal mx-auto max-w-3xl space-y-5 p-7 sm:p-9">
          <div>
            <label
              htmlFor="username"
              className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90"
            >
              {t.username}
            </label>
            <input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={20}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="next"
              placeholder={t.usernamePlaceholder}
              aria-invalid={usernameTaken === true || usernameBadChars}
              className={`mt-2 w-full rounded-md border bg-steel/70 px-4 py-3 text-parchment outline-none transition-colors placeholder:text-dust/60 ${
                usernameTaken === true || usernameBadChars
                  ? "border-qon/70 focus:border-qon"
                  : "border-zar/25 focus:border-zar/70"
              }`}
            />
            {usernameBadChars ? (
              <p role="alert" className="mt-2 text-xs leading-relaxed text-[#e8a99f]">
                {t.usernameInvalid(suggestUsername(username))}
              </p>
            ) : usernameTaken === true ? (
              <p className="mt-2 text-xs leading-relaxed text-[#e8a99f]">{t.usernameTaken}</p>
            ) : usernameTaken === false ? (
              <p className="mt-2 text-xs leading-relaxed text-zar/90">{t.usernameFree}</p>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-dust">{teacher ? tt.usernameHint : t.usernameHint}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90"
            >
              {t.password}
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              enterKeyHint="next"
              className="mt-2 w-full rounded-md border border-zar/25 bg-steel/70 px-4 py-3 text-parchment outline-none transition-colors focus:border-zar/70"
            />
            <p className="mt-2 text-xs text-dust">{t.passwordHint}</p>
          </div>

          {/* O'qituvchi yo'li (B52): 2 qadam, qahramon va maskotsiz */}
          <label
            htmlFor="teacher"
            className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-zar/20 bg-steel/40 p-3"
          >
            <input
              id="teacher"
              type="checkbox"
              checked={teacher}
              onChange={(e) => setTeacher(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-[#c8a247]"
            />
            <span>
              <span className="block font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-zar/90">
                {tt.checkbox}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-dust">{tt.hint}</span>
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <Link
              href="/kirish"
              className="inline-flex min-h-11 items-center font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-zar"
            >
              {t.haveAccount}
            </Link>
            <Button variant="zar" size="md" disabled={!canContinue} onClick={() => setStep(2)}>
              {t.next}
            </Button>
          </div>
        </Panel>
      )}

      {/*
        ===================== Shaxsiy ma'lumotlar (V91) =====================
        Bu yerda bolaning HAQIQIY ismi so'raladi — maktab bilan ishlash uchun.
        Shuning uchun shakl ostida ochiq yoziladi: bu ma'lumotlarni boshqa
        o'quvchilar ko'rmaydi, saytda taxallus qoladi.
      */}
      {step === 2 && (
        <Panel corners girih className="tt-reveal mx-auto max-w-3xl space-y-6 p-7 sm:p-9">
          <GroupTitle>{teacher ? tt.whoAreYou : t.whoAreYou}</GroupTitle>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="firstName" label={t.firstName} hint={firstNameBad ? t.nameLetters : undefined} tone={firstNameBad ? "warn" : "dust"}>
              <input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                maxLength={60}
                autoComplete="given-name"
                placeholder={t.firstNamePlaceholder}
                aria-invalid={firstNameBad}
                className={FIELD_CLASS}
              />
            </Field>

            <Field id="lastName" label={t.lastName} hint={lastNameBad ? t.nameLetters : undefined} tone={lastNameBad ? "warn" : "dust"}>
              <input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                maxLength={60}
                autoComplete="family-name"
                placeholder={t.lastNamePlaceholder}
                aria-invalid={lastNameBad}
                className={FIELD_CLASS}
              />
            </Field>

            {!teacher && (
              <Field
                id="birthDate"
                label={t.birthDate}
                hint={tooYoung ? t.tooYoung : age !== null ? t.years(age) : t.dateHint}
                tone={tooYoung ? "warn" : age !== null ? "ok" : "dust"}
              >
                <input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                  className={FIELD_CLASS}
                />
              </Field>
            )}

            {/* Sinf (B34): ixtiyoriy chip — bosh sahifada shu sinf davri birinchi bo'ladi */}
            {!teacher && (
              <div className="sm:col-span-2">
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.28em] text-zar/90">
                  {t.gradeLabel}
                </p>
                <div role="group" aria-label={t.gradeLabel} className="mt-2 flex flex-wrap gap-2">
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
            )}
          </div>

          <GroupTitle>{teacher ? tt.whereWork : t.whereStudy}</GroupTitle>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="region" label={t.region}>
              <select
                id="region"
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value);
                  setDistrict("");
                  setOtherDistrict("");
                }}
                className={FIELD_CLASS}
              >
                <option value="">{t.choose}</option>
                {regions.map((r) => (
                  <option key={r.nameUz} value={r.nameUz}>
                    {r.nameUz}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              id="district"
              label={t.district}
              hint={region ? undefined : t.pickRegionFirst}
            >
              <select
                id="district"
                value={district}
                disabled={!region}
                onChange={(e) => setDistrict(e.target.value)}
                className={`${FIELD_CLASS} disabled:opacity-50`}
              >
                <option value="">{t.choose}</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d === OTHER_DISTRICT ? t.otherDistrict : d}
                  </option>
                ))}
              </select>
              {district === OTHER_DISTRICT && (
                <input
                  value={otherDistrict}
                  onChange={(e) => setOtherDistrict(e.target.value)}
                  maxLength={80}
                  placeholder={t.districtNamePlaceholder}
                  aria-label={t.districtNameAria}
                  className={`${FIELD_CLASS} mt-2`}
                />
              )}
            </Field>

            <Field id="school" label={t.school} hint={t.schoolHint}>
              <input
                id="school"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                maxLength={120}
                enterKeyHint="done"
                placeholder={t.schoolPlaceholder}
                className={FIELD_CLASS}
              />
            </Field>
          </div>

          <p className="border-t border-steel-2 pt-4 text-xs leading-relaxed text-dust">
            {teacher ? (
              tt.privacy
            ) : (
              <>
                {t.privacyA} <span className="text-zar/90">{t.privacyB}</span>
                {t.privacyC}
              </>
            )}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <button
              onClick={() => setStep(1)}
              className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-zar"
            >
              {t.back}
            </button>
            <div className="flex flex-wrap items-center gap-4">
              {teacher && missing.length > 0 && (
                <p className="text-xs text-dust/80">
                  {t.missing} <span className="text-zar/90">{missing.join(", ")}</span>
                </p>
              )}
              {!teacher && (
                <Button variant="ghost" size="md" className="min-h-11" onClick={skipDetails}>
                  {t.skip}
                </Button>
              )}
              {isLastStep(role, 2) ? (
                <Button
                  variant="zar"
                  size="md"
                  disabled={!canContinueDetails || busy}
                  onClick={submit}
                >
                  {busy ? tt.busy : tt.submit}
                </Button>
              ) : (
                <Button
                  variant="zar"
                  size="md"
                  disabled={!canContinueDetails}
                  onClick={() => setStep(3)}
                >
                  {t.next}
                </Button>
              )}
            </div>
          </div>
        </Panel>
      )}

      {step === 3 && (
        <div className="space-y-8">
          <div className="mx-auto grid max-w-3xl gap-5 sm:grid-cols-2">
            {GENDERS.map((code) => {
              const active = gender === code;
              return (
                <button
                  key={code}
                  onClick={() => chooseGender(code)}
                  aria-pressed={active}
                  className={`tt-steel-surface relative flex flex-col items-center overflow-hidden rounded-lg border p-6 transition-all duration-500 ease-tt ${
                    active ? "border-zar/80 -translate-y-1" : "border-zar/25 hover:border-zar/50"
                  }`}
                  style={{ boxShadow: "var(--tt-shadow-niche), var(--tt-inset-gleam)" }}
                >
                  {active && <CornerFrame />}
                  <Character
                    gender={code}
                    archetype={defaultArchetype(code)}
                    equipped={{ BODY: "oddiy-chopon", HEAD: "doppi" }}
                    size={150}
                  />
                  <span
                    className={`mt-4 font-display text-sm font-bold uppercase tracking-[0.14em] ${
                      active ? "text-zar-bright" : "text-marble"
                    }`}
                  >
                    {t.genders[code]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => setStep(2)}
              className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-zar"
            >
              {t.back}
            </button>
            <Button variant="zar" size="md" onClick={() => setStep(4)}>
              {t.next}
            </Button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="space-y-8">
          {/*
            Beshta kartochka — har birida qahramon TO'LIQ BO'YDA.
            Mobilda gorizontal svayp, kengroq ekranda 5 ustunli tarmoq.
          */}
          <div className="tt-no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
            {options.map((option) => {
              const active = archetype === option.code;
              return (
                <button
                  key={option.code}
                  onClick={() => setArchetype(option.code)}
                  aria-pressed={active}
                  className={`tt-steel-surface relative flex w-[15rem] shrink-0 snap-center flex-col items-center overflow-hidden rounded-lg border p-4 transition-all duration-500 ease-tt sm:w-auto ${
                    active ? "border-zar/80 sm:-translate-y-1" : "border-zar/25 hover:border-zar/50"
                  }`}
                  style={{ boxShadow: "var(--tt-shadow-niche), var(--tt-inset-gleam)" }}
                >
                  {active && <CornerFrame />}
                  {/* Jihozsiz — shunda tipning o'z libosi va bosh kiyimi ko'rinadi */}
                  <Character gender={option.gender} archetype={option.code} size={132} />
                  <span
                    className={`mt-3 font-display text-xs font-bold uppercase tracking-[0.1em] ${
                      active ? "text-zar-bright" : "text-marble"
                    }`}
                  >
                    {archetypeName(archetypes, option.code, lang)}
                  </span>
                  <span className="mt-2 text-center text-[11px] leading-relaxed text-dust">
                    {archetypeTagline(option, lang)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => setStep(3)}
              className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-zar"
            >
              {t.back}
            </button>
            <Button variant="zar" size="md" onClick={() => setStep(5)}>
              {t.next}
            </Button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-8">
          <Panel corners girih className="p-6 sm:p-8">
            <MascotPicker value={mascot} onChange={setMascot} />
          </Panel>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              onClick={() => setStep(4)}
              className="font-display text-[11px] font-semibold uppercase tracking-[0.2em] text-dust transition-colors hover:text-zar"
            >
              {t.back}
            </button>
            <Button variant="zar" size="lg" sweep disabled={busy || !mascot} onClick={submit}>
              {busy ? t.busy : t.start}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
