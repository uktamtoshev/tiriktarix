import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import InAppBrowserNotice from "../InAppBrowserNotice";

let path = "/";
vi.mock("next/navigation", () => ({ usePathname: () => path }));

const realUA = navigator.userAgent;
function setUA(ua: string) {
  Object.defineProperty(window.navigator, "userAgent", { value: ua, configurable: true });
}

beforeEach(() => {
  path = "/";
  localStorage.clear();
});
afterEach(() => setUA(realUA));

describe("InAppBrowserNotice", () => {
  it("Telegram ichida maslahat chiqadi va «Yopish» 14 kunga yashiradi", async () => {
    setUA("Mozilla/5.0 (Linux; Android 13) Telegram-Android/11.2.0");
    render(<InAppBrowserNotice />);
    expect(await screen.findByTestId("inapp-notice")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Yopish" }));
    expect(screen.queryByTestId("inapp-notice")).not.toBeInTheDocument();
    expect(Number(localStorage.getItem("tirik-inapp-dismissed"))).toBeGreaterThan(0);
  });

  it("oddiy brauzerda va test sahifasida chiqmaydi", async () => {
    setUA("Mozilla/5.0 (Linux; Android 13) Chrome/131.0 Mobile Safari/537.36");
    const { unmount } = render(<InAppBrowserNotice />);
    await new Promise((r) => setTimeout(r, 10));
    expect(screen.queryByTestId("inapp-notice")).not.toBeInTheDocument();
    unmount();
    setUA("Telegram-Android/11.2.0");
    path = "/testlar";
    render(<InAppBrowserNotice />);
    await new Promise((r) => setTimeout(r, 10));
    expect(screen.queryByTestId("inapp-notice")).not.toBeInTheDocument();
  });
});
