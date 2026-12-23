import { ENVIRONMENT } from "src/constants/config";

export const EXIBIR_REGISTRO_OCORRENCIAS = !ENVIRONMENT.includes("production");

export type ModoOcorrencias = "anexos" | "registro";

export const obterModoOcorrencias = (): ModoOcorrencias => {
  const modo = sessionStorage.getItem("modoOcorrencias");
  sessionStorage.removeItem("modoOcorrencias");
  return EXIBIR_REGISTRO_OCORRENCIAS && modo === "registro"
    ? "registro"
    : "anexos";
};
