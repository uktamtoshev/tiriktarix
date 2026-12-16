import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";

/** W4: marosim bo'lagi yuklanmasa (oflayn, deploydan keyin eski xesh) — sahifa yiqilmaydi. */
vi.mock("@/lib/api", () => ({
  getClientId: () => "bola",
  isTeacherApplicant: () => false,
  api: (path: string) =>
    path === "/api/ranks"
      ? Promise.resolve([])
      : path.endsWith("/stats")
        ? Promise.resolve({ achievements: [] })
        : Promise.resolve({ xp: 1, level: 1, pendingMilestone: 3 }),
}));
vi.mock("@/components/RewardCeremony", () => {
  throw new Error("ChunkLoadError");
});

import { RewardWatcher } from "../SiteChrome";

describe("RewardWatcher — bo'lak xatosi", () => {
  it("marosim jim o'tkaziladi, qolgan sahifa ishlaydi", async () => {
    render(
      <div>
        <p>sahifa</p>
        <RewardWatcher />
      </div>,
    );
    await new Promise((r) => setTimeout(r, 300));
    await waitFor(() => expect(screen.getByText("sahifa")).toBeInTheDocument());
    expect(document.querySelector("[data-ceremony]")).toBeNull();
  });
});
