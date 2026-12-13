import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * OfflineNotice: matn xato turiga qarab, tugma qayta urinadi, internet qaytganda
 * (window 'online') BIR marta o'zi qayta urinadi.
 *
 * `vi.resetModules()` — til modul darajasidagi keshda turadi (lib/lang.tsx).
 */
async function load(lang?: "uz" | "ru") {
  window.localStorage.clear();
  if (lang) window.localStorage.setItem("tirik-til", lang);
  vi.resetModules();
  const api = await import("@/lib/api");
  const { default: OfflineNotice } = await import("../OfflineNotice");
  return { OfflineNotice, ApiError: api.ApiError };
}

beforeEach(() => {
  Object.defineProperty(window.navigator, "onLine", { value: true, configurable: true });
});

describe("OfflineNotice", () => {
  it("xatosiz — «aloqa yo'q» matni va «Qayta urinish» tugmasi", async () => {
    const { OfflineNotice } = await load("uz");
    render(<OfflineNotice onRetry={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Aloqa yo'q. Internetni tekshirib, qayta urinib ko'r.");
    expect(screen.getByRole("button", { name: "Qayta urinish" })).toBeEnabled();
  });

  it("timeout va http turlariga mos matn", async () => {
    const { OfflineNotice, ApiError } = await load("uz");
    const { rerender } = render(<OfflineNotice error={new ApiError("timeout")} onRetry={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Server juda sekin javob beryapti");
    rerender(<OfflineNotice error={new ApiError("http", 500)} onRetry={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Nimadir buzildi (500)");
  });

  it("401/403 — ruxsat xatosi: kodsiz matn, «Qayta urinish» o'rniga kirish havolasi", async () => {
    const { OfflineNotice, ApiError } = await load("uz");
    const { rerender } = render(<OfflineNotice error={new ApiError("http", 403)} onRetry={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("hisobingga kir");
    expect(screen.getByRole("alert")).not.toHaveTextContent("403");
    expect(screen.queryByRole("button", { name: "Qayta urinish" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kirish" })).toHaveAttribute("href", "/kirish");
    rerender(<OfflineNotice error={new ApiError("http", 401)} onRetry={() => {}} />);
    expect(screen.getByRole("alert")).not.toHaveTextContent("401");
  });

  it("ruscha til", async () => {
    const { OfflineNotice } = await load("ru");
    render(<OfflineNotice onRetry={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Нет связи. Проверь интернет и попробуй ещё раз.");
    expect(screen.getByRole("button", { name: "Попробовать снова" })).toBeInTheDocument();
  });

  it("tugma bosilganda onRetry chaqiriladi", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const { OfflineNotice } = await load("uz");
    render(<OfflineNotice onRetry={onRetry} />);
    await user.click(screen.getByRole("button", { name: "Qayta urinish" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("retrying bo'lsa tugma o'chiq va «Urinilmoqda…» yoziladi", async () => {
    const { OfflineNotice } = await load("uz");
    render(<OfflineNotice onRetry={() => {}} retrying />);
    expect(screen.getByRole("button", { name: "Urinilmoqda…" })).toBeDisabled();
  });

  it("window 'online' hodisasi onRetry'ni faqat bir marta chaqiradi", async () => {
    const onRetry = vi.fn();
    const { OfflineNotice } = await load("uz");
    render(<OfflineNotice onRetry={onRetry} />);

    act(() => {
      window.dispatchEvent(new Event("online"));
      window.dispatchEvent(new Event("online"));
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Internet qaytdi — qayta yuklanmoqda")).toBeInTheDocument();
  });

  it("o'chirilgach 'online' hodisasiga javob bermaydi", async () => {
    const onRetry = vi.fn();
    const { OfflineNotice } = await load("uz");
    const { unmount } = render(<OfflineNotice onRetry={onRetry} />);
    unmount();
    window.dispatchEvent(new Event("online"));
    expect(onRetry).not.toHaveBeenCalled();
  });
});
