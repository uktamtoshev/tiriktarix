import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * api() / authApi(): taymaut, tarmoq xatosi va HTTP xatosi bolalarcha matn bilan.
 *
 * NEGA `vi.resetModules()`. Til `lib/lang.tsx` ichidagi modul darajasidagi
 * keshda turadi — har test modullarni qaytadan yuklab, tilni localStorage'dan
 * yangidan o'qiydi.
 */
async function load(lang?: "uz" | "ru") {
  window.localStorage.clear();
  if (lang) window.localStorage.setItem("tirik-til", lang);
  vi.resetModules();
  return import("../api");
}

/** Signal to'xtatilganda AbortError bilan rad etiladigan "osilib qolgan" fetch. */
function hangingFetch() {
  return vi.fn((_url: string, init?: RequestInit) => {
    return new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => {
        reject(new DOMException("The operation was aborted.", "AbortError"));
      });
    });
  });
}

function setOnline(value: boolean) {
  Object.defineProperty(window.navigator, "onLine", { value, configurable: true });
}

beforeEach(() => {
  setOnline(true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("api()", () => {
  it("45 soniyadan keyin so'rovni to'xtatib, timeout ApiError tashlaydi", async () => {
    vi.useFakeTimers();
    const fetchMock = hangingFetch();
    vi.stubGlobal("fetch", fetchMock);
    const { api, ApiError, API_TIMEOUT_MS } = await load("uz");

    const result = api("/api/x").catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS - 1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(2);
    const err = await result;
    expect(err).toBeInstanceOf(ApiError);
    expect((err as InstanceType<typeof ApiError>).kind).toBe("timeout");
    expect((err as Error).message).toBe(
      "Server juda sekin javob beryapti. Birozdan so'ng qayta urinib ko'r.",
    );
  });

  it("POST uzoqroq taymaut oladi (server bajarib bo'lgan bo'lishi mumkin)", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hangingFetch());
    const { api, API_TIMEOUT_MS, API_WRITE_TIMEOUT_MS } = await load("uz");
    expect(API_WRITE_TIMEOUT_MS).toBeGreaterThan(API_TIMEOUT_MS);

    const result = api("/api/x", { method: "POST", body: "{}" }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS + 1000);
    let settled = false;
    void result.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(API_WRITE_TIMEOUT_MS - API_TIMEOUT_MS);
    expect(((await result) as { kind: string }).kind).toBe("timeout");
  });

  it("timeoutMs bilan taymautni o'zgartirish mumkin", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hangingFetch());
    const { api } = await load("uz");

    const result = api("/api/x", undefined, { timeoutMs: 30_000 }).catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(20_000);
    let settled = false;
    void result.then(() => (settled = true));
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(10_001);
    expect(((await result) as { kind: string }).kind).toBe("timeout");
  });

  it("fetch TypeError tashlasa — offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const { api, ApiError } = await load("uz");

    const err = await api("/api/x").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as InstanceType<typeof ApiError>).kind).toBe("offline");
    expect((err as Error).message).toBe("Aloqa yo'q. Internetni tekshirib, qayta urinib ko'r.");
  });

  it("navigator.onLine=false va noma'lum xato — offline", async () => {
    setOnline(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("boom")));
    const { api, isOffline } = await load("uz");

    expect(isOffline()).toBe(true);
    const err = await api("/api/x").catch((e: unknown) => e);
    expect((err as { kind: string }).kind).toBe("offline");
  });

  it("500 — http, status bilan va bolalarcha matn (uz)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const { api } = await load("uz");

    const err = await api("/api/x").catch((e: unknown) => e);
    expect(err).toMatchObject({ kind: "http", status: 500 });
    expect((err as Error).message).toBe("Nimadir buzildi (500). Qayta urinib ko'r.");
  });

  it("500 — ruscha matn, til localStorage'dan olinadi", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    const { api } = await load("ru");

    const err = await api("/api/x").catch((e: unknown) => e);
    expect((err as Error).message).toBe("Что-то сломалось (500). Попробуй ещё раз.");
  });

  it("muvaffaqiyatli javobni JSON sifatida qaytaradi", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({ a: 1 }) }),
    );
    const { api } = await load("uz");
    await expect(api("/api/x")).resolves.toEqual({ a: 1 });
  });

  it("chaqiruvchining o'z signali to'xtatsa — taymaut emas, AbortError qaytadi", async () => {
    vi.stubGlobal("fetch", hangingFetch());
    const { api } = await load("uz");

    const controller = new AbortController();
    const result = api("/api/x", { signal: controller.signal }).catch((e: unknown) => e);
    controller.abort();
    expect((await result) as { name: string }).toMatchObject({ name: "AbortError" });
  });
});

describe("authApi()", () => {
  it("serverning o'z xabari ustun, status saqlanadi", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 404,
        json: () => Promise.resolve({ message: "Bunday kodli sinf topilmadi." }),
      }),
    );
    const { authApi } = await load("uz");

    const err = await authApi("/api/x").catch((e: unknown) => e);
    expect(err).toMatchObject({ kind: "http", status: 404, message: "Bunday kodli sinf topilmadi." });
  });

  it("serverda xabar yo'q bo'lsa — bolalarcha umumiy matn", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 503, json: () => Promise.reject(new Error("no json")) }),
    );
    const { authApi } = await load("ru");

    const err = await authApi("/api/x").catch((e: unknown) => e);
    expect(err).toMatchObject({ kind: "http", status: 503 });
    expect((err as Error).message).toBe("Что-то сломалось (503). Попробуй ещё раз.");
  });

  it("bo'sh 200 javob — undefined", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 200, text: () => Promise.resolve("") }),
    );
    const { authApi } = await load("uz");
    await expect(authApi("/api/x")).resolves.toBeUndefined();
  });

  it("tarmoq uzilsa — offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const { authApi } = await load("uz");
    const err = await authApi("/api/x").catch((e: unknown) => e);
    expect((err as { kind: string }).kind).toBe("offline");
  });
});

/**
 * Yaroqsiz token (muddati o'tgan yoki eski kalit bilan imzolangan): server 401 beradi —
 * sessiya o'zi tozalanadi va sarlavha 'tirik-xp' orqali «mehmon» holatiga o'tadi.
 */
describe("401 — eskirgan sessiya", () => {
  const TOKEN = "tirik-tarix-token";
  const unauthorized = () =>
    vi.fn().mockResolvedValue({ ok: false, status: 401, json: () => Promise.reject(new Error("no json")) });

  async function signedIn() {
    const mod = await load("uz");
    mod.saveSession("eski-token", "cid-1", "USER");
    return mod;
  }

  it("authApi: token bilan ketgan so'rovga 401 — chiqiladi va sarlavha xabardor qilinadi", async () => {
    vi.stubGlobal("fetch", unauthorized());
    const { authApi, getToken } = await signedIn();
    const events = vi.fn();
    window.addEventListener("tirik-xp", events);
    try {
      const err = await authApi("/api/me/notifications").catch((e: unknown) => e);
      expect(err).toMatchObject({ kind: "http", status: 401 });
      expect(getToken()).toBeNull();
      expect(window.localStorage.getItem("tirik-tarix-role")).toBeNull();
      expect(events).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener("tirik-xp", events);
    }
  });

  it("api(): egasi yo'lida token bilan 401 — ham chiqiladi", async () => {
    vi.stubGlobal("fetch", unauthorized());
    const { api, getToken } = await signedIn();
    await api("/api/profile/cid-1/stats").catch(() => undefined);
    expect(getToken()).toBeNull();
  });

  it("403 sessiyani o'chirmaydi (begona profil — token yaroqli)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 403, json: () => Promise.reject(new Error("no json")) }),
    );
    const { authApi, getToken } = await signedIn();
    await authApi("/api/kimbu/today").catch(() => undefined);
    expect(getToken()).toBe("eski-token");
  });

  it("kirish so'rovining 401 i — noto'g'ri parol, sessiyaga tegilmaydi", async () => {
    vi.stubGlobal("fetch", unauthorized());
    const { authApi, getToken } = await signedIn();
    await authApi("/api/auth/login", { method: "POST", body: "{}" }).catch(() => undefined);
    expect(getToken()).toBe("eski-token");
  });

  it("tokensiz (mehmon) so'rovning 401 i hech narsani o'zgartirmaydi", async () => {
    vi.stubGlobal("fetch", unauthorized());
    const { authApi } = await load("uz");
    window.localStorage.setItem("tirik-tarix-client-id", "mehmon");
    const events = vi.fn();
    window.addEventListener("tirik-xp", events);
    try {
      await authApi("/api/me/notifications").catch(() => undefined);
      expect(events).not.toHaveBeenCalled();
      expect(window.localStorage.getItem("tirik-tarix-client-id")).toBe("mehmon");
    } finally {
      window.removeEventListener("tirik-xp", events);
    }
  });

  it("eski so'rovning kech 401 i yangi kirishni o'chirmaydi", async () => {
    let answer: (r: unknown) => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise((resolve) => (answer = resolve))),
    );
    const { authApi, getToken, saveSession } = await signedIn();
    const pending = authApi("/api/me/notifications").catch(() => undefined);
    // So'rov yo'lda — bola shu orada qaytadan kirdi
    saveSession("yangi-token", "cid-1", "USER");
    answer({ ok: false, status: 401, json: () => Promise.reject(new Error("no json")) });
    await pending;
    expect(window.localStorage.getItem(TOKEN)).toBe("yangi-token");
    expect(getToken()).toBe("yangi-token");
  });
});

describe("apiErrorText()", () => {
  it("har tur va har til uchun matn beradi", async () => {
    const { apiErrorText } = await load();
    expect(apiErrorText("offline", "ru")).toBe("Нет связи. Проверь интернет и попробуй ещё раз.");
    expect(apiErrorText("timeout", "ru")).toBe("Сервер отвечает слишком долго. Попробуй чуть позже.");
    expect(apiErrorText("http", "uz", 418)).toBe("Nimadir buzildi (418). Qayta urinib ko'r.");
  });
});

describe("fetchTodo()", () => {
  const BOARD = { assigned: [], overdue: [], done: [], riddle: null, streak: {}, now: "2026-11-06T10:00:00+05:00" };

  it("bir vaqtdagi chaqiruvlar (shapka, «Bugun», sahifa) bitta so'rovni baham ko'radi", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => BOARD, text: async () => JSON.stringify(BOARD) });
    vi.stubGlobal("fetch", fetchMock);
    const { fetchTodo } = await load("uz");
    const [a, b, c] = await Promise.all([fetchTodo(), fetchTodo(), fetchTodo()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toBe(b);
    expect(b).toBe(c);
  });

  it("xato keshda qolmaydi: keyingi chaqiruv qayta so'raydi", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new TypeError("Failed to fetch"))
      .mockResolvedValue({ ok: true, status: 200, json: async () => BOARD, text: async () => JSON.stringify(BOARD) });
    vi.stubGlobal("fetch", fetchMock);
    const { fetchTodo } = await load("uz");
    await expect(fetchTodo()).rejects.toBeDefined();
    await expect(fetchTodo()).resolves.toMatchObject({ assigned: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("fresh=true tugagan javobni emas, faqat yo'ldagi so'rovni baham ko'radi", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => BOARD, text: async () => JSON.stringify(BOARD) });
    vi.stubGlobal("fetch", fetchMock);
    const { fetchTodo } = await load("uz");
    const first = fetchTodo(true);
    const second = fetchTodo(true); // yo'lda — birinchisiga qo'shiladi
    await Promise.all([first, second]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await fetchTodo(true); // tugagan, voqeadan keyin — yangi so'rov
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await fetchTodo(); // fresh emas, 4 soniya ichida — keshdan
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("resetTodoCache() dan keyin yangi so'rov ketadi", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => BOARD, text: async () => JSON.stringify(BOARD) });
    vi.stubGlobal("fetch", fetchMock);
    const { fetchTodo, resetTodoCache } = await load("uz");
    await fetchTodo();
    resetTodoCache();
    await fetchTodo();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("OWNER_PATHS — clientId bo'yicha yoziladigan yo'llarga token", () => {
  it("sinov, o'yin, film va o'z kartalari yo'llari token oladi", async () => {
    const { OWNER_PATHS } = await load();
    for (const path of [
      "/api/profile/abc",
      "/api/chat/amir-temur",
      "/api/quiz/hero/amir-temur?clientId=x",
      "/api/quiz/submit",
      "/api/games/qachon/submit",
      "/api/films/3/watch/complete",
      "/api/own-cards/abc",
    ]) {
      expect(OWNER_PATHS.test(path), path).toBe(true);
    }
  });

  it("ochiq yo'llar (ota-ona kartasi, reyting, davr testi) token olmaydi", async () => {
    const { OWNER_PATHS } = await load();
    for (const path of ["/api/parent/tok", "/api/leaderboard", "/api/quiz/era/temuriylar", "/api/quiz/submitx"]) {
      expect(OWNER_PATHS.test(path), path).toBe(false);
    }
  });
});
