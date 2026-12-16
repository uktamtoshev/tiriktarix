import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, renderHook, screen } from "@testing-library/react";

/**
 * O'zbek yozuvi: `useT`, `pick` va `useUz` tanlangan yozuvda matn beradi.
 * Til ombori modul darajasida keshlanadi — har test modullarni qayta yuklaydi.
 */
async function load(choice: string) {
  window.localStorage.setItem("tirik-til", choice);
  return import("@/lib/lang");
}

beforeEach(() => {
  window.localStorage.clear();
  vi.resetModules();
});

describe("useT — o'zbek yozuvi", () => {
  it("ichki obyekt va massivlardagi satrlarni o'giradi", async () => {
    const { useT } = await load("uz-cyrl");
    const TXT = { ru: { a: "x", list: ["y"], deep: { b: "z" } }, en: { a: "x", list: ["y"], deep: { b: "z" } }, uz: { a: "Bosh sahifa", list: ["Ajdodlar", "O'yinlar"], deep: { b: "Chiqish" } } };
    const { result } = renderHook(() => useT(TXT));
    expect(result.current).toEqual({ a: "Бош саҳифа", list: ["Аждодлар", "Ўйинлар"], deep: { b: "Чиқиш" } });
  });

  it("havola manzillari (href va «/yo'l» satrlari) o'girilmaydi", async () => {
    const { useT } = await load("uz-cyrl");
    const TXT = {
      ru: { items: [{ href: "/a", link: "/a", title: "x" }] },
      en: { items: [{ href: "/a", link: "/a", title: "x" }] },
      uz: { items: [{ href: "/qahramonlar/amir-temur", link: "/qahramonlar/amir-temur", title: "Sinfim" }] },
    };
    const { result } = renderHook(() => useT(TXT));
    expect(result.current.items[0]).toEqual({ href: "/qahramonlar/amir-temur", link: "/qahramonlar/amir-temur", title: "Синфим" });
  });

  it("natija havolasi renderlar orasida o'zgarmaydi", async () => {
    const { useT } = await load("uz-yangi");
    const TXT = { ru: { a: "x" }, en: { a: "x" }, uz: { a: "Shahar" } };
    const { result, rerender } = renderHook(() => useT(TXT));
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    expect(first.a).toBe("Şahar");
  });

  it("funksiya argumenti (taxallus) o'girilmaydi, qolgan matn o'giriladi", async () => {
    const { useT } = await load("uz-cyrl");
    const TXT = {
      ru: { hi: (n: string) => `Привет, ${n}!`, kind: (k: string): string => (k === "quiz" ? "Тест" : "Урок") },
      en: { hi: (n: string) => `Hi, ${n}!`, kind: (k: string): string => (k === "quiz" ? "Quiz" : "Lesson") },
      uz: { hi: (n: string) => `Salom, ${n}! Shoshilmang.`, kind: (k: string): string => (k === "quiz" ? "Sinov" : "Dars") },
    };
    const { result } = renderHook(() => useT(TXT));
    expect(result.current.hi("Shohruh_07")).toBe("Салом, Shohruh_07! Шошилманг.");
    expect(result.current.hi("Shirin")).toBe("Салом, Shirin! Шошилманг.");
    // Argument o'zgartirilmaydi — funksiya ichidagi solishtirish ishlayveradi
    expect(result.current.kind("quiz")).toBe("Синов");
    expect(result.current.kind("lesson")).toBe("Дарс");
  });

  it("sonli argument bilan ishlaydi", async () => {
    const { useT } = await load("uz-yangi");
    const TXT = { ru: { lvl: (n: number) => `${n} ур.` }, en: { lvl: (n: number) => `Lvl ${n}` }, uz: { lvl: (n: number) => `${n}-bosqich` } };
    const { result } = renderHook(() => useT(TXT));
    expect(result.current.lvl(3)).toBe("3-bosqiç");
  });

  it("JSX qaytaradigan yozuvni ham o'giradi (matn va title), argument esa qoladi", async () => {
    const { useT } = await load("uz-cyrl");
    const TXT = {
      ru: { row: (n: string) => <span>x {n}</span> },
      en: { row: (n: string) => <span>x {n}</span> },
      uz: {
        row: (n: string) => (
          <span title="Sinf nomi">
            Sinf: <b>{n}</b> — <i>faol</i>
          </span>
        ),
      },
    };
    function Probe() {
      const t = useT(TXT);
      return <div data-testid="p">{t.row("Shijoat")}</div>;
    }
    render(<Probe />);
    const el = screen.getByTestId("p");
    expect(el.textContent).toBe("Синф: Shijoat — фаол");
    expect(el.querySelector("span")).toHaveAttribute("title", "Синф номи");
  });

  it("rus tilida va amaldagi lotinda matn o'zgarmaydi", async () => {
    const { useT, useLang } = await load("uz");
    const TXT = { ru: { a: "Город" }, en: { a: "City" }, uz: { a: "Shahar" } };
    const { result } = renderHook(() => ({ t: useT(TXT), l: useLang() }));
    expect(result.current.t).toBe(TXT.uz);
    act(() => result.current.l.setLang("ru"));
    expect(result.current.t).toBe(TXT.ru);
    expect(result.current.l.script).toBe("latn");
  });
});

describe("pick, useUz, currentScript", () => {
  it("pick joriy yozuvni hisobga oladi", async () => {
    const { pick } = await load("uz-cyrl");
    const TXT = { ru: "Город", en: "City", uz: "Shahar" };
    expect(pick(TXT, "uz")).toBe("Шаҳар");
    expect(pick(TXT, "ru")).toBe("Город");
  });

  it("useUz bazadan kelgan matnni o'giradi, null ni o'tkazib yuboradi", async () => {
    const { useUz, useLang } = await load("uz-cyrl");
    const { result } = renderHook(() => ({ uz: useUz(), l: useLang() }));
    expect(result.current.uz("Amir Temur")).toBe("Амир Темур");
    expect(result.current.uz(null)).toBeNull();
    act(() => result.current.l.setChoice("uz-yangi"));
    expect(result.current.uz("Shayboniyxon")).toBe("Şayboniyxon");
    act(() => result.current.l.setChoice("uz"));
    expect(result.current.uz("Shayboniyxon")).toBe("Shayboniyxon");
  });

  it("noma'lum saqlangan qiymat — sukutdagi til", async () => {
    const { currentLang, currentScript } = await load("uk");
    expect(currentLang()).toBe("uz");
    expect(currentScript()).toBe("latn");
  });

  it("setLang('uz') amaldagi lotinga qaytaradi", async () => {
    const { useLang } = await load("uz-cyrl");
    const { result } = renderHook(() => useLang());
    expect(result.current.lang).toBe("uz");
    expect(result.current.script).toBe("cyrl");
    act(() => result.current.setLang("uz"));
    expect(result.current.choice).toBe("uz");
  });
});
