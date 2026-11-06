import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QahramonlarPage from "../page";

/**
 * Ajdodlar zali: javob kelguncha skeleton ko'rinadi, «Hech kim topilmadi»
 * esa faqat muvaffaqiyatli BO'SH javobdan keyin. Mock faqat testda.
 */
const api = vi.fn();

vi.mock("@/lib/api", async (orig) => {
  const actual = await orig<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: (...args: unknown[]) => api(...args),
    fetchProgressSummary: () => Promise.resolve(null),
  };
});

beforeEach(() => {
  api.mockReset();
  window.localStorage.clear();
});

describe("Ajdodlar zali — yuklash holatlari", () => {
  it("javob kelguncha skeleton bor, «bo'sh» yozuvi yo'q; bo'sh javobdan keyin yozuv chiqadi", async () => {
    let resolveHeroes: (v: unknown[]) => void = () => {};
    api.mockImplementation((path: string) => {
      if (path.startsWith("/api/heroes")) {
        return new Promise((resolve) => {
          resolveHeroes = resolve as (v: unknown[]) => void;
        });
      }
      return Promise.resolve([]);
    });

    render(<QahramonlarPage />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText(/Hech kim topilmadi/i)).not.toBeInTheDocument();
    expect(screen.queryByText("Bu tarix hali tayyorlanmoqda")).not.toBeInTheDocument();

    resolveHeroes([]);

    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    // Bo'sh javobdan keyin bo'sh holat matni paydo bo'ladi
    expect(screen.getByText("Bu tarix hali tayyorlanmoqda")).toBeInTheDocument();
  });

  it("xatoda OfflineNotice va «Qayta urinish» chiqadi, bosilganda qayta so'raydi", async () => {
    api.mockImplementation((path: string) =>
      path.startsWith("/api/heroes") ? Promise.reject(new TypeError("net")) : Promise.resolve([]),
    );

    render(<QahramonlarPage />);

    const retry = await screen.findByRole("button", { name: "Qayta urinish" });
    const before = api.mock.calls.filter((c) => String(c[0]).startsWith("/api/heroes")).length;
    await userEvent.setup().click(retry);
    await waitFor(() =>
      expect(api.mock.calls.filter((c) => String(c[0]).startsWith("/api/heroes")).length).toBe(before + 1),
    );
  });
});
