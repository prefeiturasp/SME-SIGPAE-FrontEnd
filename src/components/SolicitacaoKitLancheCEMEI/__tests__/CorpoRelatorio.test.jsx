import { CODAE, TERCEIRIZADA } from "src/configs/constants";
import {
  statusEnum,
  TIPO_PERFIL,
  TIPO_SOLICITACAO,
} from "src/constants/shared";
import {
  calcularVisibilidadeBotoes,
  obterEndpointConferencia,
} from "../Relatorio/components/CorpoRelatorio";

describe("CorpoRelatorio (SolicitacaoKitLancheCEMEI)", () => {
  describe("obterEndpointConferencia", () => {
    it("retorna endpoint específico para CEI e CEMEI e fallback para avulsa", () => {
      expect(obterEndpointConferencia(TIPO_SOLICITACAO.SOLICITACAO_CEI)).toBe(
        "solicitacoes-kit-lanche-cei-avulsa",
      );
      expect(obterEndpointConferencia(TIPO_SOLICITACAO.SOLICITACAO_CEMEI)).toBe(
        "solicitacao-kit-lanche-cemei",
      );
      expect(obterEndpointConferencia("OUTRO_TIPO")).toBe(
        "solicitacoes-kit-lanche-avulsa",
      );
      expect(obterEndpointConferencia("toString")).toBe(
        "solicitacoes-kit-lanche-avulsa",
      );
      expect(obterEndpointConferencia("constructor")).toBe(
        "solicitacoes-kit-lanche-avulsa",
      );
    });
  });

  describe("calcularVisibilidadeBotoes", () => {
    it("exibe botões corretos para terceirizada na visão TERCEIRIZADA com prioridade não regular e status CODAE_QUESTIONADO", () => {
      const visibilidade = calcularVisibilidadeBotoes({
        visao: TERCEIRIZADA,
        solicitacaoKitLancheCEMEI: {
          prioridade: "URGENTE",
          status: statusEnum.CODAE_QUESTIONADO,
        },
        tipoPerfil: TIPO_PERFIL.TERCEIRIZADA,
        textoBotaoNaoAprova: "Negar",
        textoBotaoAprova: "Aprovar",
        ehUsuarioEmpresaLogado: false,
      });

      expect(Boolean(visibilidade.EXIBIR_BOTAO_NAO_APROVAR)).toBe(true);
      expect(Boolean(visibilidade.EXIBIR_BOTAO_MARCAR_CONFERENCIA)).toBe(false);
      expect(Boolean(visibilidade.EXIBIR_BOTAO_APROVAR)).toBe(false);
      expect(Boolean(visibilidade.EXIBIR_BOTAO_QUESTIONAMENTO)).toBe(true);
    });

    it("habilita marcar conferência na visão TERCEIRIZADA quando usuário não é empresa e status é CODAE_AUTORIZADO", () => {
      const visibilidade = calcularVisibilidadeBotoes({
        visao: TERCEIRIZADA,
        solicitacaoKitLancheCEMEI: {
          prioridade: "REGULAR",
          status: statusEnum.CODAE_AUTORIZADO,
        },
        tipoPerfil: TIPO_PERFIL.ESCOLA,
        textoBotaoNaoAprova: "Negar",
        textoBotaoAprova: "Aprovar",
        ehUsuarioEmpresaLogado: false,
      });

      expect(Boolean(visibilidade.EXIBIR_BOTAO_MARCAR_CONFERENCIA)).toBe(true);
      expect(Boolean(visibilidade.EXIBIR_BOTAO_NAO_APROVAR)).toBe(false);
      expect(Boolean(visibilidade.EXIBIR_BOTAO_APROVAR)).toBe(true);
      expect(Boolean(visibilidade.EXIBIR_BOTAO_QUESTIONAMENTO)).toBe(false);
    });

    it("oculta questionamento para CODAE quando prioridade é REGULAR e exibe aprovar quando status respondeu questionamento", () => {
      const regular = calcularVisibilidadeBotoes({
        visao: CODAE,
        solicitacaoKitLancheCEMEI: {
          prioridade: "REGULAR",
          status: statusEnum.DRE_VALIDADO,
        },
        tipoPerfil: TIPO_PERFIL.GESTAO_ALIMENTACAO_TERCEIRIZADA,
        textoBotaoNaoAprova: "Negar",
        textoBotaoAprova: "Autorizar",
        ehUsuarioEmpresaLogado: false,
      });
      expect(Boolean(regular.EXIBIR_BOTAO_QUESTIONAMENTO)).toBe(false);

      const respondido = calcularVisibilidadeBotoes({
        visao: CODAE,
        solicitacaoKitLancheCEMEI: {
          prioridade: "URGENTE",
          status: statusEnum.TERCEIRIZADA_RESPONDEU_QUESTIONAMENTO,
        },
        tipoPerfil: TIPO_PERFIL.GESTAO_ALIMENTACAO_TERCEIRIZADA,
        textoBotaoNaoAprova: "Negar",
        textoBotaoAprova: "Autorizar",
        ehUsuarioEmpresaLogado: false,
      });
      expect(Boolean(respondido.EXIBIR_BOTAO_APROVAR)).toBe(true);
    });
  });
});
