import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import GradeTable from "../teacher/GradeTable";
import { buildRows, PupilScore } from "@/lib/grades";
import { Lang, useLang } from "@/lib/lang";

/**
 * Jurnal jadvali (B79): nusxalash (TSV), chegara o'zgarganda qayta hisob,
 * yaroqsiz chegara, «tekshirildi» belgisi.
 */
const rows = buildRows(
  [
    { profileId: 1, firstName: "Ali", lastName: "Valiyev", displayName: null },
    { profileId: 2, firstName: "Gulnora", lastName: "Karimova", displayName: null },
    { profileId: 3, firstName: "Zayd", lastName: "Zokirov", displayName: null },
  ],
  new Map<number, PupilScore>([[1, { pct: 92 }], [2, { pct: 72 }]]),
);

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

describe("GradeTable", () => {
  beforeEach(() => {
    window.localStorage.clear();
    switchLang("uz");
  });

  it("«Familiya Ism», ball va baho; bajarmagan — bo'sh", () => {
    render(<GradeTable rows={rows} transferKey="assignment:1" title="Temuriylar" />);
    const body = screen.getAllByRole("row").slice(1);
    expect(body).toHaveLength(3);
    expect(body[0].textContent).toContain("Karimova Gulnora");
    expect(body[0].textContent).toContain("72%");
    expect(body[0].textContent).toContain("4");
    expect(body[1].textContent).toContain("Valiyev Ali");
    expect(body[1].textContent).toContain("5");
    expect(body[2].textContent).toContain("Zokirov Zayd");
    expect(body[2].textContent).not.toMatch(/\d/);
  });

  it("«Nusxalash jadval» bufer TSV ni yozadi va «Nusxalandi» chiqadi", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<GradeTable rows={rows} transferKey="assignment:1" title="Temuriylar" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Nusxalash jadval" }));
    });
    expect(writeText).toHaveBeenCalledTimes(1);
    const tsv = writeText.mock.calls[0][0] as string;
    expect(tsv.split("\r\n")[0]).toBe("Ism\tBall\tBaho");
    expect(tsv).toContain("Valiyev Ali\t92%\t5");
    expect(screen.getByText(/Nusxalandi/)).toBeTruthy();
  });

  it("bufer yo'q bo'lsa zaxira yo'l ishlaydi va baribir «Nusxalandi» chiqadi", async () => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn().mockRejectedValue(new Error("x")) }, configurable: true });
    const exec = vi.fn().mockReturnValue(true);
    Object.defineProperty(document, "execCommand", { value: exec, configurable: true });
    render(<GradeTable rows={rows} transferKey="assignment:1" title="Temuriylar" />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Nusxalash jadval" }));
    });
    expect(exec).toHaveBeenCalledWith("copy");
    expect(screen.getByText(/Nusxalandi/)).toBeTruthy();
  });

  it("chegarani o'zgartirish bahoni qayta hisoblaydi va saqlaydi", () => {
    render(<GradeTable rows={rows} transferKey="assignment:1" title="Temuriylar" />);
    // Gulnora 72% → standartda 4
    expect(screen.getAllByRole("row")[1].textContent).toContain("4");
    const five = screen.getByLabelText("Baho chegaralari: 5 ≥");
    fireEvent.change(five, { target: { value: "70" } }); // 70 = four → yaroqsiz
    expect(screen.getByRole("alert").textContent).toContain("kamayib borishi kerak");
    fireEvent.change(screen.getByLabelText("Baho chegaralari: 4 ≥"), { target: { value: "60" } });
    fireEvent.change(five, { target: { value: "72" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText("saqlandi")).toBeTruthy();
    // Gulnora 72% endi 5
    expect(screen.getAllByRole("row")[1].textContent).toContain("5");
    expect(JSON.parse(window.localStorage.getItem("tirik-teacher-baho") ?? "{}")).toEqual({ five: 72, four: 60, three: 50 });
  });

  it("yaroqsiz chegara saqlanmaydi", () => {
    render(<GradeTable rows={rows} transferKey="assignment:1" title="Temuriylar" />);
    fireEvent.change(screen.getByLabelText("Baho chegaralari: 3 ≥"), { target: { value: "80" } });
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(window.localStorage.getItem("tirik-teacher-baho")).toBeNull();
  });

  it("«Tekshirildi» belgisi localStorage ga yoziladi va qayta ochilganda ko'rinadi", () => {
    const { unmount } = render(<GradeTable rows={rows} transferKey="assignment:7" title="Temuriylar" />);
    expect(screen.queryByText("Jurnalga ko'chirilgan ✔")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: /Tekshirildi/ }));
    expect(screen.getByText("Jurnalga ko'chirilgan ✔")).toBeTruthy();
    expect(window.localStorage.getItem("tirik-teacher-tekshirildi")).toContain("assignment:7");
    unmount();
    render(<GradeTable rows={rows} transferKey="assignment:7" title="Temuriylar" />);
    expect(screen.getByText("Jurnalga ko'chirilgan ✔")).toBeTruthy();
  });

  it("ruscha matnlar", () => {
    switchLang("ru");
    render(<GradeTable rows={rows} transferKey="assignment:1" title="Тест" />);
    expect(screen.getByRole("button", { name: "Копировать таблицу" })).toBeTruthy();
    expect(screen.getByText(/Оценка: ≥90 → 5/)).toBeTruthy();
  });
});
