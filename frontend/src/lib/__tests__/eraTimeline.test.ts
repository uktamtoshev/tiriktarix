import { describe, expect, it } from "vitest";
import type { Era, HistoricalEvent } from "@/lib/api";
import {
  autoStartIndex,
  eraEventsKey,
  fillPct,
  initialEraIndex,
  mapLayersKey,
  nextAutoIndex,
  pickEraEvents,
  tickLeft,
} from "@/lib/eraTimeline";

function era(code: string, ordinal: number): Era {
  return {
    id: ordinal,
    code,
    nameUz: code,
    ordinal,
    yearFrom: ordinal * 100,
    yearTo: ordinal * 100 + 99,
    descriptionUz: "",
    biographyUz: null,
    biographySources: null,
    biographyVerified: false,
    nameRu: null,
    descriptionRu: null,
  };
}

function ev(id: number, yearFrom: number): HistoricalEvent {
  return {
    id,
    eraId: 1,
    titleUz: `Voqea ${id}`,
    yearFrom,
    yearTo: null,
    locationUz: null,
    descriptionUz: "",
    titleRu: null,
    descriptionRu: null,
    locationRu: null,
  };
}

const ERAS = ["qadimgi", "antik", "arab", "xorazmshohlar", "temuriylar", "xonliklar", "jadidlar", "xx-asr", "mustaqillik"].map(
  (c, i) => era(c, i + 1),
);

describe("eraTimeline — «Avto» qadamlari", () => {
  it("nextAutoIndex oxirida va kam davrda null beradi", () => {
    expect(nextAutoIndex(0, 9)).toBe(1);
    expect(nextAutoIndex(7, 9)).toBe(8);
    expect(nextAutoIndex(8, 9)).toBeNull();
    expect(nextAutoIndex(0, 1)).toBeNull();
    expect(nextAutoIndex(0, 0)).toBeNull();
  });

  it("autoStartIndex: oxirgi davrdan — boshidan, aks holda joriydan", () => {
    expect(autoStartIndex(8, 9)).toBe(0);
    expect(autoStartIndex(3, 9)).toBe(3);
    expect(autoStartIndex(0, 9)).toBe(0);
    expect(autoStartIndex(0, 0)).toBe(0);
  });
});

describe("eraTimeline — ?davr= dan boshlang'ich davr", () => {
  it("ma'lum kod — uning indeksi, noma'lum/bo'sh — 0", () => {
    expect(initialEraIndex(ERAS, "temuriylar")).toBe(4);
    expect(initialEraIndex(ERAS, "yoq")).toBe(0);
    expect(initialEraIndex(ERAS, null)).toBe(0);
    expect(initialEraIndex(ERAS, "")).toBe(0);
    expect(initialEraIndex([], "x")).toBe(0);
  });
});

describe("eraTimeline — pickEraEvents", () => {
  it("2 ta voqea — ikkalasi, yearFrom bo'yicha saralangan", () => {
    const out = pickEraEvents([ev(1, 1500), ev(2, 1400)]);
    expect(out.map((e) => e.yearFrom)).toEqual([1400, 1500]);
  });

  it("7 ta aralash voqea — saralangan ro'yxatning 0, 3, 6 indekslari", () => {
    const years = [1450, 1370, 1500, 1405, 1420, 1381, 1469];
    const out = pickEraEvents(years.map((y, i) => ev(i + 1, y)));
    const sorted = [...years].sort((a, b) => a - b);
    expect(out.map((e) => e.yearFrom)).toEqual([sorted[0], sorted[3], sorted[6]]);
  });

  it("bo'sh ro'yxat — bo'sh, roppa-rosa 3 ta — hammasi", () => {
    expect(pickEraEvents([])).toEqual([]);
    expect(pickEraEvents([ev(1, 3), ev(2, 1), ev(3, 2)]).map((e) => e.id)).toEqual([2, 3, 1]);
  });

  it("4 ta voqeada indekslar takrorlanmaydi, birinchi va oxirgi kiradi", () => {
    const out = pickEraEvents([ev(1, 1), ev(2, 2), ev(3, 3), ev(4, 4)]);
    expect(out.map((e) => e.yearFrom)).toEqual([1, 3, 4]);
    expect(new Set(out.map((e) => e.id)).size).toBe(out.length);
  });

  it("kiruvchi massivni o'zgartirmaydi", () => {
    const input = [ev(1, 5), ev(2, 1)];
    pickEraEvents(input);
    expect(input.map((e) => e.id)).toEqual([1, 2]);
  });
});

describe("eraTimeline — belgilar va to'ldirish", () => {
  it("tickLeft va fillPct", () => {
    expect(tickLeft(0, 1)).toBe("50%");
    expect(tickLeft(2, 5)).toContain("0.5");
    expect(tickLeft(0, 5)).toContain("* 0)");
    expect(fillPct(0, 9)).toBe(0);
    expect(fillPct(8, 9)).toBe(100);
    expect(fillPct(0, 1)).toBe(100);
    expect(fillPct(1, 3)).toBe(50);
  });

  it("kesh kalitlari boshqa keshlar bilan kesishmaydi", () => {
    expect(mapLayersKey("antik")).toBe("maplayers:antik");
    expect(eraEventsKey("antik")).toBe("era-events:antik");
  });
});
