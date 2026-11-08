import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { invalidate, isFresh, peek, read, reload, revalidate, subscribe } from "../cache";

/**
 * SWR-kesh: yangi qiymat tarmoqsiz, eskirgani darhol + bitta fon yangilash,
 * parallel so'rovlar bitta promise'ni baham ko'radi, invalidate faqat prefiksni o'chiradi.
 */
const TTL = 10_000;

/** Qo'lda hal qilinadigan promise — parallel/kutish holatlarini tekshirish uchun. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-10T10:00:00Z"));
  invalidate("");
});

afterEach(() => {
  invalidate("");
  vi.useRealTimers();
});

describe("isFresh", () => {
  it("TTL ichida yangi, undan keyin eskirgan", () => {
    const entry = { value: 1, at: 1_000 };
    expect(isFresh(entry, 1_000, TTL)).toBe(true);
    expect(isFresh(entry, 10_999, TTL)).toBe(true);
    expect(isFresh(entry, 11_000, TTL)).toBe(false);
  });

  it("qiymati yo'q yoki yozuv yo'q — yangi emas", () => {
    expect(isFresh(undefined, 0, TTL)).toBe(false);
    expect(isFresh({ at: 5 }, 5, TTL)).toBe(false);
    expect(isFresh({ at: 5, error: new Error("x") }, 5, TTL)).toBe(false);
  });
});

describe("read", () => {
  it("birinchi o'qish loader'ni chaqiradi va qiymatni saqlaydi", async () => {
    const loader = vi.fn().mockResolvedValue(["a"]);
    await expect(read("eras:UZ", loader, TTL)).resolves.toEqual(["a"]);
    expect(loader).toHaveBeenCalledTimes(1);
    expect(peek("eras:UZ")).toEqual(["a"]);
  });

  it("yangi qiymat bo'lsa loader chaqirilmaydi", async () => {
    const loader = vi.fn().mockResolvedValue(1);
    await read("k", loader, TTL);
    vi.advanceTimersByTime(TTL - 1);
    await expect(read("k", loader, TTL)).resolves.toBe(1);
    expect(loader).toHaveBeenCalledTimes(1);
  });

  it("eskirganda eski qiymat darhol qaytadi va loader FAQAT BIR marta ishga tushadi", async () => {
    const first = vi.fn().mockResolvedValue("eski");
    await read("k", first, TTL);
    vi.advanceTimersByTime(TTL + 1);

    const gate = deferred<string>();
    const second = vi.fn(() => gate.promise);
    // Ikki marta o'qish — fonda bitta yangilash
    await expect(read("k", second, TTL)).resolves.toBe("eski");
    await expect(read("k", second, TTL)).resolves.toBe("eski");
    expect(second).toHaveBeenCalledTimes(1);

    gate.resolve("yangi");
    await vi.waitFor(() => expect(peek("k")).toBe("yangi"));
    // Endi yangi: yana loader yo'q
    await expect(read("k", second, TTL)).resolves.toBe("yangi");
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("fondagi yangilash xatosi eski qiymatni o'chirmaydi va keyingi o'qishda qayta urinadi", async () => {
    await read("k", () => Promise.resolve(7), TTL);
    vi.advanceTimersByTime(TTL + 1);

    const failing = vi.fn().mockRejectedValue(new Error("tarmoq"));
    await expect(read("k", failing, TTL)).resolves.toBe(7);
    await vi.waitFor(() => expect(failing).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    expect(peek("k")).toBe(7);

    const ok = vi.fn().mockResolvedValue(8);
    await expect(read("k", ok, TTL)).resolves.toBe(7);
    await vi.waitFor(() => expect(peek("k")).toBe(8));
  });

  it("ikki parallel o'qish bitta inflight promise'ni baham ko'radi", async () => {
    const gate = deferred<number>();
    const loader = vi.fn(() => gate.promise);
    const a = read("k", loader, TTL);
    const b = read("k", loader, TTL);
    expect(loader).toHaveBeenCalledTimes(1);
    gate.resolve(42);
    await expect(Promise.all([a, b])).resolves.toEqual([42, 42]);
  });

  it("qiymat yo'q paytdagi xato rad etiladi, keyingi o'qish qayta urinadi", async () => {
    await expect(read("k", () => Promise.reject(new Error("yo'q")), TTL)).rejects.toThrow("yo'q");
    expect(peek("k")).toBeUndefined();
    await expect(read("k", () => Promise.resolve("bor"), TTL)).resolves.toBe("bor");
  });
});

describe("reload / revalidate", () => {
  it("reload eski qiymatni o'chirmay almashtiradi", async () => {
    await read("k", () => Promise.resolve(1), TTL);
    const gate = deferred<number>();
    const p = reload("k", () => gate.promise);
    expect(peek("k")).toBe(1);
    gate.resolve(2);
    await p;
    expect(peek("k")).toBe(2);
  });

  it("eski javob yangisining ustiga yozilmaydi", async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const p1 = reload("k", () => slow.promise);
    const p2 = reload("k", () => fast.promise);
    fast.resolve("yangi");
    await p2;
    slow.resolve("eski");
    await p1;
    expect(peek("k")).toBe("yangi");
  });

  it("revalidate prefiks bo'yicha oxirgi loader bilan qayta yuklaydi, qiymat o'chmaydi", async () => {
    const loader = vi.fn().mockResolvedValueOnce("a").mockResolvedValueOnce("b");
    await read("profile:1", loader, TTL);
    await read("avatar", () => Promise.resolve("av"), TTL);

    revalidate("profile:");
    expect(peek("profile:1")).toBe("a");
    await vi.waitFor(() => expect(peek("profile:1")).toBe("b"));
    expect(loader).toHaveBeenCalledTimes(2);
    expect(peek("avatar")).toBe("av");
  });
});

describe("invalidate", () => {
  it("faqat prefiksli kalitlarni o'chiradi va obunachilarga xabar beradi", async () => {
    await read("profile:a", () => Promise.resolve(1), TTL);
    await read("profile:b", () => Promise.resolve(2), TTL);
    await read("eras:UZ", () => Promise.resolve(3), TTL);

    const listener = vi.fn();
    const off = subscribe(listener);
    invalidate("profile:");
    off();

    expect(listener).toHaveBeenCalledTimes(1);
    expect(peek("profile:a")).toBeUndefined();
    expect(peek("profile:b")).toBeUndefined();
    expect(peek("eras:UZ")).toBe(3);
  });

  it("hech narsa o'chmasa obunachilarni bezovta qilmaydi", () => {
    const listener = vi.fn();
    const off = subscribe(listener);
    invalidate("yo'q:");
    off();
    expect(listener).not.toHaveBeenCalled();
  });

  it("yo'ldagi so'rov javobi o'chirilgan kalitni qayta tiklamaydi", async () => {
    const gate = deferred<number>();
    const p = read("profile:x", () => gate.promise, TTL);
    invalidate("profile:");
    gate.resolve(5);
    await expect(p).resolves.toBe(5);
    expect(peek("profile:x")).toBeUndefined();
  });
});
