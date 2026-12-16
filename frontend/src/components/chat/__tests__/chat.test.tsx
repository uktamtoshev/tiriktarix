import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setLiteSetting } from "@/lib/lite";
import InkReveal from "../InkReveal";
import ChatMessage from "../ChatMessage";
import { HeroCompactPortrait, HeroShrine } from "../HeroPortrait";
import { heroMorphName, heroMorphStyle, markHeroMorph, takeHeroMorph, HERO_MORPH_TTL_MS } from "@/lib/heroMorph";

/** W3: ajdod uyg'onadi — siyoh, muhr, tosh yozuvi, portret va o'tish nomi. */

function mockReduced(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({
      matches: reduced,
      addEventListener() {},
      removeEventListener() {},
    })),
  );
}

beforeEach(() => {
  mockReduced(false);
  act(() => setLiteSetting("off"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  act(() => setLiteSetting("auto"));
});

describe("InkReveal", () => {
  it("to'liq rejimda harflar alohida, ekran o'quvchi butun matnni oladi", () => {
    render(<InkReveal text="Salom, bola!" />);
    const root = screen.getByTestId("ink-reveal");
    expect(root.querySelector(".sr-only")?.textContent).toBe("Salom, bola!");
    const chars = root.querySelectorAll(".tt-ink-char");
    expect(chars).toHaveLength("Salom, bola!".length);
    expect(chars[0].parentElement).toHaveAttribute("aria-hidden", "true");
  });

  it("butun yozuv 1,2 s ichida tugaydi (uzun matnda ham)", () => {
    const text = "a".repeat(400);
    render(<InkReveal text={text} />);
    const chars = screen.getByTestId("ink-reveal").querySelectorAll<HTMLElement>(".tt-ink-char");
    const lastDelay = parseInt(chars[chars.length - 1].style.animationDelay, 10);
    expect(lastDelay + 280).toBeLessThanOrEqual(1200);
  });

  it("bosilsa — darrov oddiy matn va onDone", () => {
    const onDone = vi.fn();
    const { container } = render(<InkReveal text="Salom" onDone={onDone} />);
    fireEvent.click(screen.getByTestId("ink-reveal"));
    expect(container.textContent).toBe("Salom");
    expect(container.querySelector(".tt-ink-char")).toBeNull();
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("engil rejimda — oddiy matn", () => {
    act(() => setLiteSetting("on"));
    const { container } = render(<InkReveal text="Salom" />);
    expect(container.innerHTML).toBe("Salom");
  });

  it("«harakatni kamaytirish»da — oddiy matn", () => {
    mockReduced(true);
    const { container } = render(<InkReveal text="Salom" />);
    expect(container.innerHTML).toBe("Salom");
  });
});

describe("ChatMessage", () => {
  it("manbali javob — surg'uch muhr tushadi, manba matni darrov bor", () => {
    render(
      <ChatMessage message={{ role: "hero", text: "Javob", source: "Zafarnoma" }} text="Javob" accent="zar" />,
    );
    expect(screen.getByText("Zafarnoma")).toBeInTheDocument();
    expect(document.querySelector(".tt-seal-drop")).not.toBeNull();
  });

  it("rad javobi — toshdan bo'rtib chiqadigan yozuv", () => {
    render(
      <ChatMessage
        message={{ role: "hero", text: "Tarix sukut saqlaydi", refusal: "NO_FACT" }}
        text="Tarix sukut saqlaydi"
        accent="zar"
      />,
    );
    expect(screen.getByText("Tarix sukut saqlaydi")).toHaveClass("tt-engrave");
  });

  it("siyoh faqat ink=true da", () => {
    const { rerender } = render(
      <ChatMessage message={{ role: "hero", text: "Salom", greeting: true }} text="Salom" accent="zar" />,
    );
    expect(screen.queryByTestId("ink-reveal")).toBeNull();
    rerender(<ChatMessage message={{ role: "hero", text: "Salom", greeting: true }} text="Salom" accent="zar" ink />);
    expect(screen.getByTestId("ink-reveal")).toBeInTheDocument();
  });
});

describe("HeroPortrait", () => {
  it("mehrob kvadrat — o'lchami tasvir yuklanishidan oldin ma'lum", () => {
    const { container } = render(
      <HeroShrine emoji="⚔️" portraitUrl="/p.webp" fullUrl="/p.webp" alt="Amir Temur" accent="zar" />,
    );
    expect(container.firstElementChild).toHaveClass("aspect-square");
    expect(screen.getByAltText("Amir Temur")).toHaveClass("tt-kenburns");
  });

  it("tasvirsiz ajdod — katta medalyon «uyg'onadi», o'tish nomi medalyonda", () => {
    const { container } = render(
      <HeroShrine emoji="⚔️" alt="Spitamen" accent="qon" morphName="tt-hero-spitamen" />,
    );
    const medallion = container.querySelector<HTMLElement>("[data-hero-portrait]")!;
    expect(medallion).toHaveClass("tt-awake");
    expect(medallion.style.viewTransitionName).toBe("tt-hero-spitamen");
    expect((container.firstElementChild as HTMLElement).style.viewTransitionName).toBe("");
  });

  it("ixcham portret — nom faqat berilganda", () => {
    const { container, rerender } = render(<HeroCompactPortrait emoji="⚔️" alt="" accent="zar" />);
    const m = () => container.querySelector<HTMLElement>("[data-hero-portrait]")!;
    expect(m().style.viewTransitionName).toBe("");
    rerender(<HeroCompactPortrait emoji="⚔️" alt="" accent="zar" morphName="tt-hero-x" />);
    expect(m().style.viewTransitionName).toBe("tt-hero-x");
  });
});

describe("heroMorph", () => {
  it("nom slugdan, faqat ruxsat etilgan belgilar", () => {
    expect(heroMorphName("amir-temur")).toBe("tt-hero-amir-temur");
    expect(heroMorphName("Ibn Sino'")).toBe("tt-hero-ibn-sino-");
    expect(heroMorphStyle(undefined)).toBeUndefined();
  });

  it("o'tish faqat shu ajdod uchun va TTL ichida kutiladi", () => {
    vi.useFakeTimers();
    markHeroMorph("bobur");
    expect(takeHeroMorph("bobur")).toBe(true);
    expect(takeHeroMorph("amir-temur")).toBe(false);
    vi.advanceTimersByTime(HERO_MORPH_TTL_MS + 1);
    expect(takeHeroMorph("bobur")).toBe(false);
  });
});
