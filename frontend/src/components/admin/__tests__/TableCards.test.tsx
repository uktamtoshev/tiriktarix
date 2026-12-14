import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { Cell, Row, Table } from "../ui";

describe("Table — telefonda karta (M11.3)", () => {
  it("har katak o'z ustun nomini oladi, colSpan hisobga olinadi", () => {
    render(
      <Table head={["Ism", <span key="x">XP</span>, "Seriya"]}>
        <Row>
          <Cell>Ali</Cell>
          <Cell>120</Cell>
          <Cell>3</Cell>
        </Row>
        <Row>
          <Cell colSpan={2}>Jami</Cell>
          <Cell>9</Cell>
        </Row>
      </Table>,
    );
    expect(screen.getByText("Ali")).toHaveAttribute("data-label", "Ism");
    expect(screen.getByText("120")).toHaveAttribute("data-label", "XP");
    expect(screen.getByText("Jami")).toHaveAttribute("data-label", "Ism");
    expect(screen.getByText("9")).toHaveAttribute("data-label", "Seriya");
    expect(screen.getByRole("table")).toHaveClass("tt-rtable");
  });

  it("scroll rejimi — eski gorizontal jadval", () => {
    render(
      <Table head={["Ism"]} mode="scroll">
        <Row>
          <Cell>Ali</Cell>
        </Row>
      </Table>,
    );
    expect(screen.getByRole("table")).toHaveClass("tt-rtable-scroll");
  });
});
