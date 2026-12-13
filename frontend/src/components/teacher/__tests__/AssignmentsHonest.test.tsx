import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Assignments from "../Assignments";
import { Lang, useLang } from "@/lib/lang";

/**
 * Halol nazorat mastyori (B91): «Davr testi»/«Ajdod testi» ning «Muddat» qadamida blok bor,
 * «Film» da yo'q; «Muddat tugagach» urinishlar maydonini yashiradi; kichik pul — ogohlantirish
 * va «Berish» bloklanadi; to'liq yo'l createAssignment ga bayroqlarni yuboradi.
 */
const createMock = vi.fn();
const poolMock = vi.fn();
const listMock = vi.fn();

vi.mock("@/lib/teacher", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/teacher")>();
  return {
    ...actual,
    fetchAssignments: () => listMock(),
    createAssignment: (...a: unknown[]) => createMock(...a),
    fetchVariantPool: (scope: string) => poolMock(scope),
  };
});

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>();
  return {
    ...actual,
    api: (path: string) => {
      if (path.startsWith("/api/eras")) {
        return Promise.resolve([
          { id: 1, code: "temuriylar", nameUz: "Temuriylar davri", nameRu: "Эпоха Тимуридов" },
          { id: 2, code: "arab", nameUz: "Arab xalifaligi", nameRu: "Арабский халифат" },
        ]);
      }
      if (path.startsWith("/api/films")) {
        return Promise.resolve([{ id: 3, titleUz: "Film", titleRu: "Фильм", eraId: 1, status: "PUBLISHED" }]);
      }
      return Promise.resolve([]);
    },
  };
});

function switchLang(lang: Lang) {
  const { result } = renderHook(() => useLang());
  act(() => result.current.setLang(lang));
}

beforeEach(() => {
  localStorage.clear();
  switchLang("uz");
  createMock.mockReset();
  createMock.mockResolvedValue({});
  poolMock.mockReset();
  poolMock.mockResolvedValue({ pool: 34, size: 10, min: 15 });
  listMock.mockReset();
  listMock.mockResolvedValue([]);
});
afterEach(() => cleanup());

const next = () => screen.getByRole("button", { name: "Keyingi" });

async function toDeadlineStep(kindName: string, topic?: string) {
  render(<Assignments classroomId={5} pupils={[]} />);
  fireEvent.click(await screen.findByRole("button", { name: "Yangi topshiriq" }));
  const select = (await screen.findByLabelText("Mavzu")) as HTMLSelectElement;
  fireEvent.click(screen.getByRole("button", { name: kindName }));
  const value = topic ?? [...(screen.getByLabelText("Mavzu") as HTMLSelectElement).options].find((o) => o.value)!.value;
  fireEvent.change(screen.getByLabelText("Mavzu"), { target: { value } });
  expect(select).toBeTruthy();
  fireEvent.click(next());
  fireEvent.click(next());
}

describe("Assignments — halol nazorat (B91)", () => {
  it("«Davr testi» da blok bor, «Film» da yo'q", async () => {
    await toDeadlineStep("Davr testi", "era:temuriylar");
    expect(screen.getByText("Halol nazorat", { exact: false })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Javoblar ochiladi" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Har kimga o'z varianti" })).toBeInTheDocument();
    cleanup();

    await toDeadlineStep("Film");
    expect(screen.queryByText("Halol nazorat", { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Javoblar ochiladi" })).not.toBeInTheDocument();
  });

  it("«Muddat tugagach» urinishlar sonini yashiradi", async () => {
    await toDeadlineStep("Davr testi", "era:temuriylar");
    expect(screen.getByLabelText("Urinishlar soni (ixtiyoriy)")).toBeInTheDocument();
    const after = screen.getByRole("button", { name: "Muddat tugagach" });
    fireEvent.click(after);
    expect(after).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByLabelText("Urinishlar soni (ixtiyoriy)")).not.toBeInTheDocument();
    expect(screen.getByText("Nazoratda bitta urinish: yuborgach javob o'zgarmaydi")).toBeInTheDocument();
  });

  it("kichik pul — ogohlantirish va «Berish» bloklangan", async () => {
    poolMock.mockResolvedValue({ pool: 12, size: 10, min: 15 });
    await toDeadlineStep("Davr testi", "era:temuriylar");
    fireEvent.click(screen.getByRole("button", { name: "Ha" }));
    expect(await screen.findByText(/Bu mavzuda savollar kam \(12 ta\)/)).toBeInTheDocument();
    expect(poolMock).toHaveBeenCalledWith("era:temuriylar");
    expect(screen.getByRole("button", { name: "Berish" })).toBeDisabled();

    // Variantsiz — yana berish mumkin, pul qayta so'ralmaydi
    fireEvent.click(screen.getByRole("button", { name: "Yo'q" }));
    expect(screen.getByRole("button", { name: "Berish" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Ha" }));
    expect(poolMock).toHaveBeenCalledTimes(1);
  });

  it("to'liq yo'l: createAssignment bayroqlar bilan, urinish null", async () => {
    await toDeadlineStep("Davr testi", "era:temuriylar");
    fireEvent.click(screen.getByRole("button", { name: "Muddat tugagach" }));
    fireEvent.click(screen.getByRole("button", { name: "Ha" }));
    expect(await screen.findByText("Har bir o'quvchiga 10 ta savol — mavzudagi 34 ta savoldan tanlanadi")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Berish" }));
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(createMock.mock.calls[0][1]).toMatchObject({
      kind: "QUIZ_ERA",
      scope: "era:temuriylar",
      revealAfterDue: true,
      perPupilVariant: true,
      attempts: null,
    });
  });

  it("oddiy sinov bayroqlarni false bilan yuboradi; film — umuman yubormaydi", async () => {
    await toDeadlineStep("Davr testi", "era:arab");
    fireEvent.click(screen.getByRole("button", { name: "Berish" }));
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(1));
    expect(createMock.mock.calls[0][1]).toMatchObject({ revealAfterDue: false, perPupilVariant: false });
    cleanup();

    await toDeadlineStep("Film");
    fireEvent.click(screen.getByRole("button", { name: "Berish" }));
    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(2));
    expect(createMock.mock.calls[1][1]).not.toHaveProperty("revealAfterDue");
  });

  it("ro'yxatda pilyulalar va RU matnlar", async () => {
    listMock.mockResolvedValue([
      {
        id: 9, kind: "QUIZ_ERA", scope: "era:temuriylar", titleUz: "Nazorat", titleRu: null,
        dueAt: new Date(Date.now() + 86_400_000).toISOString(), minScore: 80, attempts: 1, bonusXp: 20,
        createdAt: new Date().toISOString(), closedAt: null, targets: null, done: 0, doneWithThreshold: 0,
        notStarted: 2, total: 2, revealAfterDue: true, perPupilVariant: true, variantPool: 34,
      },
    ]);
    render(<Assignments classroomId={5} pupils={[]} />);
    expect(await screen.findByText("🔒 Muddatdan keyin")).toBeInTheDocument();
    expect(screen.getByText("🎲 Variantlar")).toBeInTheDocument();
    switchLang("ru");
    expect(await screen.findByText("🔒 После срока")).toBeInTheDocument();
    expect(screen.getByText("🎲 Варианты")).toBeInTheDocument();
  });
});
