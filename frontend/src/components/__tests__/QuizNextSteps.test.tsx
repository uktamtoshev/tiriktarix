import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import QuizNextSteps, { cardsHref, heroHref, isLowScore } from "../QuizNextSteps";
import { Lang, useLang } from "@/lib/lang";

/**
 * Test natijasi ostidagi «keyingi qadam» bloki: past natijada avval
 * kartochkalar, yaxshida — qayta urinish; havolalar davr/ajdodga qarab quriladi.
 */

/* Til ombori modul darajasida keshlanadi (lib/lang.tsx) — setLang orqali almashtiriladi. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

/** Blokdagi barcha tugma/havolalar — hujjat tartibida. */
function actions(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>("a, button"));
}

describe("QuizNextSteps · yordamchilar", () => {
  it("isLowScore: 60% dan past — past, aniq 60% va savolsiz — past emas", () => {
    expect(isLowScore(5, 20)).toBe(true);
    expect(isLowScore(11, 20)).toBe(true);
    expect(isLowScore(12, 20)).toBe(false);
    expect(isLowScore(0, 0)).toBe(false);
  });

  it("cardsHref / heroHref: ajdod davrdan ustun, ikkalasi yo'q bo'lsa umumiy sahifa", () => {
    expect(cardsHref("temuriylar", null)).toBe("/kutubxona?davr=temuriylar");
    expect(cardsHref("temuriylar", "amir-temur")).toBe("/kutubxona?ajdod=amir-temur");
    expect(cardsHref(null, null)).toBe("/kutubxona");
    expect(heroHref("temuriylar", null)).toBe("/qahramonlar?davr=temuriylar");
    expect(heroHref("temuriylar", "amir-temur")).toBe("/qahramonlar/amir-temur");
    expect(heroHref(undefined, undefined)).toBe("/qahramonlar");
  });
});

describe("QuizNextSteps", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
  });

  it("5/20: avval takrorlash maslahati, birinchi tugma — davr kartochkalari", () => {
    render(
      <QuizNextSteps score={5} total={20} eraCode="temuriylar" onRetry={() => {}} />,
    );
    expect(screen.getByText(/Avval kartochkalar bilan takrorla/)).toBeInTheDocument();
    const first = actions()[0];
    expect(first).toHaveTextContent("Shu davr kartochkalari");
    expect(first).toHaveAttribute("href", "/kutubxona?davr=temuriylar");
  });

  it("15/20: birinchi tugma — qayta urinish, bosilganda onRetry chaqiriladi; maslahat yo'q", () => {
    const onRetry = vi.fn();
    render(<QuizNextSteps score={15} total={20} eraCode="temuriylar" onRetry={onRetry} />);
    expect(screen.queryByText(/Avval kartochkalar bilan takrorla/)).not.toBeInTheDocument();
    const first = actions()[0];
    expect(first).toHaveTextContent("Qayta urinish (mashq)");
    fireEvent.click(first);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("onRetry bo'lmasa — qayta urinish tugmasi yo'q", () => {
    render(<QuizNextSteps score={18} total={20} eraCode="temuriylar" />);
    expect(screen.queryByText("Qayta urinish (mashq)")).not.toBeInTheDocument();
    // Qayta urinish bo'lmasa oltin tugma kartochkalarga o'tadi
    expect(actions()[0]).toHaveTextContent("Shu davr kartochkalari");
  });

  it("ajdod: ajdod sahifasi va ajdod kartochkalari havolalari", () => {
    render(
      <QuizNextSteps
        score={8}
        total={10}
        heroSlug="amir-temur"
        heroNameUz="Amir Temur"
        eraCode="temuriylar"
      />,
    );
    expect(screen.getByRole("link", { name: "Ajdod bilan gaplash" })).toHaveAttribute(
      "href",
      "/qahramonlar/amir-temur",
    );
    expect(screen.getByRole("link", { name: "Amir Temur kartochkalari" })).toHaveAttribute(
      "href",
      "/kutubxona?ajdod=amir-temur",
    );
  });

  it("davr bor, ajdod yo'q: «Ajdod bilan gaplash» davr bo'yicha zalga olib boradi", () => {
    render(<QuizNextSteps score={8} total={10} eraCode="temuriylar" />);
    expect(screen.getByRole("link", { name: "Ajdod bilan gaplash" })).toHaveAttribute(
      "href",
      "/qahramonlar?davr=temuriylar",
    );
  });

  it("onChangeLevel: «Boshqa daraja» chiqadi va bosilganda chaqiriladi; «Boshqa davr» — otherHref", () => {
    const onChangeLevel = vi.fn();
    render(
      <QuizNextSteps score={8} total={10} eraCode="temuriylar" onChangeLevel={onChangeLevel} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Boshqa daraja" }));
    expect(onChangeLevel).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Boshqa davr" })).toHaveAttribute("href", "/testlar");
  });

  it("onChangeLevel bo'lmasa — «Boshqa daraja» yo'q; otherHref sozlanadi", () => {
    render(<QuizNextSteps score={8} total={10} otherHref="/filmlar" />);
    expect(screen.queryByText("Boshqa daraja")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Boshqa davr" })).toHaveAttribute("href", "/filmlar");
  });

  it("onOtherEra berilsa — «Boshqa davr» tugma bo'ladi", () => {
    const onOtherEra = vi.fn();
    render(<QuizNextSteps score={8} total={10} onOtherEra={onOtherEra} />);
    fireEvent.click(screen.getByRole("button", { name: "Boshqa davr" }));
    expect(onOtherEra).toHaveBeenCalledTimes(1);
  });

  it("onTalk berilsa — «Ajdod bilan gaplash» tugma bo'ladi va havola emas", () => {
    const onTalk = vi.fn();
    render(<QuizNextSteps score={8} total={10} heroSlug="amir-temur" onTalk={onTalk} />);
    expect(screen.queryByRole("link", { name: "Ajdod bilan gaplash" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ajdod bilan gaplash" }));
    expect(onTalk).toHaveBeenCalledTimes(1);
  });

  it("children pastda chiqadi", () => {
    render(
      <QuizNextSteps score={8} total={10}>
        <p>tavsiya</p>
      </QuizNextSteps>,
    );
    expect(screen.getByText("tavsiya")).toBeInTheDocument();
  });

  it("ruscha til: matnlar ruscha", () => {
    switchLang("ru");
    render(
      <QuizNextSteps
        score={5}
        total={20}
        eraCode="temuriylar"
        onRetry={() => {}}
        onChangeLevel={() => {}}
      />,
    );
    expect(screen.getByText("Что дальше")).toBeInTheDocument();
    expect(screen.getByText(/Сначала повтори карточки/)).toBeInTheDocument();
    const labels = actions().map((el) => el.textContent);
    expect(labels).toEqual([
      "Карточки этой эпохи",
      "Ещё раз (тренировка)",
      "Поговорить с предком",
      "Другой уровень",
      "Другая эпоха",
    ]);
  });

  it("ruscha til: ajdod nomi ruscha, ruscha nom yo'q bo'lsa o'zbekcha asli", () => {
    switchLang("ru");
    const { unmount } = render(
      <QuizNextSteps score={8} total={10} heroSlug="amir-temur" heroNameUz="Amir Temur" heroNameRu="Амир Темур" />,
    );
    expect(screen.getByRole("link", { name: "Карточки: Амир Темур" })).toBeInTheDocument();
    unmount();
    render(<QuizNextSteps score={8} total={10} heroSlug="x" heroNameUz="Nomi" heroNameRu={null} />);
    const group = screen.getByRole("region");
    expect(within(group).getByRole("link", { name: "Карточки: Nomi" })).toBeInTheDocument();
  });
});
