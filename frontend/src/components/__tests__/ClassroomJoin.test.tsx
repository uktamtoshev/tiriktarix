import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mine = vi.fn();
const role = vi.fn(() => "USER");
const token = vi.fn<() => string | null>(() => "tok");

vi.mock("@/lib/api", () => ({
  authApi: (path: string) => (path === "/api/classroom/mine" ? mine() : Promise.reject(new Error(path))),
  fetchClassLeaderboard: () => Promise.resolve({ classRank: 2 }),
  getRole: () => role(),
  getToken: () => token(),
}));

vi.mock("@/lib/lang", () => ({
  useT: <T,>(txt: { uz: T }) => txt.uz,
}));

import ClassroomJoin from "@/components/ClassroomJoin";

describe("ClassroomJoin — profil sahifasidagi sinf bo'limi", () => {
  beforeEach(() => {
    mine.mockReset();
    role.mockReturnValue("USER");
    token.mockReturnValue("tok");
  });

  it("sinfdagi bolaga kartochka, «kod bor» havolasi yo'q", async () => {
    mine.mockResolvedValue({ nameUz: "7-A", schoolUz: null });
    render(<ClassroomJoin />);
    expect(await screen.findByText("Sen «7-A» sinfidasan")).toBeInTheDocument();
    expect(screen.queryByText("Menda sinf kodi bor")).not.toBeInTheDocument();
  });

  it("sinfsiz o'quvchiga faqat /sinfim ga havola", async () => {
    mine.mockResolvedValue(null);
    render(<ClassroomJoin />);
    const link = await screen.findByRole("link", { name: "Menda sinf kodi bor" });
    expect(link).toHaveAttribute("href", "/sinfim");
    expect(screen.queryByText("Sinf")).not.toBeInTheDocument();
  });

  it("mehmonga, o'qituvchiga va so'rov xatosida hech narsa ko'rsatilmaydi", async () => {
    token.mockReturnValue(null);
    const guest = render(<ClassroomJoin />);
    await waitFor(() => expect(guest.container).toBeEmptyDOMElement());
    guest.unmount();

    token.mockReturnValue("tok");
    role.mockReturnValue("TEACHER");
    mine.mockResolvedValue(null);
    const teacher = render(<ClassroomJoin />);
    await waitFor(() => expect(mine).toHaveBeenCalled());
    await Promise.resolve();
    expect(teacher.container).toBeEmptyDOMElement();
    teacher.unmount();

    role.mockReturnValue("USER");
    mine.mockRejectedValue(new Error("tarmoq"));
    const failed = render(<ClassroomJoin />);
    await waitFor(() => expect(mine).toHaveBeenCalledTimes(2));
    await Promise.resolve();
    expect(failed.container).toBeEmptyDOMElement();
  });
});
