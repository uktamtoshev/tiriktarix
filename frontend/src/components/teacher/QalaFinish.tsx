"use client";

import { useEffect, useRef, useState } from "react";
import { AdminButton } from "@/components/admin/ui";
import AwardSheet from "@/components/teacher/AwardSheet";
import { CornerFrame } from "@/components/ui/Ornament";
import { useLang, useT, type Texts } from "@/lib/lang";
import { useLite } from "@/lib/lite";
import { siegeUsedCount, siegeVictory, type Siege } from "@/lib/sinfJangi";

const TXT: Texts<{
  won: string;
  held: string;
  lost: string;
  lostText: string;
  yorliq: (cls: string | null, topic: string) => string;
  hits: (hits: number, total: number) => string;
  praise: string;
  praised: string;
  noClassHint: string;
  revansh: string;
  again: string;
  otherTopic: string;
  date: string;
}> = {
  uz: {
    won: "G'alaba! Qal'a omon qoldi",
    held: "Qal'a qamaldan omon chiqdi!",
    lost: "Qo'shin devorga yetib keldi",
    lostText: "Hech kim yutqazmadi — bu safar qo'shin kuchliroq chiqdi. Revansh?",
    yorliq: (cls, topic) => (cls ? `YORLIQ · ${cls} sinfi «${topic}» qal'asini himoya qildi` : `YORLIQ · Sinf «${topic}» qal'asini himoya qildi`),
    hits: (h, n) => `To'g'ri javoblar: ${h} / ${n}`,
    praise: "Sinfni maqtash",
    praised: "Maqtov yuborildi",
    noClassHint: "Maqtov yuborish uchun boshlashda sinfni tanlang",
    revansh: "Revansh",
    again: "Yana o'ynash",
    otherTopic: "Boshqa mavzu",
    date: "Sana",
  },
  ru: {
    won: "Победа! Крепость выстояла",
    held: "Крепость выдержала осаду!",
    lost: "Войско дошло до стены",
    lostText: "Никто не проиграл — в этот раз войско оказалось сильнее. Реванш?",
    yorliq: (cls, topic) =>
      cls ? `ГРАМОТА · Класс ${cls} защитил крепость «${topic}»` : `ГРАМОТА · Класс защитил крепость «${topic}»`,
    hits: (h, n) => `Верных ответов: ${h} из ${n}`,
    praise: "Похвалить класс",
    praised: "Похвала отправлена",
    noClassHint: "Чтобы отправить похвалу, выберите класс перед началом",
    revansh: "Реванш",
    again: "Сыграть ещё",
    otherTopic: "Другая тема",
    date: "Дата",
  },
  en: {
    won: "Victory! The fortress stood",
    held: "The fortress withstood the siege!",
    lost: "The army reached the wall",
    lostText: "Nobody lost — this time the army was stronger. A rematch?",
    yorliq: (cls, topic) =>
      cls ? `CERTIFICATE · Class ${cls} defended the fortress "${topic}"` : `CERTIFICATE · The class defended the fortress "${topic}"`,
    hits: (h, n) => `Correct answers: ${h} of ${n}`,
    praise: "Praise the class",
    praised: "Praise sent",
    noClassHint: "To send praise, pick a class before starting",
    revansh: "Rematch",
    again: "Play again",
    otherTopic: "Another topic",
    date: "Date",
  },
};

/**
 * Qamal yakuni (B88). G'alabada — «Yorliq» (sinfga xon yorlig'i) va «Sinfni
 * maqtash» (tayyor AwardSheet, butun sinfga); mag'lubiyatda — yutqazganlarsiz
 * yumshoq ekran va «Revansh». Konfetti yo'q; muhr faqat engil rejimdan tashqarida
 * `tt-seal-stamp` bilan «bosiladi». Ko'ringanda fokus birinchi tugmada.
 */
export default function QalaFinish({
  siege,
  className,
  classSize,
  busy,
  onRevansh,
  onOtherTopic,
}: {
  siege: Siege;
  /** Tanlangan sinf nomi (yo'q bo'lsa — null). */
  className: string | null;
  classSize?: number;
  busy: boolean;
  onRevansh: () => void;
  onOtherTopic: () => void;
}) {
  const t = useT(TXT);
  const { lang } = useLang();
  const lite = useLite();
  const [awardOpen, setAwardOpen] = useState(false);
  const [praised, setPraised] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rootRef.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus();
  }, []);

  const victory = siegeVictory(siege);
  const hitsLine = t.hits(siege.hits, siegeUsedCount(siege));
  const title = siege.outcome === "held" ? t.held : victory ? t.won : t.lost;
  const date = new Date().toLocaleDateString(lang === "ru" ? "ru-RU" : lang === "en" ? "en-GB" : "uz-UZ");

  return (
    <div ref={rootRef} className="mx-auto max-w-3xl min-w-0 space-y-6 text-center">
      <p className="font-display text-[10px] font-semibold uppercase tracking-[0.3em] text-zar/90">{siege.topic.label}</p>
      <h1 className="font-display text-3xl font-bold leading-tight text-marble sm:text-5xl">
        <span aria-hidden>{victory ? "🏰 " : "⚔️ "}</span>
        {title}
      </h1>

      {victory ? (
        <>
          <div className="relative rounded-sm border-2 border-zar bg-steel/50 px-4 py-6 sm:px-8 sm:py-8" data-testid="qala-yorliq">
            <CornerFrame />
            <p className="text-5xl leading-none" aria-hidden>📜</p>
            <p className="mt-3 break-words font-display text-lg font-bold uppercase tracking-[0.06em] text-zar-bright sm:text-2xl">
              {t.yorliq(className, siege.topic.label)}
            </p>
            <p className="mt-3 text-base text-parchment sm:text-lg">{hitsLine}</p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <span
                aria-hidden
                className={`grid h-14 w-14 place-items-center rounded-full border-2 border-qon text-2xl text-qon ${lite ? "" : "tt-seal-stamp"}`}
              >
                🏰
              </span>
              <span className="text-sm text-dust">
                {t.date}: {date}
              </span>
            </div>
          </div>

          {siege.classId != null ? (
            praised ? (
              <p className="inline-flex min-h-[48px] items-center font-semibold text-feruza-bright" role="status">
                ✓ {t.praised}
              </p>
            ) : (
              <AdminButton variant="zar" className="min-h-[48px] px-8" onClick={() => setAwardOpen(true)}>
                {t.praise}
              </AdminButton>
            )
          ) : (
            <p className="text-sm text-dust">{t.noClassHint}</p>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <p className="text-lg text-parchment sm:text-2xl">{t.lostText}</p>
          <p className="text-base text-dust sm:text-lg">{hitsLine}</p>
        </div>
      )}

      <div className="flex flex-wrap justify-center gap-3">
        <AdminButton variant={victory ? "steel" : "zar"} disabled={busy} className="min-h-[48px] px-8" onClick={onRevansh}>
          {victory ? t.again : t.revansh}
        </AdminButton>
        <AdminButton className="min-h-[48px] px-8" onClick={onOtherTopic}>
          {t.otherTopic}
        </AdminButton>
      </div>

      {awardOpen && siege.classId != null && (
        <AwardSheet
          classId={siege.classId}
          targets="class"
          classSize={classSize}
          onClose={() => setAwardOpen(false)}
          onDone={() => setPraised(true)}
        />
      )}
    </div>
  );
}
