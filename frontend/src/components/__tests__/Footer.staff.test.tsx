import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import Footer from "../Footer";
import { saveSession } from "@/lib/api";

vi.mock("@/lib/catalog", () => ({ useMyClass: () => ({ inClass: false }) }));

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("Footer: boshqaruv paneli havolasi faqat xodimga", () => {
  it("mehmon va o'quvchi ko'rmaydi", async () => {
    saveSession("jwt", "c1", "USER");
    render(<Footer />);
    await new Promise((r) => setTimeout(r, 20));
    expect(document.querySelector('a[href="/admin"]')).toBeNull();
  });

  it("admin roli yoki panel tokeni bo'lsa ko'rinadi", async () => {
    saveSession("jwt", "c1", "ADMIN");
    render(<Footer />);
    await waitFor(() => expect(document.querySelector('a[href="/admin"]')).not.toBeNull());
  });
});
