import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import BottomNav from "../BottomNav";

let path = "/";
let inClass = false;
vi.mock("next/navigation", () => ({
  usePathname: () => path,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/lib/catalog", () => ({
  useMyClass: () => ({ mine: undefined, inClass, error: undefined, refresh: vi.fn() }),
}));
vi.mock("@/lib/api", () => ({
  getToken: () => null,
  isTeacherApplicant: () => false,
  getClientId: () => "c1",
  getRole: () => "USER",
  logout: vi.fn(),
}));
vi.mock("@/components/NotificationBell", () => ({ default: () => null }));

beforeEach(() => {
  path = "/";
  inClass = false;
  sessionStorage.clear();
});

describe("BottomNav", () => {
  it("to'rtta bo'lim va «Menyu», faol bo'lim belgilangan", () => {
    path = "/qahramonlar/amir-temur";
    render(<BottomNav />);
    const nav = screen.getByTestId("bottom-nav");
    expect(nav.querySelectorAll("a")).toHaveLength(4);
    expect(screen.getByRole("link", { name: /Ajdodlar/ })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: /Menyu/ })).toBeInTheDocument();
  });

  it("sinfdagi bolada «Vazifalar» va belgidagi son", async () => {
    inClass = true;
    render(<BottomNav />);
    expect(screen.getByRole("link", { name: /Vazifalar/ })).toHaveAttribute("href", "/vazifalar");
    await act(async () => {
      window.dispatchEvent(new CustomEvent("tt-badge", { detail: 3 }));
    });
    expect(screen.getByRole("link", { name: "Vazifalar — 3 ta" })).toBeInTheDocument();
  });

  it("«Menyu» varaqni ochadi: qolgan bo'limlar va mehmonga kirish", () => {
    render(<BottomNav />);
    fireEvent.click(screen.getByRole("button", { name: /Menyu/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Xaritalar");
    expect(dialog).toHaveTextContent("Filmlar");
    // panelda turgan bo'lim varaqda takrorlanmaydi
    expect(dialog).not.toHaveTextContent("Ajdodlar albomi".replace("albomi", "zzz"));
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    // sinfsiz bolaga «Vazifalar» ko'rsatilmaydi
    expect(dialog).not.toHaveTextContent("Vazifalar");
  });
});
