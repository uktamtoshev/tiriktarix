import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import ClassInvite from "../ClassInvite";
import { Lang, useLang } from "@/lib/lang";

const toCanvas = vi.fn().mockResolvedValue(undefined);
vi.mock("qrcode", () => ({ toCanvas: (...args: unknown[]) => toCanvas(...args), default: {} }));

/** Sinf taklifi: kodni va havolani nusxalash, QR oynasini ochish/yopish. */
function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

const writeText = vi.fn();

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  writeText.mockReset().mockResolvedValue(undefined);
  toCanvas.mockClear();
  vi.stubGlobal("navigator", { clipboard: { writeText } });
});
afterEach(() => vi.unstubAllGlobals());

describe("ClassInvite", () => {
  it("«Nusxalash» kodni buferga qo'yadi va tost ko'rsatadi", async () => {
    render(<ClassInvite code="K7M3PX" nameUz="7-A" />);
    fireEvent.click(screen.getByRole("button", { name: "Sinf kodini nusxalash" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("K7M3PX"));
    expect(await screen.findByText("Nusxalandi")).toBeInTheDocument();
  });

  it("«Havola» URL ni nusxalaydi va matn sifatida ko'rsatadi", async () => {
    render(<ClassInvite code="K7M3PX" nameUz="7-A" />);
    fireEvent.click(screen.getByRole("button", { name: /Havola/ }));
    const url = `${window.location.origin}/sinfim?kod=K7M3PX`;
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(url));
    expect(await screen.findByText("Havola nusxalandi")).toBeInTheDocument();
    expect(screen.getByTestId("invite-url")).toHaveTextContent(url);
  });

  it("«QR ko'rsatish» oyna ochadi (kod bilan), Esc yopadi", async () => {
    render(<ClassInvite code="K7M3PX" nameUz="7-A" schoolUz="12-maktab" />);
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /QR/ }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("K7M3PX");
    expect(dialog).toHaveTextContent("7-A");
    await waitFor(() => expect(toCanvas).toHaveBeenCalledTimes(1));
    expect(toCanvas.mock.calls[0][1]).toBe(`${window.location.origin}/sinfim?kod=K7M3PX`);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("«Yopish» tugmasi oynani yopadi", async () => {
    render(<ClassInvite code="K7M3PX" nameUz="7-A" />);
    fireEvent.click(screen.getByRole("button", { name: /QR/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Yopish" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("compact — faqat ikkita tugma (kod, QR)", () => {
    render(<ClassInvite code="K7M3PX" nameUz="7-A" compact />);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("rus tilida matnlar almashadi", () => {
    switchLang("ru");
    render(<ClassInvite code="K7M3PX" nameUz="7-A" />);
    expect(screen.getByRole("button", { name: "Копировать код класса" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ссылка/ })).toBeInTheDocument();
  });
});
