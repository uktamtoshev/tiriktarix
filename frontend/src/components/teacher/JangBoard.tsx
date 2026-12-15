"use client";

import { useT } from "@/lib/lang";
import { boardColumns, type Tile } from "@/lib/sinfJangi";

const TXT = {
  uz: { tile: "Lavha", board: "Savollar doskasi", right: "to'g'ri", wrong: "noto'g'ri" },
  ru: { tile: "Плитка", board: "Доска вопросов", right: "верно", wrong: "неверно" },
  en: { tile: "Tile", board: "Question board", right: "correct", wrong: "wrong" },
};

/** Tailwind klasslari literal bo'lishi shart, shuning uchun jadval. */
const COLS = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" } as const;

/**
 * Sinf jangi: medalyonlar doskasi (B62). Holatsiz — o'yin va `onPick` props
 * orqali keladi. Faqat plitkalar kerak, shuning uchun jamoaviy `Game` ham,
 * qal'a qamali `Siege` (B88) ham beriladi. Ochilgan plitka xiralashadi va
 * bosilmaydi. Proyektor uchun plitka balandligi kamida 96px.
 */
export default function JangBoard({
  game,
  onPick,
  disabled = false,
}: {
  game: { tiles: Tile[] };
  onPick: (index: number) => void;
  /** Modal ochiq paytda doskaga fokus kirmasin. */
  disabled?: boolean;
}) {
  const t = useT(TXT);
  return (
    <ul role="list" aria-label={t.board} className={`grid gap-3 sm:gap-4 ${COLS[boardColumns(game.tiles.length)]}`}>
      {game.tiles.map((tile) => {
        const n = tile.index + 1;
        const label = tile.used ? `${t.tile} ${n} · ${tile.correct ? t.right : t.wrong}` : `${t.tile} ${n}`;
        return (
          <li key={tile.index} className="flex justify-center">
            <button
              type="button"
              onClick={() => onPick(tile.index)}
              disabled={tile.used || disabled}
              aria-label={label}
              className={`relative grid w-full sm:min-h-[96px] max-w-[200px] place-items-center rounded-full border-2 bg-steel font-display text-3xl font-bold transition-opacity sm:text-4xl ${
                tile.used
                  ? "border-zar/30 text-dust opacity-30"
                  : "border-zar/60 text-zar-bright hover:border-zar hover:bg-steel-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zar-bright"
              }`}
              style={{ aspectRatio: "1 / 1" }}
            >
              {tile.used ? (
                <span aria-hidden className={tile.correct ? "text-feruza-bright" : "text-[#e8a99f]"}>
                  {tile.correct ? "✓" : "✗"}
                </span>
              ) : (
                <span aria-hidden>{n}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
