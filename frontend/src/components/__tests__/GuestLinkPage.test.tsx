import { Suspense } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import GuestLinkPage from "@/app/(shell)/v/[code]/page";
import { useLang } from "@/lib/lang";

/**
 * Kirishsiz havola sahifasi (B77): ism qadami (mehmon), kirgan o'quvchi ismsiz testga o'tadi,
 * noma'lum kod uchun tushunarli xabar.
 */
const { authApiMock, FakeApiError } = vi.hoisted(() => {
  class FakeApiError extends Error {
    status?: number;
    constructor(status: number) {
      super(`http ${status}`);
      this.status = status;
    }
  }
  return { authApiMock: vi.fn(), FakeApiError };
});
/* Oltin uchqunlar (lib/sparks) — jsdom da kanvas yo'q, bezakni o'chiramiz */
vi.mock("@/lib/sparks", () => ({ canSpark: () => false, fireSparks: () => false, fireSparksBurst: () => false }));
vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  authApi: (...args: unknown[]) => authApiMock(...args),
  ApiError: FakeApiError,
  getClientId: () => "11111111-2222-3333-4444-555555555555",
  tellMascot: vi.fn(),
  fetchNextSteps: () => Promise.resolve([]),
}));

const VIEW = {
  code: "K7P3",
  assignmentId: 1,
  titleUz: "Temuriylar",
  titleRu: "Темуриды",
  scope: "era:temuriylar",
  difficulty: "EASY",
  classroomName: "7-A sinf",
  dueAt: new Date(Date.now() + 86_400_000).toISOString(),
  member: false,
  questions: [{ id: 10, questionUz: "Savol 10", options: ["A10", "B10"], questionRu: null, optionsRu: null }],
};

async function mount() {
  await act(async () => {
    render(
      <Suspense fallback={null}>
        <GuestLinkPage params={Promise.resolve({ code: "K7P3" })} />
      </Suspense>,
    );
  });
}

describe("/v/[code]", () => {
  beforeEach(() => {
    localStorage.clear();
    authApiMock.mockReset();
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  it("mehmon: ism qadami chiqadi, 2 belgidan qisqa ismda «Boshlash» o'chiq", async () => {
    authApiMock.mockResolvedValue(VIEW);
    await mount();

    expect(await screen.findByText("Isming?")).toBeInTheDocument();
    expect(screen.getByText("Faqat ism — parol va boshqa ma'lumot kerak emas. Natijani o'qituvching ko'radi.")).toBeInTheDocument();
    const start = screen.getByRole("button", { name: "Boshlash" });
    expect(start).toBeDisabled();

    const input = screen.getByLabelText("Ismingni yoz");
    fireEvent.change(input, { target: { value: "S" } });
    expect(start).toBeDisabled();
    fireEvent.change(input, { target: { value: "sanjar@mail" } });
    expect(start).toBeDisabled();
    fireEvent.change(input, { target: { value: "Sanjar" } });
    expect(start).toBeEnabled();

    fireEvent.click(start);
    // Test boshlandi: savol ko'rinadi, ism eslab qolindi
    expect(await screen.findByText("Savol 10")).toBeInTheDocument();
    expect(localStorage.getItem("tirik-guest-name")).toBe("Sanjar");
  });

  it("saqlangan ism oldindan to'ldiriladi", async () => {
    localStorage.setItem("tirik-guest-name", "Dilnoza");
    authApiMock.mockResolvedValue(VIEW);
    await mount();
    expect(await screen.findByLabelText("Ismingni yoz")).toHaveValue("Dilnoza");
    expect(screen.getByRole("button", { name: "Boshlash" })).toBeEnabled();
  });

  it("muddati o'tgan topshiriq: belgi chiqadi, baribir yechsa bo'ladi", async () => {
    authApiMock.mockResolvedValue({ ...VIEW, dueAt: new Date(Date.now() - 86_400_000).toISOString() });
    await mount();
    expect(await screen.findByText("Muddati o'tgan — baribir yechsa bo'ladi")).toBeInTheDocument();
  });

  it("sinf o'quvchisi (member) kirgan: ism so'ralmaydi, to'g'ridan-to'g'ri test", async () => {
    authApiMock.mockResolvedValue({ ...VIEW, member: true });
    await mount();
    expect(await screen.findByText("Savol 10")).toBeInTheDocument();
    expect(screen.queryByText("Isming?")).not.toBeInTheDocument();
  });

  it("noma'lum kod: tushunarli xabar", async () => {
    authApiMock.mockRejectedValue(new FakeApiError(404));
    await mount();
    expect(await screen.findByText("Bunday havola topilmadi. Kodni o'qituvchingdan qayta so'ra.")).toBeInTheDocument();
  });

  it("ruscha interfeys", async () => {
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("ru"));
    authApiMock.mockResolvedValue(VIEW);
    await mount();
    expect(await screen.findByText("Как тебя зовут?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Начать" })).toBeDisabled();
  });
});
