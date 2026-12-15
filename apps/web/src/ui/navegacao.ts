export type Aba = "desafio" | "bugs" | "laboratorio" | "progresso" | "professor";

export const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "desafio", rotulo: "Desafio" },
  { id: "bugs", rotulo: "Caça aos bugs" },
  { id: "laboratorio", rotulo: "Laboratório" },
  { id: "progresso", rotulo: "Meu progresso" },
  { id: "professor", rotulo: "Professor" },
];
