"use client";

import Link from "next/link";
import { useT } from "@/lib/lang";
import { AdminButton, AdminCard, Pill } from "@/components/admin/ui";

type Block = { range: string; title: string; steps: string[]; href: string; link: string };

const TXT = {
  uz: {
    overline: "Qo'llanma",
    title: "Birinchi dars 45 daqiqada",
    lead: "Sinf bilan birinchi uchrashuv uchun tayyor reja: proyektor, doskadagi kod va bitta o'yin. Bolalarning telefoni shart emas.",
    print: "Chop etish",
    prepTitle: "Darsdan oldin",
    prep: [
      "Proyektor yoki katta ekran ulangan, sayt ochiladi",
      "O'qituvchi panelida sinf yaratilgan — 6 belgili kod doskaga yozilgan",
      "Dars mavzusi tanlangan (masalan, Amir Temur davri)",
      "2–4 jamoaga bo'linish tayyor — jamoa nomlari doskada",
    ],
    planTitle: "Dars rejasi",
    openLabel: "Ochish:",
    blocks: [
      {
        range: "0–5 daqiqa",
        title: "Sayt nima? Ajdod bilan suhbat namoyishi",
        steps: [
          "Proyektorda ajdodlar zalini oching va bitta qahramonni tanlang",
          "Sinfdan savol so'rang va ajdodning javobini birgalikda o'qing",
          "Ayting: ajdod faqat tasdiqlangan tarixiy kartochkalarga tayanadi",
        ],
        href: "/qahramonlar/amir-temur",
        link: "/qahramonlar/amir-temur",
      },
      {
        range: "5–15 daqiqa",
        title: "Sinf kodi, bolalar kiradi",
        steps: [
          "Doskadagi kodni ko'rsating — bolalar saytda «Mening sinfim» sahifasiga kiritadi",
          "Telefoni yo'q bolalar qo'shnisi bilan bitta qurilmada o'tiradi",
          "Panelda sinf sahifasini yangilab, qo'shilganlarni sanang",
        ],
        href: "/sinfim",
        link: "/sinfim",
      },
      {
        range: "15–35 daqiqa",
        title: "Sinf jangi",
        steps: [
          "2–4 jamoa tuzing, o'yinni panelda boshlang",
          "Savollar proyektorda — jamoalar muhokama qilib javob beradi",
          "Oxirida g'oliblarni e'lon qiling va eng qiyin savolni birgalikda tahlil qiling",
        ],
        href: "/oqituvchi/jang",
        link: "/oqituvchi/jang",
      },
      {
        range: "35–45 daqiqa",
        title: "Yakun: kunlik topshiriqlar va uy vazifasi",
        steps: [
          "Bosh sahifadagi «Bugun» blokini ko'rsating: kunlik topshiriqlar va sandiq (blok o'quvchi hisobida yoki bitta sinovdan keyin chiqadi)",
          "Uy vazifasi: bitta sinov yechish va ajdodga savol berish",
          "Ertaga sinf sahifasida kim shug'ullanganini ko'ring",
        ],
        href: "/testlar",
        link: "/testlar",
      },
    ] as Block[],
    faqTitle: "Tez-tez beriladigan savollar",
    faq: [
      ["Bolada telefon yo'q — nima qilamiz?", "«Sinf jangi» bitta ekranda o'ynaladi, bolalarning qurilmasi kerak emas. Saytga kirishda ikki bola bitta telefon yoki kompyuterdan foydalanishi mumkin."],
      ["Bola kodni noto'g'ri kiritdi", "Katta-kichik harf, probel va tire e'tiborga olinmaydi, 0 bilan O, 1 bilan I adashishi o'zi to'g'rilanadi. Baribir topilmasa, bola aniq xabar ko'radi — kodni doskadan qayta ko'chirsin."],
      ["Bola parolini unutdi", "Siz yaratgan hisoblar uchun sinf sahifasida «O'quvchilar qo'shish / loginlar» bo'limida «Parolni tiklash» yangi parol beradi. Bola o'zi ochgan hisobda esa taxallus orqali kirish mumkin."],
      ["Internet sekin — nima qilish kerak?", "Sayt oxirida «Engil rejim» tugmasi bor: u animatsiya va xiralashtirishni o'chiradi, mazmun o'zgarmaydi. Sust qurilmada rejim o'zi yonadi."],
      ["Hisobot nimani ko'rsatadi?", "Har bir bola uchun XP, kunlar seriyasi, testlar natijasi va oxirgi faollik; butun sinf uchun to'rt haftalik faollik va eng zaif mavzu — darsda shuni takrorlang."],
      ["XP qanday beriladi?", "Testdan XP faqat birinchi urinish uchun: to'g'ri javoblar 80 % va undan ko'p bo'lsa OSON 15, O'RTA 25, QIYIN 35 XP; 50 % va undan ko'p bo'lsa kamroq. Qayta yechish — mashq, XP bermaydi."],
      ["Bola ajdod bilan nimani gaplashadi?", "Ajdod faqat metodist-tarixchi tasdiqlagan kartochkalarga tayanib javob beradi. Kartochkada javob bo'lmasa, u «Bu haqda tarix sukut saqlaydi» deydi va to'qimaydi."],
      ["Ma'lumotlar maxfiyligi", "Bolaning haqiqiy ismi va familiyasi faqat o'z o'qituvchisiga ko'rinadi, saytda taxallus ishlatiladi. Saytda reklama yo'q, e-mail yig'ilmaydi."],
    ] as [string, string][],
    back: "← Sinflar",
  },
  ru: {
    overline: "Памятка",
    title: "Первый урок за 45 минут",
    lead: "Готовый план первой встречи с классом: проектор, код на доске и одна игра. Телефоны у детей не обязательны.",
    print: "Распечатать",
    prepTitle: "Перед уроком",
    prep: [
      "Проектор или большой экран подключён, сайт открывается",
      "В панели учителя создан класс — 6-значный код написан на доске",
      "Тема урока выбрана (например, эпоха Амира Темура)",
      "Разделение на 2–4 команды готово — названия команд на доске",
    ],
    planTitle: "План урока",
    openLabel: "Открыть:",
    blocks: [
      {
        range: "0–5 минут",
        title: "Что такое сайт? Показ беседы с предком",
        steps: [
          "Откройте на проекторе зал предков и выберите одного героя",
          "Задайте вопрос от класса и вместе прочитайте ответ предка",
          "Скажите: предок опирается только на подтверждённые исторические карточки",
        ],
        href: "/qahramonlar/amir-temur",
        link: "/qahramonlar/amir-temur",
      },
      {
        range: "5–15 минут",
        title: "Код класса, дети заходят",
        steps: [
          "Покажите код на доске — дети вводят его на сайте на странице «Мой класс»",
          "Дети без телефона садятся с соседом за одно устройство",
          "Обновите страницу класса в панели и посчитайте, кто присоединился",
        ],
        href: "/sinfim",
        link: "/sinfim",
      },
      {
        range: "15–35 минут",
        title: "Битва класса",
        steps: [
          "Разделите класс на 2–4 команды и запустите игру в панели",
          "Вопросы на проекторе — команды обсуждают и отвечают",
          "В конце объявите победителей и вместе разберите самый трудный вопрос",
        ],
        href: "/oqituvchi/jang",
        link: "/oqituvchi/jang",
      },
      {
        range: "35–45 минут",
        title: "Итог: задания дня и домашнее задание",
        steps: [
          "Покажите блок «Сегодня» на главной: задания дня и сундук (блок появляется в аккаунте ученика или после одного теста)",
          "Домашнее задание: пройти один тест и задать предку вопрос",
          "Завтра на странице класса посмотрите, кто занимался",
        ],
        href: "/testlar",
        link: "/testlar",
      },
    ] as Block[],
    faqTitle: "Частые вопросы",
    faq: [
      ["У ребёнка нет телефона — что делать?", "«Битва класса» играется на одном экране, устройства у детей не нужны. При входе на сайт двое детей могут пользоваться одним телефоном или компьютером."],
      ["Ребёнок неверно ввёл код", "Регистр, пробелы и дефисы не учитываются, путаница 0 и O, 1 и I исправляется автоматически. Если класс всё равно не найден, ребёнок увидит понятное сообщение — пусть перепишет код с доски."],
      ["Ребёнок забыл пароль", "Для созданных вами аккаунтов на странице класса в разделе «Добавить учеников / логины» кнопка «Сбросить пароль» выдаёт новый пароль. Если ребёнок завёл аккаунт сам, вход возможен через псевдоним."],
      ["Медленный интернет — что делать?", "Внизу сайта есть переключатель «Лёгкий режим»: он отключает анимации и размытие, содержание не меняется. На слабом устройстве режим включается сам."],
      ["Что показывает отчёт?", "По каждому ребёнку: XP, серия дней, результаты тестов и последняя активность; по всему классу: активность за четыре недели и самая слабая тема — повторите её на уроке."],
      ["Как начисляется XP?", "XP за тест даётся только за первую попытку: при 80 % и более верных ответов ЛЁГКИЙ 15, СРЕДНИЙ 25, СЛОЖНЫЙ 35 XP; при 50 % и более — меньше. Повторное прохождение — тренировка, XP не даёт."],
      ["О чём ребёнок говорит с предком?", "Предок отвечает только по карточкам, подтверждённым методистом-историком. Если в карточке ответа нет, он говорит «Об этом история молчит» и ничего не выдумывает."],
      ["Конфиденциальность данных", "Настоящие имя и фамилия ребёнка видны только его учителю, на сайте используется псевдоним. На сайте нет рекламы, e-mail не собирается."],
    ] as [string, string][],
    back: "← Классы",
  },
};

/**
 * Qo'llanma (B81): birinchi dars 45 daqiqada. Bitta sahifa — chop etishga
 * moslangan (`article.tt-print-page`, globals.css): sarlavha, menyu va tugmalar
 * yashiriladi, fon oq, matn qora.
 */
export default function QollanmaPage() {
  const t = useT(TXT);

  return (
    <article className="tt-print-page space-y-8">
      <Link href="/oqituvchi" className="tt-no-print inline-flex min-h-[44px] items-center text-[11px] font-semibold uppercase tracking-[0.2em] text-dust hover:text-marble">
        {t.back}
      </Link>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{t.overline}</p>
          <h1 className="mt-1 font-display text-2xl font-bold uppercase tracking-[0.08em] text-marble">{t.title}</h1>
          <p className="mt-2 text-sm text-dust">{t.lead}</p>
        </div>
        <AdminButton variant="zar" onClick={() => window.print()} className="tt-no-print min-h-[44px]">
          {t.print}
        </AdminButton>
      </header>

      <AdminCard title={t.prepTitle}>
        <ul className="space-y-2">
          {t.prep.map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-parchment">
              <span aria-hidden className="mt-0.5 inline-block h-4 w-4 shrink-0 rounded-sm border border-zar/50" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </AdminCard>

      <section aria-labelledby="qollanma-reja" className="space-y-4">
        <h2 id="qollanma-reja" className="font-display text-sm font-bold uppercase tracking-[0.2em] text-zar-bright">{t.planTitle}</h2>
        {t.blocks.map((b) => (
          <AdminCard key={b.range} title={b.title} action={<Pill tone="info">{b.range}</Pill>}>
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-parchment">
              {b.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-dust">
              {t.openLabel}{" "}
              <Link href={b.href} className="font-mono text-zar-bright underline-offset-4 hover:underline">{b.link}</Link>
            </p>
          </AdminCard>
        ))}
      </section>

      <section aria-labelledby="qollanma-faq" className="space-y-4">
        <h2 id="qollanma-faq" className="font-display text-sm font-bold uppercase tracking-[0.2em] text-zar-bright">{t.faqTitle}</h2>
        <AdminCard>
          <dl className="space-y-4" data-testid="faq">
            {t.faq.map(([q, a]) => (
              <div key={q}>
                <dt className="text-sm font-semibold text-marble">{q}</dt>
                <dd className="mt-1 text-sm text-dust">{a}</dd>
              </div>
            ))}
          </dl>
        </AdminCard>
      </section>
    </article>
  );
}
