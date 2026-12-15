"use client";

import { useT } from "@/lib/lang";
import type { Team } from "@/lib/sinfJangi";

const TXT = {
  uz: { turn: "Navbat", score: "ball", teams: "Jamoalar hisobi" },
  ru: { turn: "Ход", score: "очков", teams: "Счёт команд" },
  en: { turn: "Turn", score: "points", teams: "Team scores" },
};

/** Jamoa soniga qarab ustunlar (Tailwind klasslari literal bo'lishi shart). */
const COLS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-4",
};

/**
 * Sinf jangi: jamoalar tablosi (B62). Holatsiz — faqat props. Joriy jamoa
 * oltin ramka bilan ajraladi; yozuvlar proyektor uchun katta.
 */
export default function JangScoreboard({ teams, turn }: { teams: Team[]; turn: number }) {
  const t = useT(TXT);
  const current = teams[turn];
  return (
    <section aria-label={t.teams}>
      {current && (
        <p className="mb-3 text-center font-display text-sm font-semibold uppercase tracking-[0.24em] text-zar-bright sm:text-base" aria-live="polite">
          {t.turn}: {current.name}
        </p>
      )}
      <ul className={`grid gap-3 ${COLS[teams.length] ?? COLS[4]}`}>
        {teams.map((team, i) => {
          const active = i === turn;
          return (
            <li
              key={team.id}
              aria-current={active ? "true" : undefined}
              className={`min-w-0 rounded-md border-2 px-4 py-3 text-center transition-colors max-sm:px-2 ${
                active ? "border-zar bg-zar/15" : "border-steel-2 bg-steel/50"
              }`}
            >
              <p className={`truncate font-display text-xs font-semibold uppercase tracking-[0.18em] sm:text-sm ${active ? "text-zar-bright" : "text-dust"}`}>
                {team.name}
              </p>
              <p className="font-display text-4xl font-bold text-marble" aria-label={`${team.score} ${t.score}`}>
                {team.score}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
