import { describe, expect, it } from "vitest";
import { isWeakDevice, resolveLite } from "../lite";

/**
 * Engil rejim qoidasi. Sust telefonni qo'lda sinab bo'lmaydi — qaror shu
 * yerda qotiriladi: qaysi belgi rejimni yoqadi, qaysi biri yo'q.
 */
describe("isWeakDevice", () => {
  it("hech qanday belgi bo'lmasa qurilma kuchli hisoblanadi", () => {
    expect(isWeakDevice({})).toBe(false);
    expect(isWeakDevice({ memory: 8, cores: 8, effectiveType: "4g" })).toBe(
      false,
    );
  });

  it("harakatni qisqartirish so'ralgan bo'lsa — sust", () => {
    expect(isWeakDevice({ memory: 8, cores: 8, reducedMotion: true })).toBe(
      true,
    );
  });

  it("trafik tejash yoki 2G/3G — sust (film va rasm ham og'ir)", () => {
    expect(isWeakDevice({ saveData: true })).toBe(true);
    expect(isWeakDevice({ effectiveType: "3g" })).toBe(true);
    expect(isWeakDevice({ effectiveType: "slow-2g" })).toBe(true);
    expect(isWeakDevice({ effectiveType: "4g" })).toBe(false);
  });

  it("3 GB va undan kam xotira — sust; 4 GB — yo'q", () => {
    expect(isWeakDevice({ memory: 2 })).toBe(true);
    expect(isWeakDevice({ memory: 3 })).toBe(true);
    expect(isWeakDevice({ memory: 4, cores: 8 })).toBe(false);
  });

  it("4 va undan kam yadro — xotira noma'lum yoki 4 GB gacha bo'lsa sust", () => {
    // Eski iPhone: Safari xotirani bermaydi, yadro 2–4
    expect(isWeakDevice({ cores: 4 })).toBe(true);
    expect(isWeakDevice({ cores: 2, memory: 8 })).toBe(true);
    expect(isWeakDevice({ cores: 4, memory: 4 })).toBe(true);
    // 4 yadroli, 8 GB li noutbuk — sust emas
    expect(isWeakDevice({ cores: 4, memory: 8 })).toBe(false);
    expect(isWeakDevice({ cores: 6 })).toBe(false);
  });
});

describe("resolveLite", () => {
  it("«on» va «off» qurilmadan qat'i nazar hal qiladi", () => {
    expect(resolveLite("on", false)).toBe(true);
    expect(resolveLite("off", true)).toBe(false);
  });

  it("«auto» qurilmaga qaraydi", () => {
    expect(resolveLite("auto", true)).toBe(true);
    expect(resolveLite("auto", false)).toBe(false);
  });
});
