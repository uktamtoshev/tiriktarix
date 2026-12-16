import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

/**
 * W4: bitta mukofot kuzatuvchisi — seriya, unvon, medal bitta navbatda.
 * Marosim ekranining o'zi bu yerda soxta: navbat mantig'i tekshiriladi.
 */
type P = { xp: number; level: number; pendingMilestone: number };
const state = vi.hoisted(() => ({
  profile: { xp: 4, level: 1, pendingMilestone: 0 } as P,
  earned: ["a"] as string[],
  statsCalls: 0,
}));

vi.mock("@/lib/api", () => ({
  getClientId: () => "bola",
  isTeacherApplicant: () => false,
  api: (path: string) => {
    if (path === "/api/ranks")
      return Promise.resolve([
        { minLevel: 1, nameUz: "Boshlovchi", nameRu: null, emoji: "🌱" },
        { minLevel: 5, nameUz: "Ilg'or", nameRu: null, emoji: "📜" },
      ]);
    if (path.endsWith("/stats")) {
      state.statsCalls++;
      return Promise.resolve({
        achievements: ["a", "b", "c"].map((code) => ({ code, earned: state.earned.includes(code), titleUz: code })),
      });
    }
    return Promise.resolve({ ...state.profile });
  },
}));

vi.mock("@/components/RewardCeremony", () => ({
  default: ({ item, onClose }: { item: { kind: string; more?: number; medal?: { code: string } }; onClose: () => void }) => (
    <div data-testid={`${item.kind}-ceremony`}>
      {item.medal?.code}
      {item.more ? ` +${item.more}` : ""}
      <button onClick={onClose}>yop</button>
    </div>
  ),
}));

import { RewardWatcher } from "../SiteChrome";

beforeEach(() => {
  localStorage.clear();
  state.profile = { xp: 4, level: 1, pendingMilestone: 0 };
  state.earned = ["a"];
  state.statsCalls = 0;
});
afterEach(() => vi.useRealTimers());

describe("RewardWatcher", () => {
  it("birinchi ko'rish jim; XP oshganda yangi medallar — bitta marosim, «+N»", async () => {
    render(<RewardWatcher />);
    await waitFor(() => expect(state.statsCalls).toBe(1));
    await waitFor(() => expect(localStorage.getItem("tirik-mukofot:bola")).toContain('"medals":["a"]'));
    expect(screen.queryByTestId("medal-ceremony")).toBeNull();

    // XP o'zgarmagan «tirik-xp» — /stats so'ralmaydi
    await act(async () => {
      window.dispatchEvent(new Event("tirik-xp"));
      await new Promise((r) => setTimeout(r, 1400));
    });
    expect(state.statsCalls).toBe(1);

    state.profile = { xp: 10, level: 1, pendingMilestone: 0 };
    state.earned = ["a", "b", "c"];
    act(() => {
      window.dispatchEvent(new Event("tirik-xp"));
    });
    const cer = await screen.findByTestId("medal-ceremony", undefined, { timeout: 3000 });
    expect(cer).toHaveTextContent("b +1");
    expect(state.statsCalls).toBe(2);
  });

  it("seriya va yangi unvon birga — avval seriya, keyin unvon", async () => {
    localStorage.setItem("tirik-mukofot:bola", JSON.stringify({ rankMin: 1, medals: ["a"] }));
    state.profile = { xp: 500, level: 5, pendingMilestone: 7 };
    render(<RewardWatcher />);
    await screen.findByTestId("streak-ceremony");
    expect(screen.queryByTestId("rank-ceremony")).toBeNull();
    fireEvent.click(screen.getByText("yop"));
    await screen.findByTestId("rank-ceremony");
    fireEvent.click(screen.getByText("yop"));
    await waitFor(() => expect(screen.queryByTestId("rank-ceremony")).toBeNull());
  });
});
