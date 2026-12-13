import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api";
import { friendlyError, httpStatus } from "@/lib/serverError";

/** Server matni faqat o'zbekcha: ruscha rejimda u chiqmasligi, kod bo'yicha matn ustun bo'lishi. */
describe("serverError", () => {
  const uz = (s: string) => `[${s}]`;

  it("httpStatus: faqat http turidagi ApiError (yoki shu shakldagi xato) kodi", () => {
    expect(httpStatus(new ApiError("http", 409, "x"))).toBe(409);
    expect(httpStatus(Object.assign(new Error("x"), { kind: "http", status: 429 }))).toBe(429);
    expect(httpStatus(new ApiError("offline"))).toBeNull();
    expect(httpStatus(new Error("x"))).toBeNull();
    expect(httpStatus("x")).toBeNull();
  });

  it("friendlyError: tanlangan matn ustun, aks holda uz rejimida server matni, ru da umumiy", () => {
    const e = new ApiError("http", 500, "Ichki xato");
    expect(friendlyError(e, "Mapped", "ru", uz, "Не получилось")).toBe("Mapped");
    expect(friendlyError(e, null, "uz", uz, "Bo'lmadi")).toBe("[Ichki xato]");
    expect(friendlyError(e, null, "ru", uz, "Не получилось")).toBe("Не получилось");
    expect(friendlyError(new Error(""), null, "uz", uz, "Bo'lmadi")).toBe("Bo'lmadi");
  });

  it("friendlyError: tarmoq xatosining matni (allaqachon tilga mos) ru da ham ko'rsatiladi", () => {
    const off = Object.assign(new Error("Нет интернета"), { kind: "offline" });
    expect(friendlyError(off, null, "ru", uz, "Не получилось")).toBe("Нет интернета");
  });
});
