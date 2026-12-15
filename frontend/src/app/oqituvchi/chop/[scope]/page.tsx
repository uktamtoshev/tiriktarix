"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useParams, usePathname, useRouter, useSearchParams } from "next/navigation";
import { errorText, fetchPrintPack, inLang, PrintCard, PrintPack, ruPlural } from "@/lib/teacher";
import { type Lang, pick, useLang, useT } from "@/lib/lang";
import { heroYears } from "@/lib/eras";
import {
  buildVariants, CARDS_PER_SHEET, chunk, cutAtSentence, discussionFor, FACT_MAX, keyRows, LETTERS, parseSeed,
  parseSize, parseType, PRINT_SIZES, PRINT_TYPES, pickText, printOptions, PrintType, randomSeed, scopeTitle,
  stripMarkdown, Variant,
} from "@/lib/print";
import { AdminButton, Notice, Spinner } from "@/components/admin/ui";

/** Boshqaruv paneli matnlari — sayt tilida (chop etiladigan matn alohida: PRINT). */
const TXT = {
  uz: {
    loading: "Tayyorlanmoqda…",
    types: { test: "Test", cards: "Kartochkalar", packet: "Dars paketi" } as Record<PrintType, string>,
    typeLabel: "Material turi",
    count: "Soni",
    countLabel: "Savollar / kartochkalar soni",
    langLabel: "Chop etiladigan til",
    newVariant: "Yangi variant",
    print: "Chop etish",
    hint: "Brauzer oynasida “Fon grafikasi”ni o'chirib, A4 portret tanlang.",
    failed: "Material yuklanmadi.",
    noQuestions: "Bu mavzuda hali savol yo'q — test tuzib bo'lmaydi.",
    noCards: "Bu mavzuda hali tasdiqlangan kartochka yo'q.",
    back: "← Orqaga",
  },
  ru: {
    loading: "Готовим материал…",
    types: { test: "Тест", cards: "Карточки", packet: "Пакет к уроку" } as Record<PrintType, string>,
    typeLabel: "Вид материала",
    count: "Количество",
    countLabel: "Количество вопросов / карточек",
    langLabel: "Язык печати",
    newVariant: "Новый вариант",
    print: "Печать",
    hint: "В окне печати выберите A4, книжная; фон графики не нужен.",
    failed: "Не удалось загрузить материал.",
    noQuestions: "По этой теме пока нет вопросов — тест составить нельзя.",
    noCards: "По этой теме пока нет проверенных карточек.",
    back: "← Назад",
  },
  en: {
    loading: "Preparing the material…",
    types: { test: "Test", cards: "Cards", packet: "Lesson packet" } as Record<PrintType, string>,
    typeLabel: "Material type",
    count: "Count",
    countLabel: "Number of questions / cards",
    langLabel: "Print language",
    newVariant: "New variant",
    print: "Print",
    hint: "In the print window choose A4, portrait; background graphics are not needed.",
    failed: "Could not load the material.",
    noQuestions: "There are no questions on this topic yet — a test cannot be made.",
    noCards: "There are no verified cards on this topic yet.",
    back: "← Back",
  },
};

/** Qog'ozga chiqadigan matnlar — tanlangan chop tilida (sayt tilidan alohida). */
const PRINT = {
  uz: {
    test: "Test",
    variant: (n: number) => `Variant ${n}`,
    fields: ["Sinf", "Ism", "Sana"],
    key: "Javoblar kaliti",
    keyExplain: "Izohlar",
    keyOther: (n: number) => `${n}-variantda`,
    question: "Savol",
    fact: "Fakt",
    source: "Manba",
    aboutEra: "Davr haqida qisqacha",
    mainHeroes: "Uchta bosh qahramon",
    cardsN: (n: number) => `${n} ta kartochka`,
    cardsTitle: (n: number) => `Asosiy faktlar · ${n}`,
    discuss: (n: number) => `Muhokama uchun ${n} ta savol`,
    homework: "Uyga vazifa",
    homeworkText: (title: string) => `tiriktarix.uz → Sinovlar → ${title}, sinf kodi: ____________`,
    packet: "Dars paketi",
    footer: (title: string, part: string) => `tiriktarix.uz · ${title} · ${part}`,
    noExplain: "—",
  },
  ru: {
    test: "Тест",
    variant: (n: number) => `Вариант ${n}`,
    fields: ["Класс", "Имя", "Дата"],
    key: "Ключ ответов",
    keyExplain: "Пояснения",
    keyOther: (n: number) => `в варианте ${n}`,
    question: "Вопрос",
    fact: "Факт",
    source: "Источник",
    aboutEra: "Коротко об эпохе",
    mainHeroes: "Три главных героя",
    cardsN: (n: number) => `${n} ${ruPlural(n, "карточка", "карточки", "карточек")}`,
    cardsTitle: (n: number) => `Ключевые факты · ${n}`,
    discuss: (n: number) => `${n} ${ruPlural(n, "вопрос", "вопроса", "вопросов")} для обсуждения`,
    homework: "Домашнее задание",
    homeworkText: (title: string) => `tiriktarix.uz → Тесты → ${title}, код класса: ____________`,
    packet: "Пакет к уроку",
    footer: (title: string, part: string) => `tiriktarix.uz · ${title} · ${part}`,
    noExplain: "—",
  },
  en: {
    test: "Test",
    variant: (n: number) => `Variant ${n}`,
    fields: ["Class", "Name", "Date"],
    key: "Answer key",
    keyExplain: "Explanations",
    keyOther: (n: number) => `in variant ${n}`,
    question: "Question",
    fact: "Fact",
    source: "Source",
    aboutEra: "The era in brief",
    mainHeroes: "Three main heroes",
    cardsN: (n: number) => `${n} ${n === 1 ? "card" : "cards"}`,
    cardsTitle: (n: number) => `Key facts · ${n}`,
    discuss: (n: number) => `${n} ${n === 1 ? "question" : "questions"} for discussion`,
    homework: "Homework",
    homeworkText: (title: string) => `tiriktarix.uz → Quizzes → ${title}, class code: ____________`,
    packet: "Lesson packet",
    footer: (title: string, part: string) => `tiriktarix.uz · ${title} · ${part}`,
    noExplain: "—",
  },
};
type PrintTxt = (typeof PRINT)["uz"];

export default function ChopPage() {
  return (
    <Suspense fallback={<div className="print:hidden"><Spinner label="…" /></div>}>
      <ChopInner />
    </Suspense>
  );
}

/** useParams ba'zan kodlangan qiymat beradi («era%3Atemuriylar») — xavfsiz dekodlash. */
function decodeScope(raw: string | string[] | undefined): string {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (!s) return "";
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function ChopInner() {
  const t = useT(TXT);
  const { lang: siteLang } = useLang();
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const params = useParams<{ scope: string }>();
  const scope = decodeScope(params.scope);

  const type = parseType(sp.get("type"));
  const n = parseSize(sp.get("n"));
  const langParam = sp.get("lang");
  const printLang: Lang = langParam === "uz" || langParam === "ru" || langParam === "en" ? langParam : siteLang;
  const seed = parseSeed(sp.get("seed"));

  const [pack, setPack] = useState<PrintPack | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setParams = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) next.set(k, v);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // Birinchi ochilishda tasodifiy seed URL ga yoziladi — sahifani yangilash o'sha variantni beradi
  useEffect(() => {
    if (seed === null) setParams({ seed: String(randomSeed()) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  useEffect(() => {
    if (seed === null || !scope) return;
    let alive = true;
    fetchPrintPack(scope, n, seed)
      .then((p) => {
        if (!alive) return;
        setPack(p);
        setError(null);
      })
      .catch((e: Error) => {
        if (alive) setError(errorText(e, t.failed, siteLang));
      });
    return () => {
      alive = false;
    };
    // t.failed — faqat xabar matni; so'rovni qayta ishga tushirmasin
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, n, seed]);

  const choose = (patch: Record<string, string>) => {
    setParams(patch);
  };

  return (
    <div className="space-y-6">
      {/* ===================== Boshqaruv paneli (chop etilmaydi) ===================== */}
      <div className="print:hidden tt-no-print sticky top-0 z-10 -mx-4 space-y-3 border-b border-zar/20 bg-obsidian/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label={t.typeLabel} className="flex flex-wrap gap-2">
            {PRINT_TYPES.map((v) => (
              <AdminButton
                key={v}
                className="min-h-[44px]"
                variant={type === v ? "zar" : undefined}
                aria-pressed={type === v}
                onClick={() => choose({ type: v })}
              >
                {t.types[v]}
              </AdminButton>
            ))}
          </div>
          <label className="ml-0 inline-flex min-h-[44px] items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-dust sm:ml-2">
            {t.count}
            <select
              aria-label={t.countLabel}
              value={n}
              onChange={(e) => choose({ n: e.target.value })}
              className="min-h-[44px] rounded-sm border border-zar/25 bg-steel/70 px-2 text-sm text-parchment outline-none focus:border-zar/70"
            >
              {PRINT_SIZES.map((v) => (
                <option key={v} value={v}>{v}</option>
              ))}
            </select>
          </label>
          <div role="group" aria-label={t.langLabel} className="inline-flex overflow-hidden rounded-sm border border-zar/30">
            {(["uz", "ru"] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={printLang === l}
                onClick={() => choose({ lang: l })}
                className={`min-h-[44px] min-w-[52px] px-3 font-display text-[11px] font-semibold uppercase tracking-[0.12em] transition ${
                  printLang === l ? "bg-zar/20 text-zar-bright" : "text-dust hover:text-marble"
                }`}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
          <AdminButton className="min-h-[44px]" onClick={() => seed !== null && choose({ seed: String(seed + 2) })} disabled={seed === null}>
            {t.newVariant}
          </AdminButton>
          <AdminButton variant="zar" className="min-h-[44px] sm:ml-auto" onClick={() => window.print()} disabled={!pack}>
            🖨 {t.print}
          </AdminButton>
        </div>
        <p className="text-[11px] text-dust">{t.hint}</p>
      </div>

      {error && <div className="print:hidden"><Notice>{error}</Notice></div>}
      {!pack && !error && <div className="print:hidden"><Spinner label={t.loading} /></div>}

      {pack && seed !== null && (
        <Sheets pack={pack} type={type} lang={printLang} seed={seed} emptyQuestions={t.noQuestions} emptyCards={t.noCards} />
      )}
    </div>
  );
}

// ============================ Varaqlar ============================

function Sheets({ pack, type, lang, seed, emptyQuestions, emptyCards }: {
  pack: PrintPack; type: PrintType; lang: Lang; seed: number; emptyQuestions: string; emptyCards: string;
}) {
  const p = pick(PRINT, lang);
  const title = scopeTitle(pack, lang);

  if (type === "test" && pack.questions.length === 0) return <div className="print:hidden"><Notice tone="info">{emptyQuestions}</Notice></div>;
  if (type === "cards" && pack.cards.length === 0) return <div className="print:hidden"><Notice tone="info">{emptyCards}</Notice></div>;

  return (
    <div className="tt-print" data-print-type={type}>
      {type === "test" && <TestSheets pack={pack} lang={lang} seed={seed} p={p} title={title} />}
      {type === "cards" && <CardSheets cards={pack.cards} lang={lang} p={p} title={title} />}
      {type === "packet" && <PacketSheets pack={pack} lang={lang} p={p} title={title} />}
    </div>
  );
}

/** Bitta A4 varaq: tarkib + matnli (joylashtirilmagan) oyoqchasi. */
function Sheet({ footer, children }: { footer: string; children: React.ReactNode }) {
  return (
    <section className="sheet">
      {children}
      <p className="mt-6 border-t border-neutral-300 pt-2 text-[9pt] text-neutral-600">{footer}</p>
    </section>
  );
}

function SheetTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <h1 className="text-[17pt] font-bold leading-tight text-neutral-900">
      {title} <span className="font-normal text-neutral-600">— {sub}</span>
    </h1>
  );
}

// ---------- TEST ----------

function TestSheets({ pack, lang, seed, p, title }: { pack: PrintPack; lang: Lang; seed: number; p: PrintTxt; title: string }) {
  const variants = useMemo(() => buildVariants(pack.questions, seed), [pack.questions, seed]);
  return (
    <>
      {variants.map((v) => (
        <Sheet key={v.no} footer={p.footer(title, p.variant(v.no))}>
          <SheetTitle title={title} sub={`${p.test} · ${p.variant(v.no)}`} />
          <p className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-[11pt] text-neutral-900">
            {p.fields.map((f) => (
              <span key={f}>{f}: ____________</span>
            ))}
          </p>
          <ol className="mt-5 space-y-4">
            {v.items.map((it, i) => {
              const opts = printOptions(it.q, lang);
              return (
                <li key={it.q.id} className="tt-avoid text-[11pt] leading-snug text-neutral-900">
                  <p className="font-semibold">{i + 1}. {pickText(it.q.questionRu, it.q.questionUz, lang)}</p>
                  <ul className="mt-1 grid gap-x-6 gap-y-0.5 pl-5 sm:grid-cols-2 print:grid-cols-2">
                    {it.order.map((orig, di) => (
                      <li key={orig}>☐ {LETTERS[di]}. {opts[orig]}</li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        </Sheet>
      ))}
      <KeySheet variants={variants} lang={lang} p={p} title={title} />
    </>
  );
}

function KeySheet({ variants, lang, p, title }: { variants: [Variant, Variant]; lang: Lang; p: PrintTxt; title: string }) {
  const [v1, v2] = variants;
  // Izohlar bir marta — 1-variant tartibida; yonida 2-variantdagi raqami
  const pos2 = new Map(v2.items.map((it, i) => [it.q.id, i + 1]));
  return (
    <Sheet footer={p.footer(title, p.key)}>
      <SheetTitle title={title} sub={p.key} />
      <div className="mt-4 grid grid-cols-2 gap-6">
        {variants.map((v) => (
          <div key={v.no} className="tt-avoid">
            <h2 className="mb-1 text-[12pt] font-bold text-neutral-900">{p.variant(v.no)}</h2>
            <table className="w-full border-collapse text-[11pt] text-neutral-900">
              <tbody>
                {keyRows(v).map((r) => (
                  <tr key={r.n} className="border-b border-neutral-300">
                    <td className="w-10 py-0.5 pr-2 text-right text-neutral-600">{r.n}.</td>
                    <td className="py-0.5 font-bold">{r.letter}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      <h2 className="mt-6 mb-2 text-[12pt] font-bold text-neutral-900">{p.keyExplain}</h2>
      <ol className="space-y-1.5 text-[9.5pt] leading-snug text-neutral-900">
        {v1.items.map((it, i) => (
          <li key={it.q.id} className="tt-avoid">
            <span className="font-semibold">{i + 1}.</span>
            <span className="text-neutral-600"> ({p.keyOther(2)}: {pos2.get(it.q.id) ?? "—"}) </span>
            {pickText(it.q.explanationRu, it.q.explanationUz, lang) || p.noExplain}
          </li>
        ))}
      </ol>
    </Sheet>
  );
}

// ---------- CARDS ----------

function CardSheets({ cards, lang, p, title }: { cards: PrintCard[]; lang: Lang; p: PrintTxt; title: string }) {
  const sheets = chunk(cards, CARDS_PER_SHEET);
  return (
    <>
      {sheets.map((group, si) => (
        <Sheet key={si} footer={p.footer(title, `${p.cardsN(cards.length)} · ${si + 1}/${sheets.length}`)}>
          <div className="relative">
            <span aria-hidden className="absolute -top-1 left-0 text-[11pt] text-neutral-500">✂</span>
            <div className="grid grid-cols-2 auto-rows-[60mm]">
              {group.map((c) => (
                <CardFace key={c.id} c={c} lang={lang} p={p} />
              ))}
            </div>
          </div>
        </Sheet>
      ))}
    </>
  );
}

function CardFace({ c, lang, p }: { c: PrintCard; lang: Lang; p: PrintTxt }) {
  const fact = cutAtSentence(stripMarkdown(pickText(c.factRu, c.factUz, lang)), FACT_MAX);
  return (
    <div className="tt-avoid flex min-h-0 flex-col overflow-hidden border border-dashed border-neutral-500 p-3 text-neutral-900">
      <div className="min-h-0 flex-[5] overflow-hidden">
        <p className="text-[8pt] font-bold uppercase tracking-wider text-neutral-500">{p.question}</p>
        <p className="mt-1 text-[11.5pt] font-semibold leading-snug">{pickText(c.questionRu, c.questionUz, lang)}</p>
      </div>
      {/* Pastdagi punktir — katlanadigan chiziq */}
      <div className="min-h-0 flex-[6] overflow-hidden border-t border-dashed border-neutral-500 pt-1.5">
        <p className="text-[8pt] font-bold uppercase tracking-wider text-neutral-500">{p.fact}</p>
        <p className="mt-0.5 text-[9.5pt] leading-snug">{fact}</p>
        {c.source && <p className="mt-1 text-[7.5pt] text-neutral-500">{p.source}: {c.source}</p>}
      </div>
    </div>
  );
}

// ---------- PACKET ----------

function PacketSheets({ pack, lang, p, title }: { pack: PrintPack; lang: Lang; p: PrintTxt; title: string }) {
  const summary = stripMarkdown(pickText(pack.summaryRu, pack.summaryUz, lang));
  const discussion = discussionFor(pack, lang);
  const cards = pack.cards.slice(0, 5);
  const heroes = pack.heroes.slice(0, 3);
  return (
    <>
      <Sheet footer={p.footer(title, `${p.packet} · 1/2`)}>
        <SheetTitle title={title} sub={p.packet} />
        <PacketHeading n={1}>{p.aboutEra}</PacketHeading>
        <p className="whitespace-pre-line text-[11pt] leading-relaxed text-neutral-900">{summary}</p>
        {heroes.length > 0 && (
          <>
            <PacketHeading n={2}>{p.mainHeroes}</PacketHeading>
            <ul className="space-y-2 text-[11pt] text-neutral-900">
              {heroes.map((h) => {
                const years = heroYears(h.birthYear, h.deathYear, lang);
                const titleText = pickText(h.titleRu, h.titleUz, lang);
                return (
                  <li key={h.slug} className="tt-avoid">
                    <span className="font-bold">{inLang(h.nameRu, h.nameUz, lang)}</span>
                    {years && <span className="text-neutral-600"> · {years}</span>}
                    {titleText && <span className="block text-[10pt] text-neutral-700">{titleText}</span>}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Sheet>
      <Sheet footer={p.footer(title, `${p.packet} · 2/2`)}>
        {cards.length > 0 && (
          <>
            <PacketHeading n={3} first>{p.cardsTitle(cards.length)}</PacketHeading>
            <ol className="space-y-2.5 text-[10pt] leading-snug text-neutral-900">
              {cards.map((c, i) => (
                <li key={c.id} className="tt-avoid">
                  <p className="font-semibold">{i + 1}. {pickText(c.questionRu, c.questionUz, lang)}</p>
                  <p>{cutAtSentence(stripMarkdown(pickText(c.factRu, c.factUz, lang)), FACT_MAX)}</p>
                  {c.source && <p className="text-[8pt] text-neutral-500">{p.source}: {c.source}</p>}
                </li>
              ))}
            </ol>
          </>
        )}
        {discussion.length > 0 && (
          <>
            <PacketHeading n={4}>{p.discuss(discussion.length)}</PacketHeading>
            <ol className="space-y-2 text-[11pt] text-neutral-900">
              {discussion.map((d, i) => (
                <li key={i} className="tt-avoid">{i + 1}. {d}</li>
              ))}
            </ol>
          </>
        )}
        <PacketHeading n={5}>{p.homework}</PacketHeading>
        <p className="text-[11pt] text-neutral-900">{p.homeworkText(title)}</p>
      </Sheet>
    </>
  );
}

function PacketHeading({ n, first, children }: { n: number; first?: boolean; children: React.ReactNode }) {
  return (
    <h2 className={`${first ? "mt-0" : "mt-5"} mb-2 border-b border-neutral-400 pb-1 text-[13pt] font-bold text-neutral-900`}>
      {n}. {children}
    </h2>
  );
}
