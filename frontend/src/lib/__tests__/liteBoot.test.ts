import { describe, expect, it } from "vitest";
import { LITE_BOOT_SCRIPT } from "../liteBoot";
import { type DeviceHints, isWeakDevice } from "../lite";

/**
 * Inline-skript (`<head>`) pol qoidasi `isWeakDevice` bilan bir xil bo'lishi shart:
 * aks holda birinchi kadrda bir qaror, gidratatsiyadan keyin boshqasi bo'lardi.
 * Skript soxta window/document/navigator/localStorage bilan ishga tushiriladi.
 */
function runBoot(hints: DeviceHints, stored: string | null = null): boolean {
  let lite = false;
  const doc = {
    documentElement: {
      setAttribute: (name: string) => {
        if (name === "data-lite") lite = true;
      },
    },
  };
  const nav: Record<string, unknown> = {
    deviceMemory: hints.memory,
    hardwareConcurrency: hints.cores,
    connection:
      hints.saveData === undefined && hints.effectiveType === undefined
        ? undefined
        : { saveData: hints.saveData, effectiveType: hints.effectiveType },
  };
  const win = {
    matchMedia: (q: string) => ({ matches: q.includes("prefers-reduced-motion") && !!hints.reducedMotion }),
  };
  const storage = { getItem: (k: string) => (k === "tirik-engil" ? stored : null) };
  new Function("window", "document", "navigator", "localStorage", LITE_BOOT_SCRIPT)(win, doc, nav, storage);
  return lite;
}

const FIXTURES: Record<string, DeviceHints> = {
  "kuchli kompyuter": { memory: 8, cores: 12, effectiveType: "4g" },
  "2 yadro": { memory: 8, cores: 2 },
  "3 GB xotira": { memory: 3, cores: 8 },
  "trafik tejash": { memory: 8, cores: 8, saveData: true },
  "3G tarmoq": { memory: 8, cores: 8, effectiveType: "3g" },
  "harakatni qisqartirish": { memory: 8, cores: 8, reducedMotion: true },
  "4 yadro, xotira noma'lum": { cores: 4 },
  "4 yadro, 8 GB": { cores: 4, memory: 8 },
};

describe("LITE_BOOT_SCRIPT — «auto» rejimi isWeakDevice bilan bir xil", () => {
  for (const [name, hints] of Object.entries(FIXTURES)) {
    it(name, () => {
      expect(runBoot(hints)).toBe(isWeakDevice(hints));
    });
  }

  it("sakkiz qurilmaning kamida ikkitasi kuchli, kamida to'rttasi sust (fixture ma'noli)", () => {
    const weak = Object.values(FIXTURES).filter(isWeakDevice).length;
    expect(weak).toBeGreaterThanOrEqual(4);
    expect(Object.keys(FIXTURES).length - weak).toBeGreaterThanOrEqual(2);
  });

  it("«auto» sozlamasi ham, noma'lum qiymat ham auto kabi ishlaydi", () => {
    expect(runBoot({ cores: 2 }, "auto")).toBe(true);
    expect(runBoot({ cores: 2 }, "nomalum")).toBe(true);
    expect(runBoot({ memory: 8, cores: 8 }, "auto")).toBe(false);
  });
});

describe("LITE_BOOT_SCRIPT — qo'lda sozlama", () => {
  it("tirik-engil=on: har qanday qurilmada atribut bor", () => {
    for (const hints of Object.values(FIXTURES)) expect(runBoot(hints, "on")).toBe(true);
  });

  it("tirik-engil=off: hech qachon atribut yo'q", () => {
    for (const hints of Object.values(FIXTURES)) expect(runBoot(hints, "off")).toBe(false);
  });

  it("localStorage yopiq bo'lsa ham yiqilmaydi (auto qoidasi ishlaydi)", () => {
    const doc = { documentElement: { setAttribute: () => {} } };
    const storage = {
      getItem: () => {
        throw new Error("yopiq");
      },
    };
    expect(() =>
      new Function("window", "document", "navigator", "localStorage", LITE_BOOT_SCRIPT)(
        {},
        doc,
        { hardwareConcurrency: 2 },
        storage,
      ),
    ).not.toThrow();
  });
});
