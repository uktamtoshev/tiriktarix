import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import {
  acceptPair,
  endPair,
  flameTier,
  invitePair,
  nudgePair,
  pairErrorKey,
  pairPhase,
  partnerName,
  ruDays,
  usePairStreak,
  type PairState,
} from "@/lib/pairStreak";

/** Tarmoq: faqat authApi o'rniga soxta funksiya (yo'l va usul tekshiriladi). */
const authApi = vi.fn();
const getToken = vi.fn<() => string | null>();
const getRole = vi.fn<() => string>();

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  authApi: (...args: unknown[]) => authApi(...args),
  getToken: () => getToken(),
  getRole: () => getRole(),
  getClientId: () => "c-1",
}));

const BASE: PairState = {
  status: "NONE",
  pairId: null,
  partner: null,
  streakDays: 0,
  bestDays: 0,
  atRisk: false,
  meToday: false,
  partnerToday: false,
  canNudge: false,
  nudgedToday: false,
  since: null,
  week: [],
  outgoing: null,
  incoming: [],
  candidates: [],
};

const INVITE = { id: 3, profileId: 7, displayName: "Ali", rankEmoji: "⚔️", createdAt: "2026-12-10T05:00:00Z" };

const active = (over: Partial<PairState>): PairState => ({
  ...BASE,
  status: "ACTIVE",
  pairId: 1,
  partner: { profileId: 7, displayName: "Ali", rankEmoji: "⚔️" },
  ...over,
});

describe("pairPhase", () => {
  it("faol juftlik: kim bugun shug'ullangani bo'yicha", () => {
    expect(pairPhase(active({ meToday: true, partnerToday: true }))).toBe("bothDone");
    expect(pairPhase(active({ meToday: true, partnerToday: false }))).toBe("waitPartner");
    expect(pairPhase(active({ meToday: false, partnerToday: true }))).toBe("waitMe");
    expect(pairPhase(active({ atRisk: true }))).toBe("atRisk");
    expect(pairPhase(active({ atRisk: false }))).toBe("cold");
    // Ikkalasi bugun — xavf belgisi ahamiyatsiz
    expect(pairPhase(active({ meToday: true, partnerToday: true, atRisk: true }))).toBe("bothDone");
  });

  it("juft yo'q: kiruvchi taklif ustun, so'ng chiquvchi, so'ng tanlash", () => {
    expect(pairPhase({ ...BASE, incoming: [INVITE], outgoing: INVITE })).toBe("incoming");
    expect(pairPhase({ ...BASE, outgoing: INVITE })).toBe("outgoing");
    expect(pairPhase(BASE)).toBe("pick");
    expect(pairPhase({ ...BASE, status: "NO_CLASS" })).toBe("noClass");
  });
});

describe("flameTier / ruDays / partnerName", () => {
  it("olov bosqichlari", () => {
    expect([0, 1, 6, 7, 29, 30].map(flameTier)).toEqual([0, 1, 1, 2, 2, 3]);
  });

  it("ruscha kun shakllari", () => {
    expect([1, 2, 5, 11, 21].map(ruDays)).toEqual(["день", "дня", "дней", "дней", "день"]);
    expect(ruDays(22)).toBe("дня");
    expect(ruDays(14)).toBe("дней");
  });

  it("bo'sh taxallus — «Sinfdosh» / «Одноклассник»", () => {
    expect(partnerName(null, "ru")).toBe("Одноклассник");
    expect(partnerName("  ", "uz")).toBe("Sinfdosh");
    expect(partnerName(" Ali ", "ru")).toBe("Ali");
  });
});

describe("tarmoq", () => {
  beforeEach(() => {
    authApi.mockReset();
    authApi.mockResolvedValue(BASE);
    getToken.mockReset();
    getRole.mockReset();
  });

  it("amallar to'g'ri yo'l va usul bilan yuboriladi", async () => {
    await invitePair(7);
    expect(authApi).toHaveBeenLastCalledWith("/api/classroom/pair/invite", {
      method: "POST",
      body: JSON.stringify({ profileId: 7 }),
    });
    await acceptPair(3);
    expect(authApi).toHaveBeenLastCalledWith("/api/classroom/pair/invites/3/accept", { method: "POST" });
    await nudgePair();
    expect(authApi).toHaveBeenLastCalledWith("/api/classroom/pair/nudge", { method: "POST" });
    await endPair();
    expect(authApi).toHaveBeenLastCalledWith("/api/classroom/pair", { method: "DELETE" });
  });

  it("mehmon va o'qituvchi uchun so'rov ketmaydi", async () => {
    getToken.mockReturnValue(null);
    getRole.mockReturnValue("USER");
    const guest = renderHook(() => usePairStreak());
    getToken.mockReturnValue("tok");
    getRole.mockReturnValue("TEACHER");
    const teacher = renderHook(() => usePairStreak());
    await new Promise((r) => setTimeout(r, 10));
    expect(authApi).not.toHaveBeenCalled();
    expect(guest.result.current.data).toBeUndefined();
    expect(teacher.result.current.data).toBeUndefined();
  });

  it("kirgan o'quvchi holatni bir marta so'raydi", async () => {
    getToken.mockReturnValue("tok");
    getRole.mockReturnValue("USER");
    const a = renderHook(() => usePairStreak());
    const b = renderHook(() => usePairStreak());
    await waitFor(() => expect(a.result.current.data).toEqual(BASE));
    expect(b.result.current.data).toEqual(BASE);
    expect(authApi).toHaveBeenCalledTimes(1);
    expect(authApi).toHaveBeenCalledWith("/api/classroom/pair");
  });
});

describe("pairErrorKey: server kodi → mijoz matni kaliti", () => {
  it("taklif: 409 — juft bor, 429 — keyinroq, 404 — topilmadi", () => {
    expect(pairErrorKey(409, "invite")).toBe("taken");
    expect(pairErrorKey(429, "invite")).toBe("later");
    expect(pairErrorKey(404, "invite")).toBe("notFound");
  });
  it("qabul/rad/bekor: 404 va 409 — taklif eskirgan", () => {
    expect(pairErrorKey(404, "respond")).toBe("stale");
    expect(pairErrorKey(409, "respond")).toBe("stale");
  });
  it("turtki: 429 — ertaga, 409 — sherik shug'ullangan, 404 — juft yo'q", () => {
    expect(pairErrorKey(429, "nudge")).toBe("nudgeTomorrow");
    expect(pairErrorKey(409, "nudge")).toBe("partnerDone");
    expect(pairErrorKey(404, "nudge")).toBe("noPair");
    expect(pairErrorKey(404, "end")).toBe("noPair");
  });
  it("noma'lum kod yoki tarmoq xatosi — null (zaxira matn)", () => {
    expect(pairErrorKey(500, "invite")).toBeNull();
    expect(pairErrorKey(null, "nudge")).toBeNull();
  });
});
