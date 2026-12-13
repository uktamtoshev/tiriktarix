import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Era } from "@/lib/api";
import EraTimeline from "../EraTimeline";

function era(code: string, nameUz: string, yearFrom: number, yearTo: number | null): Era {
  return {
    id: yearFrom,
    code,
    nameUz,
    ordinal: 0,
    yearFrom,
    yearTo,
    descriptionUz: "",
    biographyUz: null,
    biographySources: null,
    biographyVerified: false,
    nameRu: null,
    descriptionRu: null,
  };
}

const ERAS = [
  era("qadimgi", "Qadimgi davr", -3000, -330),
  era("temuriylar", "Temuriylar davri", 1370, 1506),
  era("mustaqillik", "Mustaqillik davri", 1991, null),
];

function setup(over: Partial<Parameters<typeof EraTimeline>[0]> = {}) {
  const props = {
    eras: ERAS,
    index: 1,
    onPick: vi.fn(),
    auto: false,
    atEnd: false,
    onToggleAuto: vi.fn(),
    lite: false,
    ...over,
  };
  render(<EraTimeline {...props} />);
  return props;
}

describe("EraTimeline", () => {
  it("yugurdak aria-valuetext da davr nomi va yillari bor, yozuv ham shu davrni ko'rsatadi", () => {
    setup({ index: 1 });
    const slider = screen.getByRole("slider", { name: "Davrlar shkalasi" });
    expect(slider).toHaveAttribute("aria-valuetext", "Temuriylar davri, 1370 — 1506");
    expect(screen.getByTestId("era-caption")).toHaveTextContent("🕌Temuriylar davri · 1370 — 1506");
    expect(screen.getByTestId("era-caption")).toHaveAttribute("aria-live", "polite");
  });

  it("ochiq davr «hozirgacha» bilan yoziladi", () => {
    setup({ index: 2, atEnd: true });
    expect(screen.getByTestId("era-caption")).toHaveTextContent("1991 — hozirgacha");
  });

  it("yugurdakni surish onPick ni chaqiradi", () => {
    const props = setup({ index: 1 });
    fireEvent.change(screen.getByRole("slider"), { target: { value: "2" } });
    expect(props.onPick).toHaveBeenCalledWith(2);
  });

  it("◀ birinchi davrda, ▶ oxirgisida o'chiq; bosilsa qo'shni davr", () => {
    const first = setup({ index: 0 });
    expect(screen.getByRole("button", { name: "Oldingi davr" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Keyingi davr" }));
    expect(first.onPick).toHaveBeenCalledWith(1);
  });

  it("oxirgi davrda ▶ o'chiq", () => {
    setup({ index: 2, atEnd: true });
    expect(screen.getByRole("button", { name: "Keyingi davr" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Oldingi davr" })).not.toBeDisabled();
  });

  it("auto=false, atEnd=true — «Boshidan»", () => {
    setup({ index: 2, atEnd: true });
    const btn = screen.getByRole("button", { name: "Davrlarni avtomatik almashtirish" });
    expect(btn).toHaveTextContent("Boshidan");
    expect(btn).toHaveAttribute("aria-pressed", "false");
  });

  it("auto=true — «To'xtat», aria-pressed=true, bosilsa onToggleAuto", () => {
    const props = setup({ auto: true });
    const btn = screen.getByRole("button", { name: "Avto rejimni to'xtatish" });
    expect(btn).toHaveTextContent("To'xtat");
    expect(btn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(btn);
    expect(props.onToggleAuto).toHaveBeenCalledTimes(1);
  });

  it("har davr uchun bitta belgi (emoji)", () => {
    setup();
    expect(screen.getAllByTestId("era-tick")).toHaveLength(3);
  });

  it("bitta davr — faqat yozuv, yugurdak va «Avto» yo'q", () => {
    setup({ eras: [ERAS[0]], index: 0, atEnd: true });
    expect(screen.getByTestId("era-caption")).toHaveTextContent("Qadimgi davr");
    expect(screen.queryByRole("slider")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
