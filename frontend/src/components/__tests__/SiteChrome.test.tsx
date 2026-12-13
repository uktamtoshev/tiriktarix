import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import SiteChrome from "../SiteChrome";

let pathname = "/";

vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

describe("SiteChrome", () => {
  afterEach(() => {
    pathname = "/";
  });

  it("ota-ona sahifasida (B50) bolalar qobig'i chizilmaydi", () => {
    pathname = "/ota-ona/abc";
    render(
      <SiteChrome>
        <p>sarlavha</p>
      </SiteChrome>,
    );
    expect(screen.queryByText("sarlavha")).not.toBeInTheDocument();
  });

  it("/admin va /oqituvchi da ham yo'q", () => {
    for (const p of ["/admin", "/oqituvchi/sinflar"]) {
      pathname = p;
      const { unmount } = render(
        <SiteChrome>
          <p>sarlavha</p>
        </SiteChrome>,
      );
      expect(screen.queryByText("sarlavha")).not.toBeInTheDocument();
      unmount();
    }
  });

  it("bolalar sahifasida (/profil) chiziladi", () => {
    pathname = "/profil";
    render(
      <SiteChrome>
        <p>sarlavha</p>
      </SiteChrome>,
    );
    expect(screen.getByText("sarlavha")).toBeInTheDocument();
  });
});
