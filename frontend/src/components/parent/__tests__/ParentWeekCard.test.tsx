import { afterEach, describe, expect, it } from "vitest";
import { act, render, renderHook, screen, within } from "@testing-library/react";
import ParentWeekCard from "../ParentWeekCard";
import { type Lang, useLang } from "@/lib/lang";
import type { ParentCard } from "@/lib/parentLink";

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

const DAYS = ["2026-12-04", "2026-12-05", "2026-12-06", "2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"];

const CARD: ParentCard = {
  displayName: "Botir",
  level: 4,
  rankEmoji: "🚀",
  rankUz: "Ilg'or",
  rankRu: "Продвинутый",
  totalXp: 640,
  weekXp: 45,
  streakDays: 3,
  bestStreak: 9,
  weekFrom: "2026-12-04",
  weekTo: "2026-12-10",
  days: DAYS.map((date, i) => ({ date, active: [0, 2, 5, 6].includes(i) })),
  activeDays: 4,
  quizzes: 6,
  accuracyPct: 72,
  bestEra: { code: "temuriylar", nameUz: "Temuriylar davri", nameRu: "Эпоха Тимуридов", correct: 14 },
  praises: [{ emoji: "🌟", titleUz: "Barakalla!", titleRu: "Молодец!", at: "2026-12-08T07:00:00Z" }],
  album: { opened: 12, total: 121 },
  pair: { streakDays: 5, bothToday: true },
  lastActiveDate: "2026-12-10",
  generatedAt: "2026-12-10T05:00:00Z",
};

describe("ParentWeekCard", () => {
  afterEach(() => switchLang("uz"));

  it("taxallus, XP, faol kunlar va 7 doira", () => {
    render(<ParentWeekCard card={CARD} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Botir");
    expect(screen.getByText("+45 XP")).toBeInTheDocument();
    expect(screen.getByText("4/7")).toBeInTheDocument();
    expect(screen.getByText("72% to'g'ri")).toBeInTheDocument();
    expect(screen.getByText(/4–10 dekabr/)).toBeInTheDocument();
    const days = screen.getByRole("list", { name: "Oxirgi 7 kun" });
    expect(within(days).getAllByRole("listitem")).toHaveLength(7);
    expect(within(days).getByRole("img", { name: "Pa: faol" })).toBeInTheDocument();
    expect(within(days).getByRole("img", { name: "Sh: dam" })).toBeInTheDocument();
    expect(screen.getByText("Yaxshi hafta 👍")).toBeInTheDocument();
    expect(screen.getByText(/Eng yaxshi davr: Temuriylar davri/)).toBeInTheDocument();
    expect(screen.getByText("💌 Ustoz maqtovlari")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "12");
    expect(screen.getByText(/Sinfdosh bilan umumiy seriya: 5 kun/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Tirik tarix saytini ochish" })).toHaveAttribute("href", "/");
  });

  it("bo'sh maqtov, albom va juftlik bloklari ko'rinmaydi; tinch hafta maslahati", () => {
    render(
      <ParentWeekCard
        card={{
          ...CARD,
          activeDays: 0,
          days: DAYS.map((date) => ({ date, active: false })),
          praises: [],
          album: null,
          pair: null,
          bestEra: null,
          accuracyPct: null,
        }}
      />,
    );
    expect(screen.queryByText("💌 Ustoz maqtovlari")).not.toBeInTheDocument();
    expect(screen.queryByText(/Ajdodlar albomi/)).not.toBeInTheDocument();
    expect(screen.queryByText(/umumiy seriya/)).not.toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByText(/to'g'ri$/)).not.toBeInTheDocument();
    expect(screen.getByText("Bu hafta tinchroq o'tdi")).toBeInTheDocument();
    expect(screen.getByText(/Birga boshlang/)).toBeInTheDocument();
  });

  it("taxallussiz — «O'quvchi»", () => {
    render(<ParentWeekCard card={{ ...CARD, displayName: null }} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("O'quvchi");
  });

  it("ruscha matnlar", () => {
    switchLang("ru");
    render(<ParentWeekCard card={CARD} />);
    expect(screen.getByText(/Карточка недели/)).toBeInTheDocument();
    expect(screen.getByText(/Лучшая эпоха: Эпоха Тимуридов/)).toBeInTheDocument();
    expect(screen.getByText("14 верных ответов")).toBeInTheDocument();
    expect(screen.getByText(/4-й уровень · Продвинутый/)).toBeInTheDocument();
    expect(screen.getByText(/Молодец!/)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Чт: занимался(-ась)" })).toBeInTheDocument();
  });

  it("havola tugmasi barmoq uchun ≥44 px", () => {
    const { container } = render(<ParentWeekCard card={CARD} />);
    container.querySelectorAll("a, button").forEach((el) => expect(el.className).toContain("min-h-[44px]"));
  });
});
