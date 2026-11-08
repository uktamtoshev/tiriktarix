import { describe, expect, it } from "vitest";
import { guestNameOk, guestUrl, isGuestSolvable } from "../teacher";

/** Kirishsiz havola (B77): havola manzili, ism qoidasi va havola orqali yechiladigan turlar. */
describe("guestUrl", () => {
  it("ishlab chiqarishda doim tiriktarix.uz", () => {
    expect(guestUrl("K7P3", "https://tiriktarix.uz")).toBe("https://tiriktarix.uz/v/K7P3");
    expect(guestUrl("K7P3", "https://www.tiriktarix.uz")).toBe("https://tiriktarix.uz/v/K7P3");
    expect(guestUrl("K7P3", "https://staging.example.com")).toBe("https://tiriktarix.uz/v/K7P3");
  });

  it("mahalliy serverda sahifaning o'z manzili olinadi", () => {
    expect(guestUrl("K7P3", "http://localhost:3000")).toBe("http://localhost:3000/v/K7P3");
    expect(guestUrl("K7P3", "http://127.0.0.1:3000")).toBe("http://127.0.0.1:3000/v/K7P3");
    expect(guestUrl("K7P3", "http://tiriktarix.localhost:3000")).toBe("http://tiriktarix.localhost:3000/v/K7P3");
  });

  it("manzil berilmasa brauzer manzilidan oladi (jsdom: localhost)", () => {
    expect(guestUrl("K7P3")).toBe(`${window.location.origin}/v/K7P3`);
  });

  it("noto'g'ri manzil — ommaviy domen", () => {
    expect(guestUrl("K7P3", "")).toBe("https://tiriktarix.uz/v/K7P3");
    expect(guestUrl("K7P3", "not a url")).toBe("https://tiriktarix.uz/v/K7P3");
  });
});

describe("guestNameOk", () => {
  it("2–40 belgili harfli ismlar o'tadi", () => {
    for (const ok of ["Ed", "Sanjar", "  Sanjar  ", "O'tkir", "Go'zal", "G‘ulom", "Anna-Mariya", "Али", "Sardor 7"]) {
      expect(guestNameOk(ok), ok).toBe(true);
    }
  });

  it("qisqa, bo'sh, @ li, faqat raqam yoki juda uzun ism o'tmaydi", () => {
    for (const bad of ["", " ", "S", "sanjar@mail", "12345", "<b>x</b>", "a".repeat(41), "-ali", "Ali!"]) {
      expect(guestNameOk(bad), bad).toBe(false);
    }
  });
});

describe("isGuestSolvable", () => {
  it("suhbat va kartalar havola orqali yechilmaydi", () => {
    expect(isGuestSolvable("QUIZ_ERA")).toBe(true);
    expect(isGuestSolvable("QUIZ_HERO")).toBe(true);
    expect(isGuestSolvable("FILM")).toBe(true);
    expect(isGuestSolvable("QUESTIONS")).toBe(true);
    expect(isGuestSolvable("HERO_TALK")).toBe(false);
    expect(isGuestSolvable("CARDS")).toBe(false);
  });
});
