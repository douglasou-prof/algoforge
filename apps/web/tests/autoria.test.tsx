// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CREDITO, OVA } from "../src/content/ova";
import { App } from "../src/ui/App";

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe("crédito de autoria do OVA", () => {
  it("usa o formato dos demais OVAs", () => {
    expect(CREDITO).toBe("Douglas Barbosa Sousa, IFPR Campus Assis Chateaubriand");
    expect(OVA.numero).toBe(41);
    expect(OVA.repositorio).toBe("https://github.com/douglasou-prof/ova-41-algoforge");
  });

  it("mostra 'Sobre o OVA' com autoria, IFPR e link do repositório", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Sobre o OVA" })).toBeInTheDocument();
    expect(screen.getByText((_, el) => el?.tagName === "P" && (el.textContent ?? "").startsWith(CREDITO))).toBeInTheDocument();
    expect(screen.getByText(/Instituto Federal do Paraná \(IFPR\) · Campus Assis Chateaubriand/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Repositório no GitHub" })).toHaveAttribute("href", OVA.repositorio);
  });

  it("identifica o IFPR no cabeçalho", () => {
    render(<App />);
    expect(screen.getByText(/OVA 41 · IFPR Campus Assis Chateaubriand/)).toBeInTheDocument();
  });
});
