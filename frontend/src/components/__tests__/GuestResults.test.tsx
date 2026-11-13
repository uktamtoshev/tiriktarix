import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import GuestResults from "@/components/teacher/GuestResults";
import { useLang } from "@/lib/lang";
import type { ClassPupil } from "@/lib/api";
import type { AssignmentView, GuestResult } from "@/lib/teacher";

/** «Kirishsiz havola» bloki va «Mehmonlar» (B77): kod, havola, bog'lash, 409/404 xabarlari. */
const { fetchMock, attachMock, removeMock, ErrorClass } = vi.hoisted(() => {
  class TeacherApiErrorFake extends Error {
    constructor(message: string, readonly status: number) {
      super(message);
    }
  }
  return { fetchMock: vi.fn(), attachMock: vi.fn(), removeMock: vi.fn(), ErrorClass: TeacherApiErrorFake };
});
vi.mock("@/lib/teacher", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/teacher")>()),
  fetchGuestResults: (...a: unknown[]) => fetchMock(...a),
  attachGuestResult: (...a: unknown[]) => attachMock(...a),
  removeGuestResult: (...a: unknown[]) => removeMock(...a),
  TeacherApiError: ErrorClass,
}));
vi.mock("@/lib/classInvite", () => ({ copyText: vi.fn(() => Promise.resolve(true)), inviteUrl: vi.fn() }));

const ASSIGNMENT = {
  id: 1,
  kind: "QUIZ_ERA",
  guestCode: "K7P3",
} as unknown as AssignmentView;

const PUPILS = [
  { profileId: 7, displayName: "sanjar", firstName: "Sanjar", lastName: "Karimov" },
  { profileId: 8, displayName: "dilya", firstName: "Dilnoza", lastName: "Aliyeva" },
] as unknown as ClassPupil[];

const GUEST: GuestResult = {
  id: 3,
  displayName: "Sanjar",
  score: 7,
  total: 10,
  xpEarned: 15,
  at: "2026-11-12T10:00:00Z",
  attachedProfileId: null,
  attachedName: null,
};

describe("GuestResults", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    attachMock.mockReset();
    removeMock.mockReset();
    const { result } = renderHook(() => useLang());
    act(() => result.current.setLang("uz"));
  });

  it("kod, havola va mehmon qatori; bog'lash tugmasi ro'yxatdan tanlanmaguncha o'chiq", async () => {
    fetchMock.mockResolvedValue([GUEST]);
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);

    expect(screen.getByTestId("guest-code")).toHaveTextContent("K7P3");
    expect(screen.getByTestId("guest-url")).toHaveTextContent(/\/v\/K7P3$/);
    expect(await screen.findByText("mehmon: Sanjar")).toBeInTheDocument();
    expect(screen.getByText("7/10")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hisobga bog'lash" })).toBeDisabled();
  });

  it("bog'lash: tanlangan bola bilan so'rov ketadi va natija xabari chiqadi", async () => {
    fetchMock.mockResolvedValue([GUEST]);
    attachMock.mockResolvedValue({ attachedProfileId: 8, counted: true });
    const onAttached = vi.fn();
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} onAttached={onAttached} />);

    const select = await screen.findByLabelText("Sanjar natijasini qaysi o'quvchiga bog'lash");
    fireEvent.change(select, { target: { value: "8" } });
    fireEvent.click(screen.getByRole("button", { name: "Hisobga bog'lash" }));

    await waitFor(() => expect(attachMock).toHaveBeenCalledWith(1, 3, 8));
    expect(await screen.findByText("Natija o'quvchiga bog'landi va topshiriq jadvaliga tushdi")).toBeInTheDocument();
    expect(onAttached).toHaveBeenCalled();
  });

  it("allaqachon bog'langan (409) — tushunarli xabar", async () => {
    fetchMock.mockResolvedValue([GUEST]);
    attachMock.mockRejectedValue(new ErrorClass("conflict", 409));
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);

    fireEvent.change(await screen.findByLabelText("Sanjar natijasini qaysi o'quvchiga bog'lash"), {
      target: { value: "7" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hisobga bog'lash" }));
    expect(await screen.findByText("Bu natija allaqachon bog'langan")).toBeInTheDocument();
  });

  it("bog'langan qator belgi bilan, tanlash maydonisiz; bo'sh holat", async () => {
    fetchMock.mockResolvedValue([{ ...GUEST, attachedProfileId: 7, attachedName: "Sanjar Karimov" }]);
    const { unmount } = render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);
    expect(await screen.findByText("bog'langan: Sanjar Karimov")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hisobga bog'lash" })).not.toBeInTheDocument();
    unmount();

    fetchMock.mockResolvedValue([]);
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);
    expect(await screen.findByText("Hali mehmon natijasi yo'q")).toBeInTheDocument();
  });

  it("o'chirish ikki bosqichli: avval tasdiq, keyin so'rov; ro'yxat yangilanadi", async () => {
    fetchMock.mockResolvedValueOnce([GUEST]).mockResolvedValue([]);
    removeMock.mockResolvedValue(undefined);
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);

    fireEvent.click(await screen.findByRole("button", { name: "Sanjar mehmon natijasini o'chirish" }));
    // Tasdiqsiz so'rov ketmaydi; «Bekor qilish» qatorni joyida qoldiradi
    expect(removeMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Bekor qilish" }));
    expect(removeMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Sanjar mehmon natijasini o'chirish" }));

    fireEvent.click(screen.getByRole("button", { name: "Ha, o'chirish" }));
    expect(await screen.findByText("Mehmon natijasi o'chirildi")).toBeInTheDocument();
    expect(removeMock).toHaveBeenCalledWith(1, 3);
    expect(await screen.findByText("Hali mehmon natijasi yo'q")).toBeInTheDocument();
  });

  it("o'chirish: qator allaqachon yo'q (404) — xabar va ro'yxat yangilanadi", async () => {
    fetchMock.mockResolvedValue([GUEST]);
    removeMock.mockRejectedValue(new ErrorClass("yo'q", 404));
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);

    fireEvent.click(await screen.findByRole("button", { name: "Sanjar mehmon natijasini o'chirish" }));
    fireEvent.click(screen.getByRole("button", { name: "Ha, o'chirish" }));

    expect(await screen.findByText("O'quvchi yoki natija topilmadi — sahifani yangilang")).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });

  it("bog'langan qatorda «O'chirish» tugmasi yo'q (natija allaqachon bolaga o'tgan)", async () => {
    fetchMock.mockResolvedValue([{ ...GUEST, attachedProfileId: 7, attachedName: "Sanjar Karimov" }]);
    render(<GuestResults assignment={ASSIGNMENT} pupils={PUPILS} />);

    await screen.findByText("bog'langan: Sanjar Karimov");
    expect(screen.queryByRole("button", { name: /o'chirish/i })).not.toBeInTheDocument();
  });

  it("suhbat topshirig'ida havola yo'q, so'rov ketmaydi", () => {
    render(<GuestResults assignment={{ ...ASSIGNMENT, kind: "HERO_TALK" } as AssignmentView} pupils={PUPILS} />);
    expect(screen.queryByTestId("guest-code")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
