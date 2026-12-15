"use client";

/**
 * Flesh-kartalar — yodlash rejimi.
 *
 * Kutubxona sahifasining USTIGA qo'yiladigan qatlam: oddiy Xazina ko'rinishi,
 * filtrlar va API chaqiruvlari o'z holicha qoladi. Bu yerda yangi ma'lumot
 * olinmaydi — sahifa allaqachon yuklagan kartochkalar `deckSource` orqali
 * uzatiladi (README dagi «kuchsiz telefon» talabi: qo'shimcha so'rov yo'q).
 *
 * DIZAYN. Agdarish dialoglardagi metafora ustiga qurilgan:
 *   OLD tomon  — po'lat plita, o'quvchining savoli
 *   ORQA tomon — pergament, tarixning javobi (va manba)
 * Animatsiya — sof CSS 3D (`.tt-flip`, globals.css), npm bog'liqligi yo'q.
 */

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FactCard, reportCardSession, tellMascot } from "@/lib/api";
import { swipeVerdict } from "@/lib/swipe";
import {
  addOwnCard,
  clearDeckSession,
  DECK_LIMIT,
  DeckCard,
  factToDeck,
  getOwnCardsServerSnapshot,
  getOwnCardsSnapshot,
  loadDeckSession,
  loadOwnCards,
  OwnCard,
  pickDeck,
  removeOwnCard,
  saveDeckSession,
  shouldReportDeck,
  shuffled,
  subscribeOwnCards,
} from "@/lib/flashcards";
import Panel from "@/components/ui/Panel";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { CornerFrame } from "@/components/ui/Ornament";
import { FactLinkSteel } from "@/components/ui/FactLink";
import { useLang, useT } from "@/lib/lang";
import { factCard } from "@/lib/content.ru";

const TXT = {
  ru: {
    badge: "Флеш-карточки",
    modeTitle: "Откуда возьмём карточки?",
    modeHint: "На лицевой стороне вопрос, на обороте ответ. Нажми — карточка перевернётся.",
    fromLibrary: "Взять из библиотеки",
    createOwn: "Создам сам",
    exit: "Выход",
    pickHint: (n: number) =>
      `По текущему фильтру ${n} карточек. Отметь нужные или возьми ${DECK_LIMIT} случайных.`,
    takeAll: (n: number) => `Взять ${n}`,
    start: "Начать",
    noCards: "По этому фильтру карточек нет. Измени фильтр.",
    back: "Назад",
    ownHint: "Твои карточки сохраняются в твоём профиле — они будут с тобой на любом устройстве.",
    cardError: "Карточку не удалось сохранить. Проверь связь и попробуй ещё раз.",
    question: "Вопрос",
    answer: "Ответ",
    questionPlaceholder: "Например: когда построили Регистан?",
    answerPlaceholder: "Текст ответа",
    add: "Добавить",
    deleteAria: (front: string) => `Удалить карточку «${front}»`,
    delete: "Удалить",
    shuffle: "Перемешать",
    flipToQuestionAria: (back: string) => `Ответ: ${back}. Нажми, чтобы вернуться к вопросу`,
    flipToAnswerAria: (subject: string, front: string) =>
      `Вопрос: ${subject}${front}. Нажми, чтобы увидеть ответ`,
    whatDoYouKnow: "Что ты об этом знаешь?",
    prev: "Предыдущая",
    next: "Следующая",
    showQuestion: "Показать вопрос",
    showAnswer: "Показать ответ",
    keys: "Пробел — перевернуть, 1 — не знаю, 2 — знаю, ← → — листать.",
    unknownBtn: "Не знаю",
    swipeHint: "← не знаю · смахни карту · знаю →",
    knownBtn: "Знаю",
    counter: (i: number, n: number, k: number, u: number) => `${i} / ${n} · ✓ ${k} · ✗ ${u}`,
    resume: (i: number, n: number) => `Продолжить (${i}/${n})`,
    summaryTitle: "Итог колоды",
    summaryScore: (k: number, u: number) => `Знаю: ${k} · Не знаю: ${u}`,
    summaryBarAria: (k: number, n: number) => `Знаю ${k} из ${n}`,
    repeatUnknown: "Повторить те, что не знал",
    again: "Ещё раз с начала",
    allKnown: "Ты знаешь всё! 🎉",
    reviewMore: (u: number) => `Повторим ещё ${u} карточек`,
  },
  en: {
    swipeHint: "← don't know · swipe the card · know →",
    badge: "Flashcards",
    modeTitle: "Where shall we take the cards from?",
    modeHint: "A question on the front, the answer on the back. Tap — the card flips.",
    fromLibrary: "Take from the library",
    createOwn: "I'll make my own",
    exit: "Exit",
    pickHint: (n: number) =>
      `${n} cards match the current filter. Tick the ones you need or take ${DECK_LIMIT} random ones.`,
    takeAll: (n: number) => `Take ${n}`,
    start: "Start",
    noCards: "No cards for this filter. Change the filter.",
    back: "Back",
    ownHint: "Your cards are saved in your profile — they will be with you on any device.",
    cardError: "Could not save the card. Check your connection and try again.",
    question: "Question",
    answer: "Answer",
    questionPlaceholder: "For example: when was the Registan built?",
    answerPlaceholder: "Answer text",
    add: "Add",
    deleteAria: (front: string) => `Delete the card "${front}"`,
    delete: "Delete",
    shuffle: "Shuffle",
    flipToQuestionAria: (back: string) => `Answer: ${back}. Tap to go back to the question`,
    flipToAnswerAria: (subject: string, front: string) =>
      `Question: ${subject}${front}. Tap to see the answer`,
    whatDoYouKnow: "What do you know about this?",
    prev: "Previous",
    next: "Next",
    showQuestion: "Show the question",
    showAnswer: "Show the answer",
    keys: "Space — flip, 1 — don't know, 2 — know, ← → — browse.",
    unknownBtn: "Don't know",
    knownBtn: "Know",
    counter: (i: number, n: number, k: number, u: number) => `${i} / ${n} · ✓ ${k} · ✗ ${u}`,
    resume: (i: number, n: number) => `Continue (${i}/${n})`,
    summaryTitle: "Deck result",
    summaryScore: (k: number, u: number) => `Know: ${k} · Don't know: ${u}`,
    summaryBarAria: (k: number, n: number) => `Know ${k} of ${n}`,
    repeatUnknown: "Review the ones I didn't know",
    again: "Again from the start",
    allKnown: "You know everything! 🎉",
    reviewMore: (u: number) => `Let's review ${u} more cards`,
  },
  uz: {
    badge: "Flesh-kartalar",
    modeTitle: "Kartalarni qayerdan olamiz?",
    modeHint: "Kartaning old tomonida savol, orqasida javob. Bosilganda ag'dariladi.",
    fromLibrary: "Kutubxonadan olish",
    createOwn: "O'zim yarataman",
    exit: "Chiqish",
    pickHint: (n: number) =>
      `Joriy filtr bo'yicha ${n} ta kartochka. Kerakligini belgila yoki tasodifiy ${DECK_LIMIT} tasini ol.`,
    takeAll: (n: number) => `${n} ta olish`,
    start: "Boshlash",
    noCards: "Bu filtr bo'yicha kartochka yo'q. Filtrni o'zgartiring.",
    back: "Orqaga",
    ownHint: "Kartalaring profilingda saqlanadi — istalgan qurilmada yoningda bo'ladi.",
    cardError: "Kartani saqlab bo'lmadi. Aloqani tekshirib, qayta urinib ko'r.",
    question: "Savol",
    answer: "Javob",
    questionPlaceholder: "Masalan: Registon qachon qurilgan?",
    answerPlaceholder: "Javob matni",
    add: "Qo'shish",
    deleteAria: (front: string) => `«${front}» kartasini o'chirish`,
    delete: "O'chirish",
    shuffle: "Aralashtirish",
    flipToQuestionAria: (back: string) => `Javob: ${back}. Savolga qaytish uchun bosing`,
    flipToAnswerAria: (subject: string, front: string) =>
      `Savol: ${subject}${front}. Javobni ko'rish uchun bosing`,
    whatDoYouKnow: "Bu haqda nima bilasan?",
    prev: "Oldingisi",
    next: "Keyingisi",
    showQuestion: "Savolni ko'rish",
    showAnswer: "Javobni ko'rish",
    keys: "Probel — ag'darish, 1 — bilmadim, 2 — bilaman, ← → — varaqlash.",
    unknownBtn: "Bilmadim",
    swipeHint: "← bilmadim · kartani sur · bilaman →",
    knownBtn: "Bilaman",
    counter: (i: number, n: number, k: number, u: number) => `${i} / ${n} · ✓ ${k} · ✗ ${u}`,
    resume: (i: number, n: number) => `Davom ettirish (${i}/${n})`,
    summaryTitle: "To'plam yakuni",
    summaryScore: (k: number, u: number) => `Bilaman: ${k} · Bilmadim: ${u}`,
    summaryBarAria: (k: number, n: number) => `${n} tadan ${k} tasini bilasan`,
    repeatUnknown: "Bilmaganlarimni takrorlash",
    again: "Yana boshidan",
    allKnown: "Hammasini bilasan! 🎉",
    reviewMore: (u: number) => `${u} ta kartani yana ko'rib chiqamiz`,
  },
};


type Step = "mode" | "pick" | "create" | "train" | "summary";

type Verdict = "known" | "unknown";

function ownToDeck(c: OwnCard): DeckCard {
  return {
    key: `own:${c.id}`,
    subjectUz: null,
    frontUz: c.frontUz,
    backUz: c.backUz,
    source: null,
    link: null,
  };
}

export default function Flashcards({
  /** Sahifadagi FILTRLANGAN kartochkalar — «Olish» aynan shulardan tasodifiy oladi. */
  filteredCards = [],
  /** Kartochka kim/nima haqida — qahramon yoki davr nomi. Sahifa biladi, biz emas. */
  subjectOf = () => null,
  /** «Batafsil» manzili — sahifadagi qahramon/davr ro'yxatidan hisoblanadi. */
  linkOf = () => null,
  /**
   * Tayyor koloda (masalan, test savollaridan): berilsa, rejim tanlash
   * o'tkazib yuboriladi va mashq darrov boshlanadi.
   */
  preset,
  /** Kutubxona filtri (`era:…` / `hero:…`) — o'qituvchi topshirig'i uchun mavzu. */
  filterScope,
  onExit,
}: {
  filteredCards?: FactCard[];
  subjectOf?: (card: FactCard) => string | null;
  linkOf?: (card: FactCard) => DeckCard["link"];
  preset?: { title: string; cards: DeckCard[]; scope?: string };
  filterScope?: string;
  onExit: () => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();

  const [step, setStep] = useState<Step>(preset && preset.cards.length > 0 ? "train" : "mode");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [deck, setDeck] = useState<DeckCard[]>(preset?.cards ?? []);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answers, setAnswers] = useState<Record<string, Verdict>>({});
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  /* Oldingi (tugallanmagan) kolodaning nusxasi — faqat tayyor kolodasiz ochilganda. */
  const [saved] = useState(() => (preset ? null : loadDeckSession()));

  // O'z kartalari — bazadan (V104), tashqi do'kon orqali
  const own: OwnCard[] = useSyncExternalStore(
    subscribeOwnCards,
    getOwnCardsSnapshot,
    getOwnCardsServerSnapshot,
  );
  /* Kartani qo'shish/o'chirish endi serverga boradi. Aloqa uzilsa bola nima
     bo'lganini bilishi kerak — jim qolish eng yomon variant. */
  const [cardError, setCardError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadOwnCards();
  }, []);

  const scope = preset?.scope ?? filterScope;

  const startTraining = useCallback((cards: DeckCard[]) => {
    if (cards.length === 0) return;
    setDeck(cards);
    setIndex(0);
    setFlipped(false);
    setAnswers({});
    setStep("train");
  }, []);

  /** Oldingi sessiyani tiklash: kartalar, o'rin va belgilar. */
  const resumeSaved = useCallback(() => {
    if (!saved) return;
    const verdicts: Record<string, Verdict> = {};
    for (const k of saved.known) verdicts[k] = "known";
    for (const k of saved.unknown) verdicts[k] = "unknown";
    setDeck(saved.cards);
    setIndex(saved.index);
    setFlipped(false);
    setAnswers(verdicts);
    setStep("train");
  }, [saved]);

  const flip = useCallback(() => setFlipped((f) => !f), []);
  /* Surish (M8.5): barmoq bilan karta chetga suriladi; qaror lib/swipe.ts da.
     Surishdan keyin keladigan «click» kartani ag'darmasin — swiped bayrog'i. */
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const [dragX, setDragX] = useState(0);

  /** Mashq tugadi: yakun ekrani, maskot va (tokeni bo'lsa) o'qituvchi uchun fakt. */
  const finish = useCallback(
    (final: Record<string, Verdict>) => {
      const unknownCount = deck.filter((c) => final[c.key] === "unknown").length;
      setStep("summary");
      setFlipped(false);
      if (unknownCount === 0) tellMascot("celebrate", t.allKnown);
      else tellMascot("happy", t.reviewMore(unknownCount));
      // Kutilmaydi va xato ko'rsatmaydi: kartalar bu so'rovga bog'liq emas
      if (scope && shouldReportDeck(deck)) void reportCardSession(scope, deck.length);
    },
    [deck, scope, t],
  );

  /**
   * Varaqlash. MUHIM: setIndex boshqa updater ICHIDA chaqirilmaydi —
   * updater sof bo'lishi shart, aks holda StrictMode uni ikki marta ishga
   * tushirib, karta bittadan emas, ikkitadan sakraydi.
   * Aylanish yo'q: oxirgi kartadan keyin — yakun ekrani, birinchisidan oldin — joyida.
   */
  const go = useCallback(
    (delta: number) => {
      const n = deck.length;
      if (n === 0) return;
      const target = index + delta;
      if (target >= n) {
        finish(answers);
        return;
      }
      if (target < 0) return;
      setIndex(target);
      setFlipped(false);
    },
    [deck.length, index, answers, finish],
  );

  /** «Bilaman» / «Bilmadim»: belgilab, keyingisiga o'tish. */
  const answer = useCallback(
    (verdict: Verdict) => {
      const card = deck[index];
      if (!card) return;
      const next = { ...answers, [card.key]: verdict };
      setAnswers(next);
      if (index + 1 >= deck.length) {
        finish(next);
      } else {
        setIndex(index + 1);
        setFlipped(false);
      }
    },
    [deck, index, answers, finish],
  );

  // Klaviatura: probel — ag'darish, 1/2 — bilmadim/bilaman, o'qlar — varaqlash
  useEffect(() => {
    if (step !== "train") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === " " || e.key === "Spacebar") {
        // Tugma/havola fokusda: probel uni o'zi bosadi («Bilaman», karta) — ag'darmaymiz
        if (tag === "BUTTON" || tag === "A") return;
        e.preventDefault();
        flip();
      } else if (e.key === "1") {
        e.preventDefault();
        answer("unknown");
      } else if (e.key === "2") {
        e.preventDefault();
        answer("known");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, flip, go, answer]);

  // Har qadamda holatni eslab qolish — sahifa yangilansa «Davom ettirish» chiqadi
  useEffect(() => {
    if (preset || step !== "train" || deck.length === 0) return;
    saveDeckSession({
      cards: deck,
      index,
      known: deck.filter((c) => answers[c.key] === "known").map((c) => c.key),
      unknown: deck.filter((c) => answers[c.key] === "unknown").map((c) => c.key),
    });
  }, [preset, step, deck, index, answers]);

  const knownCount = deck.filter((c) => answers[c.key] === "known").length;
  const unknownCount = deck.filter((c) => answers[c.key] === "unknown").length;

  const current = deck[index];

  const ownDeck = useMemo(() => own.map(ownToDeck), [own]);

  /* ------------------------------- 1. Rejim tanlash ------------------------------ */

  if (step === "mode") {
    return (
      <Panel tone="hollow" corners className="p-6 sm:p-8">
        <div className="text-center">
          <Badge>{t.badge}</Badge>
          <h3 className="mt-3 font-display text-xl font-bold uppercase tracking-[0.06em] text-marble">
            {t.modeTitle}
          </h3>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-dust">{t.modeHint}</p>
        </div>

        {saved && (
          <div className="mt-6">
            <Button variant="zar" className="min-h-[44px] w-full" onClick={resumeSaved}>
              {t.resume(saved.index + 1, saved.cards.length)}
            </Button>
          </div>
        )}

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Button
            variant={saved ? "steel" : "zar"}
            className="min-h-[44px] w-full"
            onClick={() => setStep("pick")}
          >
            {t.fromLibrary}
          </Button>
          <Button
            variant="steel"
            className="min-h-[44px] w-full"
            onClick={() => setStep("create")}
          >
            {t.createOwn}
          </Button>
        </div>

        <div className="mt-5 text-center">
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onExit}>
            {t.exit}
          </Button>
        </div>
      </Panel>
    );
  }

  /* --------------------------- 2. Xazinadan tanlash ------------------------------ */

  if (step === "pick") {
    const chosen = filteredCards.filter((c) => selected.has(c.id));
    return (
      <Panel tone="hollow" corners className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge>{t.fromLibrary}</Badge>
            <p className="mt-2 text-sm text-dust">{t.pickHint(filteredCards.length)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="steel"
              size="sm"
              className="min-h-[44px]"
              disabled={filteredCards.length === 0}
              onClick={() =>
                startTraining(
                  pickDeck(filteredCards, DECK_LIMIT).map((c) => factToDeck(c, lang, subjectOf, linkOf)),
                )
              }
            >
              {t.takeAll(Math.min(filteredCards.length, DECK_LIMIT))}
            </Button>
            <Button
              variant="zar"
              size="sm"
              className="min-h-[44px]"
              disabled={chosen.length === 0}
              onClick={() => startTraining(chosen.map((c) => factToDeck(c, lang, subjectOf, linkOf)))}
            >
              {t.start} · {chosen.length}
            </Button>
          </div>
        </div>

        <ul className="mt-5 grid max-h-[52vh] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
          {filteredCards.map((c) => {
            const on = selected.has(c.id);
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setSelected((prev) => {
                      const next = new Set(prev);
                      if (next.has(c.id)) next.delete(c.id);
                      else next.add(c.id);
                      return next;
                    })
                  }
                  className={`flex w-full items-start gap-3 rounded-sm border p-3 text-left transition-colors ${
                    on
                      ? "border-zar/60 bg-zar/12"
                      : "border-steel-2 bg-steel/40 hover:border-zar/35"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border ${
                      on ? "border-zar bg-zar/30 text-zar-bright" : "border-steel-2"
                    }`}
                  >
                    {on && (
                      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="3">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </span>
                  <span className="text-sm leading-snug text-marble">{factCard(c, lang).topic}</span>
                </button>
              </li>
            );
          })}
        </ul>

        {filteredCards.length === 0 && (
          <p className="mt-4 text-center text-sm text-dust">{t.noCards}</p>
        )}

        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setStep("mode")}>
            {t.back}
          </Button>
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onExit}>
            {t.exit}
          </Button>
        </div>
      </Panel>
    );
  }

  /* ----------------------------- 3. O'zim yarataman ------------------------------ */

  if (step === "create") {
    return (
      <Panel tone="hollow" corners className="p-5 sm:p-7">
        <Badge>{t.createOwn}</Badge>
        <p className="mt-2 text-sm text-dust">{t.ownHint}</p>

        <form
          className="mt-5 space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!front.trim() || !back.trim() || saving) return;
            setSaving(true);
            setCardError(false);
            try {
              await addOwnCard(front, back);
              setFront("");
              setBack("");
            } catch {
              // Matn maydonda qoladi — bola yozganini qayta terishi shart emas.
              setCardError(true);
            } finally {
              setSaving(false);
            }
          }}
        >
          <div>
            <label htmlFor="fc-front" className="block text-xs font-semibold uppercase tracking-[0.18em] text-zar/90">
              {t.question}
            </label>
            <input
              id="fc-front"
              value={front}
              onChange={(e) => setFront(e.target.value)}
              maxLength={200}
              className="mt-1.5 min-h-[44px] w-full rounded-sm border border-steel-2 bg-steel/50 px-3 py-2 text-sm text-marble placeholder:text-dust/60"
              placeholder={t.questionPlaceholder}
            />
          </div>
          <div>
            <label htmlFor="fc-back" className="block text-xs font-semibold uppercase tracking-[0.18em] text-zar/90">
              {t.answer}
            </label>
            <textarea
              id="fc-back"
              value={back}
              onChange={(e) => setBack(e.target.value)}
              maxLength={600}
              rows={3}
              className="mt-1.5 w-full rounded-sm border border-steel-2 bg-steel/50 px-3 py-2 text-sm text-marble placeholder:text-dust/60"
              placeholder={t.answerPlaceholder}
            />
          </div>
          <Button
            type="submit"
            variant="zar"
            size="sm"
            className="min-h-[44px]"
            disabled={!front.trim() || !back.trim() || saving}
          >
            {t.add}
          </Button>
          {cardError && <p className="text-sm text-[#e8a99f]">{t.cardError}</p>}
        </form>

        {own.length > 0 && (
          <ul className="mt-6 space-y-2">
            {own.map((c) => (
              <li
                key={c.id}
                className="flex items-start justify-between gap-3 rounded-sm border border-steel-2 bg-steel/40 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-marble">{c.frontUz}</p>
                  <p className="mt-0.5 line-clamp-2 whitespace-pre-line text-xs text-dust">{c.backUz}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCardError(false);
                    removeOwnCard(c.id).catch(() => setCardError(true));
                  }}
                  aria-label={t.deleteAria(c.frontUz)}
                  className="min-h-[44px] shrink-0 px-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#e8a99f] hover:text-[#f5c4bc]"
                >
                  {t.delete}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            variant="zar"
            size="sm"
            className="min-h-[44px]"
            disabled={own.length === 0}
            onClick={() => startTraining(ownDeck)}
          >
            {t.start} · {own.length}
          </Button>
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => setStep("mode")}>
            {t.back}
          </Button>
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onExit}>
            {t.exit}
          </Button>
        </div>
      </Panel>
    );
  }

  /* ------------------------------- 4. Yakun ------------------------------------- */

  if (step === "summary") {
    const unknownCards = deck.filter((c) => answers[c.key] === "unknown");
    const pct = deck.length > 0 ? Math.round((knownCount / deck.length) * 100) : 0;
    return (
      <Panel tone="hollow" corners className="p-6 sm:p-8">
        <div className="text-center">
          <Badge>{preset?.title ?? t.badge}</Badge>
          <h3 className="mt-3 font-display text-xl font-bold uppercase tracking-[0.06em] text-marble">
            {t.summaryTitle}
          </h3>
          <p className="mt-3 font-display text-lg font-semibold text-zar-bright">
            {t.summaryScore(knownCount, unknownCards.length)}
          </p>
          <div
            role="img"
            aria-label={t.summaryBarAria(knownCount, deck.length)}
            className="mx-auto mt-4 h-2.5 w-full max-w-sm overflow-hidden rounded-full bg-steel-2"
          >
            <div className="h-full rounded-full bg-zar transition-[width] duration-500" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-4 text-sm text-parchment" role="status">
            {unknownCards.length === 0 ? t.allKnown : t.reviewMore(unknownCards.length)}
          </p>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
          {unknownCards.length > 0 && (
            <Button
              variant="zar"
              className="min-h-[48px]"
              onClick={() => startTraining(unknownCards)}
            >
              {t.repeatUnknown}
            </Button>
          )}
          <Button variant="steel" className="min-h-[48px]" onClick={() => startTraining(deck)}>
            {t.again}
          </Button>
          <Button
            variant="ghost"
            className="min-h-[48px]"
            onClick={() => {
              clearDeckSession();
              onExit();
            }}
          >
            {t.exit}
          </Button>
        </div>
      </Panel>
    );
  }

  /* -------------------------------- 5. Mashq ------------------------------------- */

  if (!current) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Badge>{t.counter(index + 1, deck.length, knownCount, unknownCount)}</Badge>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="steel"
            size="sm"
            className="min-h-[44px]"
            onClick={() => {
              setDeck((d) => shuffled(d));
              setIndex(0);
              setFlipped(false);
            }}
          >
            {t.shuffle}
          </Button>
          <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={onExit}>
            {t.exit}
          </Button>
        </div>
      </div>

      {/* Kartaning o'zi — bosilsa ag'dariladi */}
      <div
        className="tt-flip h-[340px] w-full touch-pan-y sm:h-[380px]"
        data-flipped={flipped}
        data-testid="flashcard"
        style={dragX ? { transform: `translateX(${dragX}px) rotate(${dragX / 24}deg)`, transition: "none" } : undefined}
        onPointerDown={(e) => {
          swipeStart.current = { x: e.clientX, y: e.clientY };
          swiped.current = false;
        }}
        onPointerMove={(e) => {
          const s = swipeStart.current;
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > Math.abs(e.clientY - s.y)) setDragX(dx);
        }}
        onPointerUp={(e) => {
          const s = swipeStart.current;
          swipeStart.current = null;
          setDragX(0);
          if (!s) return;
          const verdict = swipeVerdict(e.clientX - s.x, e.clientY - s.y);
          if (verdict) {
            swiped.current = true;
            answer(verdict);
          }
        }}
        onPointerCancel={() => {
          swipeStart.current = null;
          setDragX(0);
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (swiped.current) {
              swiped.current = false;
              return;
            }
            flip();
          }}
          aria-label={
            flipped
              ? t.flipToQuestionAria(current.backUz)
              : t.flipToAnswerAria(
                  current.subjectUz ? `${current.subjectUz}. ` : "",
                  current.frontUz,
                )
          }
          className="tt-flip-inner block text-left"
        >
          {/* OLD — po'lat plita, o'quvchining savoli */}
          <span className="tt-flip-face tt-steel-surface tt-engraved relative rounded-md border border-zar/30 p-6 sm:p-8">
            <CornerFrame className="text-zar/45" />
            <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-zar/85">
              {current.subjectUz ?? t.whatDoYouKnow}
            </span>
            <span className="mt-auto flex flex-1 items-center">
              <span className="font-display text-lg font-bold uppercase leading-snug tracking-[0.04em] text-marble sm:text-2xl">
                {current.frontUz}
              </span>
            </span>
          </span>

          {/* ORQA — pergament, tarixning javobi */}
          <span className="tt-flip-face tt-flip-back tt-parchment-surface relative p-6 sm:p-8">
            <CornerFrame className="text-[#7a5f1c]/50" />
            <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-[#5f4a12]">
              {t.answer}
            </span>
            <span className="mt-3 block flex-1 whitespace-pre-line text-sm leading-relaxed text-[#2b2415] sm:text-base">
              {current.backUz}
            </span>
            {current.source && (
              <span className="mt-4 block border-t border-[#7a5f1c]/30 pt-3 text-[11px] leading-snug text-[#5c4a1e]">
                {current.source}
              </span>
            )}
          </span>
        </button>
      </div>

      {/* Havola karta TASHQARISIDA: <a> ni <button> ichiga solib bo'lmaydi. */}
      {current.link && (
        <div className="flex justify-end">
          <FactLinkSteel target={current.link} />
        </div>
      )}

      {/* Karta almashganini ekran o'quvchi ham bilsin */}
      <p aria-live="polite" className="sr-only">
        {index + 1} / {deck.length}.{" "}
        {flipped ? current.backUz : `${current.subjectUz ? `${current.subjectUz}. ` : ""}${current.frontUz}`}
      </p>

      {/* «Bilmadim» / «Bilaman» — katta tugmalar, telefonda bosish oson */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="steel"
          className="min-h-[48px] w-full"
          aria-keyshortcuts="1"
          onClick={() => answer("unknown")}
        >
          {t.unknownBtn}
        </Button>
        <Button
          variant="zar"
          className="min-h-[48px] w-full"
          aria-keyshortcuts="2"
          onClick={() => answer("known")}
        >
          {t.knownBtn}
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button variant="ghost" size="sm" className="min-h-[44px]" onClick={() => go(-1)}>
          {t.prev}
        </Button>
        <Button variant="zar" size="sm" className="min-h-[44px]" onClick={flip}>
          {flipped ? t.showQuestion : t.showAnswer}
        </Button>
        <Button variant="steel" size="sm" className="min-h-[44px]" onClick={() => go(1)}>
          {t.next}
        </Button>
      </div>

      <p className="text-center text-[11px] text-dust/80 max-md:hidden">{t.keys}</p>
      <p className="text-center text-[11px] text-dust/80 md:hidden">{t.swipeHint}</p>
    </div>
  );
}
