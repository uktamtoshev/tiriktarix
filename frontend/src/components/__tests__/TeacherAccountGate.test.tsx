import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import TeacherAccountGate, { isTeacherAccount } from "../TeacherAccountGate";
import type { AuthResponse } from "@/lib/api";

/**
 * O'qituvchi hisobi eshigi (B52): ariza holati bolalar sahnasi o'rniga chiqadi,
 * oddiy o'quvchida children, rol bazada o'zgargan bo'lsa token qayta chiqariladi.
 */
const meMock = vi.fn<() => Promise<AuthResponse>>();
const refreshMock = vi.fn<() => Promise<AuthResponse>>();
const reapplyMock = vi.fn<() => Promise<AuthResponse>>();
const saveMock = vi.fn();
const tellMock = vi.fn();
const adoptMock = vi.fn(() => true);
let storedRole: "USER" | "TEACHER" | "ADMIN" = "USER";

vi.mock("@/lib/api", () => ({
  authApi: () => meMock(),
  refreshSession: () => refreshMock(),
  reapplyTeacher: () => reapplyMock(),
  saveSession: (...args: unknown[]) => saveMock(...args),
  setTeacherStatus: vi.fn(),
  tellMascot: (...args: unknown[]) => tellMock(...args),
  getToken: () => "jwt",
  getRole: () => storedRole,
  logout: vi.fn(),
}));
vi.mock("@/lib/teacher", () => ({ adoptSiteSession: () => adoptMock() }));

function me(over: Partial<AuthResponse>): AuthResponse {
  return {
    token: null,
    clientId: "c-1",
    username: "ustoz_1",
    profile: {} as AuthResponse["profile"],
    role: "USER",
    teacherStatus: null,
    ...over,
  };
}

describe("isTeacherAccount", () => {
  it("ariza yoki TEACHER roli — ha; oddiy o'quvchi — yo'q", () => {
    expect(isTeacherAccount(me({ teacherStatus: "PENDING" }))).toBe(true);
    expect(isTeacherAccount(me({ role: "TEACHER" }))).toBe(true);
    expect(isTeacherAccount(me({}))).toBe(false);
    expect(isTeacherAccount(null)).toBe(false);
  });
});

describe("TeacherAccountGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    storedRole = "USER";
    window.localStorage.clear();
  });

  it("PENDING: ariza holati ko'rinadi, bolalar sahnasi yo'q", async () => {
    meMock.mockResolvedValue(me({ teacherStatus: "PENDING" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    expect(await screen.findByText(/Arizangiz ko'rib chiqilmoqda/)).toBeTruthy();
    expect(screen.queryByText("PUPIL")).toBeNull();
    expect(screen.queryByRole("link", { name: /o'qituvchi paneliga/i })).toBeNull();
    expect(refreshMock).not.toHaveBeenCalled();
  });

  it("REJECTED: rad etilgan", async () => {
    meMock.mockResolvedValue(me({ teacherStatus: "REJECTED" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    expect(await screen.findByText(/Ariza rad etildi/)).toBeTruthy();
  });

  it("REJECTED: «qayta yuborish» arizani yana kutilayotgan qiladi, tugma yo'qoladi", async () => {
    meMock.mockResolvedValue(me({ teacherStatus: "REJECTED" }));
    reapplyMock.mockResolvedValue(me({ teacherStatus: "PENDING" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    fireEvent.click(await screen.findByRole("button", { name: "Arizani qayta yuborish" }));

    expect(await screen.findByText(/Arizangiz ko'rib chiqilmoqda/)).toBeTruthy();
    expect(reapplyMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Arizani qayta yuborish" })).toBeNull();
    expect(screen.queryByText("PUPIL")).toBeNull();
  });

  it("REJECTED: qayta yuborish yiqilsa xabar chiqadi, tugma qoladi", async () => {
    meMock.mockResolvedValue(me({ teacherStatus: "REJECTED" }));
    reapplyMock.mockRejectedValue(new Error("net"));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    fireEvent.click(await screen.findByRole("button", { name: "Arizani qayta yuborish" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByText(/Ariza rad etildi/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Arizani qayta yuborish" })).toBeTruthy();
  });

  it("PENDING va APPROVED: «qayta yuborish» tugmasi yo'q", async () => {
    meMock.mockResolvedValue(me({ teacherStatus: "PENDING" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    await screen.findByText(/Arizangiz ko'rib chiqilmoqda/);
    expect(screen.queryByRole("button", { name: "Arizani qayta yuborish" })).toBeNull();
  });

  it("REJECTED: aloqa sozlangan bo'lsa metodist havolasi chiqadi", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPPORT_CONTACT", "https://t.me/metodist");
    meMock.mockResolvedValue(me({ teacherStatus: "REJECTED" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    const link = await screen.findByRole("link", { name: "t.me/metodist" });
    expect(link.getAttribute("href")).toBe("https://t.me/metodist");
    vi.unstubAllEnvs();
  });

  it("PENDING: aloqa sozlanmagan bo'lsa uydirma manzil yo'q, metodistga murojaat deyiladi", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPPORT_CONTACT", "");
    meMock.mockResolvedValue(me({ teacherStatus: "PENDING" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    expect(await screen.findByText(/maktabingiz metodistiga/)).toBeTruthy();
    vi.unstubAllEnvs();
  });

  it("oddiy o'quvchi: children ko'rinadi", async () => {
    meMock.mockResolvedValue(me({}));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    expect(await screen.findByText("PUPIL")).toBeTruthy();
  });

  it("tasdiqlangan, lekin token eski: refresh, saveSession, panelga havola", async () => {
    meMock.mockResolvedValue(me({ role: "TEACHER", teacherStatus: "APPROVED" }));
    refreshMock.mockResolvedValue(me({ token: "new-jwt", role: "TEACHER", teacherStatus: "APPROVED" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    const link = await screen.findByRole("link", { name: "O'qituvchi paneliga o'tish" });
    expect(link.getAttribute("href")).toBe("/oqituvchi");
    await waitFor(() => expect(saveMock).toHaveBeenCalledWith("new-jwt", "c-1", "TEACHER", "APPROVED"));
    expect(adoptMock).toHaveBeenCalled();
    expect(tellMock).toHaveBeenCalledWith("celebrate", expect.stringContaining("o'qituvchisiz"));
  });

  it("rol allaqachon mos: refresh chaqirilmaydi", async () => {
    storedRole = "TEACHER";
    meMock.mockResolvedValue(me({ role: "TEACHER", teacherStatus: "APPROVED" }));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    await screen.findByRole("link", { name: "O'qituvchi paneliga o'tish" });
    expect(refreshMock).not.toHaveBeenCalled();
    expect(tellMock).not.toHaveBeenCalled();
  });

  it("/me yiqilsa: oddiy profil ko'rsatiladi", async () => {
    meMock.mockRejectedValue(new Error("tarmoq"));
    render(<TeacherAccountGate><p>PUPIL</p></TeacherAccountGate>);

    expect(await screen.findByText("PUPIL")).toBeTruthy();
  });
});
