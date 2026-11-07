import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen, waitFor } from "@testing-library/react";
import NextSteps from "../NextSteps";
import { Lang, useLang } from "@/lib/lang";
import type { NextStep } from "@/lib/api";

/**
 * «Keyingi qadam» (B07): kartochkalar o'zbekcha va ruscha, engil rejimda oddiy
 * havolalar ro'yxati, excludeHref kartochkani yashiradi, bo'sh javob — hech narsa,
 * bosh sahifada yangi mehmonga blok yo'q.
 */
const nextMock = vi.fn<() => Promise<NextStep[]>>();
const apiMock = vi.fn();
const tokenMock = vi.fn<() => string | null>(() => "jwt");
const liteMock = vi.fn<() => boolean>(() => false);

vi.mock("@/lib/api", () => ({
  fetchNextSteps: () => nextMock(),
  api: (...args: unknown[]) => apiMock(...args),
  getToken: () => tokenMock(),
  getClientId: () => "bola-1",
}));
vi.mock("@/lib/lite", () => ({ useLite: () => liteMock() }));

function step(over: Partial<NextStep>): NextStep {
  return {
    kind: "WEAK_TOPIC",
    titleUz: "Temuriylar davri",
    titleRu: "Эпоха Темуридов",
    hintUz: "O'rtacha 40 % — takrorlab, 80 % ga chiqar",
    hintRu: "В среднем 40 % — повтори и дойди до 80 %",
    href: "/testlar?davr=temuriylar",
    xpHint: 25,
    priority: 2,
    ...over,
  };
}

const STEPS: NextStep[] = [
  step({}),
  step({
    kind: "HERO_TALK",
    titleUz: "Amir Temur bilan gaplash",
    titleRu: null,
    hintUz: "Shu davr ajdodi bilan suhbat",
    hintRu: null,
    href: "/qahramonlar/amir-temur",
    xpHint: 0,
    priority: 5,
  }),
  step({
    kind: "FILM",
    titleUz: "Film: Sohibqiron",
    titleRu: "Фильм: Повелитель",
    hintUz: "Shu davr filmi",
    hintRu: "Фильм этой эпохи",
    href: "/filmlar?film=3",
    xpHint: 30,
    priority: 6,
  }),
];

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

describe("NextSteps", () => {
  beforeEach(() => {
    localStorage.clear();
    switchLang("uz");
    nextMock.mockReset();
    apiMock.mockReset();
    tokenMock.mockReturnValue("jwt");
    liteMock.mockReturnValue(false);
    nextMock.mockResolvedValue(STEPS);
  });

  it("kartochkalarni o'zbekcha chizadi: sarlavha, tur, maslahat, XP va havola", async () => {
    render(<NextSteps variant="profile" />);

    expect(await screen.findByText("Temuriylar davri")).toBeInTheDocument();
    expect(screen.getByText("Keyingi qadam")).toBeInTheDocument();
    expect(screen.getByText("Katalog emas — aynan senga mos qadam")).toBeInTheDocument();
    expect(screen.getByText("Qaytadan urinib ko'r")).toBeInTheDocument();
    expect(screen.getByText("O'rtacha 40 % — takrorlab, 80 % ga chiqar")).toBeInTheDocument();
    expect(screen.getByText("+25 XP gacha")).toBeInTheDocument();
    // xpHint = 0 — belgi chiqmaydi
    expect(screen.queryByText("+0 XP gacha")).toBeNull();
    const link = screen.getByRole("link", { name: /Temuriylar davri/ });
    expect(link).toHaveAttribute("href", "/testlar?davr=temuriylar");
    expect(screen.getByRole("link", { name: /Film: Sohibqiron/ })).toHaveAttribute("href", "/filmlar?film=3");
  });

  it("ruscha tilda titleRu ni oladi, bo'lmasa o'zbekchasiga qaytadi", async () => {
    switchLang("ru");
    render(<NextSteps variant="profile" />);

    expect(await screen.findByText("Эпоха Темуридов")).toBeInTheDocument();
    expect(screen.getByText("Следующий шаг")).toBeInTheDocument();
    expect(screen.getByText("Повтори тему")).toBeInTheDocument();
    expect(screen.getByText("до +25 XP")).toBeInTheDocument();
    expect(screen.getByText("Фильм: Повелитель")).toBeInTheDocument();
    // titleRu = null — o'zbekcha sarlavha
    expect(screen.getByText("Amir Temur bilan gaplash")).toBeInTheDocument();
    expect(screen.queryByText("Temuriylar davri")).toBeNull();
  });

  it("hideKinds berilgan tur kartochkalari chizilmaydi (bosh sahifada topshiriq alohida kartada)", async () => {
    render(<NextSteps variant="profile" hideKinds={["WEAK_TOPIC"]} />);

    expect(await screen.findByRole("link", { name: /Film: Sohibqiron/ })).toBeInTheDocument();
    expect(screen.queryByText("Qaytadan urinib ko'r")).toBeNull();
  });

  it("engil rejimda Panelsiz oddiy havolalar ro'yxati", async () => {
    liteMock.mockReturnValue(true);
    const { container } = render(<NextSteps variant="home" limit={3} />);

    await screen.findByText("Temuriylar davri");
    expect(container.querySelector("ul")).not.toBeNull();
    expect(container.querySelectorAll("li")).toHaveLength(3);
    expect(container.querySelector(".tt-steel-surface")).toBeNull();
    expect(container.querySelector(".tt-reveal")).toBeNull();
    expect(screen.getByRole("link", { name: /Amir Temur bilan gaplash/ })).toHaveAttribute(
      "href",
      "/qahramonlar/amir-temur",
    );
  });

  it("excludeHref shu havolali kartochkani yashiradi", async () => {
    render(<NextSteps variant="result" excludeHref="/testlar?davr=temuriylar" />);

    expect(await screen.findByText("Amir Temur bilan gaplash")).toBeInTheDocument();
    expect(screen.queryByText("Temuriylar davri")).toBeNull();
  });

  it("limit kartochkalar sonini cheklaydi", async () => {
    render(<NextSteps variant="profile" limit={1} />);

    await screen.findByText("Temuriylar davri");
    expect(screen.queryByText("Amir Temur bilan gaplash")).toBeNull();
  });

  it("bo'sh javob — hech narsa chizilmaydi", async () => {
    nextMock.mockResolvedValue([]);
    const { container } = render(<NextSteps variant="profile" />);

    await waitFor(() => expect(nextMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("tarmoq xatosi — hech narsa chizilmaydi", async () => {
    nextMock.mockRejectedValue(new Error("network"));
    const { container } = render(<NextSteps variant="profile" />);

    await waitFor(() => expect(nextMock).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it("bosh sahifada: token ham, XP ham yo'q mehmonga so'rov yuborilmaydi va blok yo'q", async () => {
    tokenMock.mockReturnValue(null);
    apiMock.mockResolvedValue({ xp: 0 });
    const { container } = render(<NextSteps variant="home" />);

    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    expect(nextMock).not.toHaveBeenCalled();
    expect(container).toBeEmptyDOMElement();
  });

  it("bosh sahifada: tokensiz, lekin XP si bor mehmon tavsiyalarni ko'radi", async () => {
    tokenMock.mockReturnValue(null);
    apiMock.mockResolvedValue({ xp: 40 });
    render(<NextSteps variant="home" />);

    expect(await screen.findByText("Temuriylar davri")).toBeInTheDocument();
    expect(nextMock).toHaveBeenCalledTimes(1);
  });

  it("refreshKey o'zgarganda tavsiyalar qayta so'raladi", async () => {
    const { rerender } = render(<NextSteps variant="result" refreshKey="a" />);
    await screen.findByText("Temuriylar davri");
    expect(nextMock).toHaveBeenCalledTimes(1);

    rerender(<NextSteps variant="result" refreshKey="b" />);
    await waitFor(() => expect(nextMock).toHaveBeenCalledTimes(2));
  });
});
