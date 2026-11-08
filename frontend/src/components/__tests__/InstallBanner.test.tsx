import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import InstallBanner from "../InstallBanner";
import { readDismissed, setInstallPrompt, type InstallPromptEvent } from "@/lib/pwa";

function fakePrompt(outcome: "accepted" | "dismissed" = "accepted") {
  const e = new Event("beforeinstallprompt") as InstallPromptEvent;
  e.prompt = vi.fn(() => Promise.resolve());
  Object.defineProperty(e, "userChoice", { value: Promise.resolve({ outcome }) });
  return e;
}

beforeEach(() => {
  window.localStorage.clear();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false }) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  act(() => setInstallPrompt(null));
});

describe("InstallBanner", () => {
  it("taklif bo'lmasa chizilmaydi", async () => {
    render(<InstallBanner />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 5));
    });
    expect(screen.queryByRole("button", { name: "O'rnatish" })).not.toBeInTheDocument();
  });

  it("taklif bo'lsa «O'rnatish» va «Keyin» tugmalari chiqadi", async () => {
    render(<InstallBanner />);
    act(() => setInstallPrompt(fakePrompt()));
    expect(await screen.findByRole("button", { name: "O'rnatish" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Keyin" })).toBeInTheDocument();
  });

  it("«Keyin» bannerni yashiradi va vaqtni saqlaydi", async () => {
    render(<InstallBanner />);
    act(() => setInstallPrompt(fakePrompt()));
    fireEvent.click(await screen.findByRole("button", { name: "Keyin" }));
    expect(screen.queryByRole("button", { name: "O'rnatish" })).not.toBeInTheDocument();
    expect(readDismissed()).not.toBeNull();
  });

  it("«O'rnatish» brauzer taklifini chaqiradi; qabul qilinsa banner yo'qoladi", async () => {
    const e = fakePrompt("accepted");
    render(<InstallBanner />);
    act(() => setInstallPrompt(e));
    fireEvent.click(await screen.findByRole("button", { name: "O'rnatish" }));
    await vi.waitFor(() => expect(screen.queryByRole("button", { name: "O'rnatish" })).not.toBeInTheDocument());
    expect(e.prompt).toHaveBeenCalledTimes(1);
  });

  it("ilova (standalone) rejimida chiqmaydi", async () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    render(<InstallBanner />);
    act(() => setInstallPrompt(fakePrompt()));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 5));
    });
    expect(screen.queryByRole("button", { name: "O'rnatish" })).not.toBeInTheDocument();
  });
});
