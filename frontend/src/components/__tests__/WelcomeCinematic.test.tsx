import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import WelcomeCinematic, { armWelcome } from "../WelcomeCinematic";

vi.mock("next/navigation", () => ({ usePathname: () => "/profil" }));

/**
 * Kinematik kirish faqat bayroq qo'yilganda (kirish/ro'yxatdan keyin) va
 * faqat BIR MARTA ko'rinadi; muddati tugagach yoki o'tkazib yuborilganda
 * DOM dan ketadi.
 */
describe("WelcomeCinematic", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
    window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("bayroq bo'lmasa hech narsa chizmaydi", () => {
    render(<WelcomeCinematic />);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("armWelcome dan keyin ko'rinadi, bayroq o'chadi, muddati tugagach ketadi", () => {
    armWelcome();
    render(<WelcomeCinematic />);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "TIRIK TARIX" })).toBeInTheDocument();
    // Harfma-harf: har bir harf alohida, kechikish bilan
    expect(document.querySelectorAll(".tt-intro-letter")).toHaveLength("TIRIK TARIX".length);
    // 10 kadr, har birida ikki rasm: xira fon va asl
    expect(document.querySelectorAll("figure")).toHaveLength(10);
    expect(document.querySelectorAll("figure img")).toHaveLength(20);
    // Fotosuratlarda muallif izohda (CC0 bo'lsa ham)
    expect(document.body.textContent).toContain("foto: Bgag");
    expect(document.body.textContent).toContain("Zafarnoma");
    expect(document.querySelector("canvas")).not.toBeNull();
    // Bayroq bir martalik — qayta chizilganda takrorlanmaydi
    expect(sessionStorage.getItem("tirik-welcome")).toBeNull();

    // Avval muddat tugaydi (so'nish boshlanadi), so'ng so'nish tugaydi —
    // ikkinchi taymer birinchisi ishlagach yaratiladi, shuning uchun ikki qadam
    act(() => {
      vi.advanceTimersByTime(10 * 2300 + 1400 + 10);
    });
    expect(screen.getByRole("dialog").className).toContain("tt-intro-out");
    act(() => {
      vi.advanceTimersByTime(800 + 10);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  /** Asosiy holat: qobiq allaqachon chizilgan, forma keyin armWelcome() chaqiradi. */
  it("chizilgandan KEYIN armWelcome chaqirilsa ham ko'rinadi", () => {
    render(<WelcomeCinematic />);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => {
      armWelcome();
    });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(sessionStorage.getItem("tirik-welcome")).toBeNull();
  });

  it("Escape bilan o'tkazib yuboriladi", () => {
    armWelcome();
    render(<WelcomeCinematic />);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    });
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  /** Harakat qisqartirilgan rejimda — bitta kadr, kattalashish sinfi yo'q, qisqa. */
  it("prefers-reduced-motion: statik va qisqa", () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    armWelcome();
    render(<WelcomeCinematic />);
    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(document.querySelectorAll("figure")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: "TIRIK TARIX" }).className).not.toContain("tt-intro-title");
    expect(document.querySelector("canvas")).toBeNull();
    act(() => {
      vi.advanceTimersByTime(2500 + 10);
    });
    act(() => {
      vi.advanceTimersByTime(800 + 10);
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
