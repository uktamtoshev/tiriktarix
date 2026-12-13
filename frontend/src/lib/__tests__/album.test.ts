import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Era, Hero } from "@/lib/api";
import {
  Album,
  AlbumCard,
  albumSections,
  hintOf,
  markSeen,
  pickCelebrations,
  RARITY_TXT,
  readSeen,
  TIER_ORDER,
  tierCounts,
  unseenCount,
} from "@/lib/album";

/** Ajdodlar albomi (B48): bo'limlar, maslahat, bayramlar va «ko'rilgan» xotirasi. */

function era(id: number, code: string, ordinal: number): Era {
  return {
    id,
    code,
    nameUz: code,
    ordinal,
    yearFrom: null,
    yearTo: null,
    descriptionUz: "",
    biographyUz: null,
    biographySources: null,
    biographyVerified: false,
    nameRu: null,
    descriptionRu: null,
  };
}

function hero(slug: string, eraId: number | null, fameTier: Hero["fameTier"] = "C"): Hero {
  return {
    id: slug.length,
    slug,
    nameUz: slug,
    titleUz: "",
    birthYear: null,
    deathYear: null,
    eraId,
    bioUz: "",
    greetingUz: "",
    portraitEmoji: "👤",
    portraitUrl: null,
    portraitKind: null,
    portraitCaptionUz: null,
    portraitSource: null,
    accent: null,
    fameTier,
    fameScore: 0,
  };
}

function card(slug: string, over: Partial<AlbumCard> = {}): AlbumCard {
  return { slug, opened: false, via: null, correct: 0, hasQuestions: true, ...over };
}

function album(cards: AlbumCard[]): Album {
  const map: Record<string, AlbumCard> = {};
  for (const c of cards) map[c.slug] = c;
  return { country: "UZ", opened: cards.filter((c) => c.opened).length, total: cards.length, cards: map };
}

describe("albumSections", () => {
  const eras = [era(2, "temuriylar", 5), era(1, "qadimgi", 1), era(3, "bosh", 9)];

  it("davrlar ordinal bo'yicha, ajdodlar tartibi saqlanadi, eraId=null — oxirgi «Boshqa»", () => {
    const heroes = [hero("temur", 2, "S"), hero("x", null), hero("ulugbek", 2, "A"), hero("tomaris", 1), hero("y", 99)];
    const s = albumSections(eras, heroes, null);
    expect(s.map((x) => x.era?.code ?? null)).toEqual(["qadimgi", "temuriylar", null]);
    expect(s[1].entries.map((e) => e.hero.slug)).toEqual(["temur", "ulugbek"]);
    expect(s[2].entries.map((e) => e.hero.slug)).toEqual(["x", "y"]);
  });

  it("bo'sh bo'limlar tashlanadi", () => {
    const s = albumSections(eras, [hero("temur", 2)], null);
    expect(s).toHaveLength(1);
    expect(s[0].era?.code).toBe("temuriylar");
  });

  it("complete — faqat hammasi ochiq bo'lsa va hech qachon «Boshqa» uchun emas", () => {
    const heroes = [hero("temur", 2), hero("ulugbek", 2), hero("tomaris", 1), hero("x", null)];
    const a = album([
      card("temur", { opened: true, via: "TALK" }),
      card("ulugbek", { opened: true, via: "QUIZ", correct: 2 }),
      card("tomaris"),
      card("x", { opened: true, via: "TALK" }),
    ]);
    const s = albumSections(eras, heroes, a);
    const temur = s.find((x) => x.era?.code === "temuriylar")!;
    const qadim = s.find((x) => x.era?.code === "qadimgi")!;
    const other = s.find((x) => x.era === null)!;
    expect(temur).toMatchObject({ opened: 2, total: 2, complete: true });
    expect(qadim).toMatchObject({ opened: 0, total: 1, complete: false });
    expect(other).toMatchObject({ opened: 1, total: 1, complete: false });
  });

  it("album=null — hamma karta yopiq, savolsiz", () => {
    const s = albumSections(eras, [hero("temur", 2)], null);
    expect(s[0].entries[0].card).toEqual({ slug: "temur", opened: false, via: null, correct: 0, hasQuestions: false });
    expect(s[0].opened).toBe(0);
  });
});

describe("hintOf", () => {
  it("quizLeft: 2 / 1 / null", () => {
    expect(hintOf(card("a", { correct: 0 }))).toEqual({ talk: true, quizLeft: 2 });
    expect(hintOf(card("a", { correct: 1 }))).toEqual({ talk: true, quizLeft: 1 });
    expect(hintOf(card("a", { hasQuestions: false }))).toEqual({ talk: true, quizLeft: null });
  });
});

describe("pickCelebrations", () => {
  it("birinchi tashrif — ko'pi bilan 3 ta, server tartibida", () => {
    expect(pickCelebrations(["a", "b", "c", "d", "e"], null)).toEqual(["a", "b", "c"]);
  });

  it("oddiy tashrif — faqat yangilari va max dan oshmaydi", () => {
    expect(pickCelebrations(["a", "b", "c"], ["a", "c"])).toEqual(["b"]);
    expect(pickCelebrations(["a", "b", "c", "d", "e"], ["a"], 2)).toEqual(["b", "c"]);
    expect(pickCelebrations(["a"], ["a"])).toEqual([]);
  });
});

describe("unseenCount", () => {
  const a = album([card("a", { opened: true }), card("b", { opened: true }), card("c")]);

  it("seen=null — 0 (birinchi tashrifgacha qo'rqitmaymiz)", () => {
    expect(unseenCount(a, null)).toBe(0);
  });

  it("ochiq, lekin ko'rilmagan kartalar sanaladi", () => {
    expect(unseenCount(a, [])).toBe(2);
    expect(unseenCount(a, ["a", "c"])).toBe(1);
  });
});

describe("readSeen / markSeen", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it("kalit yo'q — null; markSeen birlashtiradi", () => {
    expect(readSeen("c1")).toBeNull();
    markSeen("c1", ["a", "b"]);
    markSeen("c1", ["b", "c"]);
    expect(readSeen("c1")?.sort()).toEqual(["a", "b", "c"]);
    expect(readSeen("c2")).toBeNull();
  });

  it("buzilgan JSON — null", () => {
    localStorage.setItem("tirik-albom-seen:c1", "{oops");
    expect(readSeen("c1")).toBeNull();
    localStorage.setItem("tirik-albom-seen:c1", '{"a":1}');
    expect(readSeen("c1")).toBeNull();
  });

  it("localStorage istisnosi — yiqilmaydi", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(readSeen("c1")).toBeNull();
    expect(() => markSeen("c1", ["a"])).not.toThrow();
  });
});

describe("RARITY_TXT va tierCounts", () => {
  it("uz va ru — S/A/B/C", () => {
    for (const tier of TIER_ORDER) {
      expect(RARITY_TXT.uz[tier]).toBeTruthy();
      expect(RARITY_TXT.ru[tier]).toBeTruthy();
    }
    expect(RARITY_TXT.uz).toEqual({ S: "Afsonaviy", A: "Noyob", B: "Kamyob", C: "Oddiy" });
    expect(RARITY_TXT.ru.S).toBe("Легендарная");
  });

  it("ochilgan/jami har bir daraja bo'yicha", () => {
    const entries = [
      { hero: hero("a", 1, "S"), card: card("a", { opened: true }) },
      { hero: hero("b", 1, "S"), card: card("b") },
      { hero: hero("c", 1, "B"), card: card("c", { opened: true }) },
    ];
    expect(tierCounts(entries)).toEqual({
      S: { opened: 1, total: 2 },
      A: { opened: 0, total: 0 },
      B: { opened: 1, total: 1 },
      C: { opened: 0, total: 0 },
    });
  });
});
