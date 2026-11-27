import "@testing-library/jest-dom";
import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { CODAE, DRE, TERCEIRIZADA } from "src/configs/constants";
import {
  statusEnum,
  TIPO_PERFIL,
  TIPO_SOLICITACAO,
} from "src/constants/shared";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockGetSolicitacaoKitLancheRegular } from "src/mocks/SolicitacaoKitLancheCEMEI/mockGetSolicitacaoKitLancheRegular";
import mock from "src/services/_mock";
import { CODAEAutorizaKitLancheCEMEI } from "src/services/kitLanche/codae.service";
import { DREValidaKitLancheCEMEI } from "src/services/kitLanche/escola.service";
import {
  calcularVisibilidadeBotoes,
  CorpoRelatorio,
  obterEndpointConferencia,
} from "../Relatorio/components/CorpoRelatorio";
import { ModalAprovarSolicitacaoKitLanche } from "../Relatorio/components/ModalAprovarSolicitacaoKitLanche";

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

  describe("bloqueio contra cliques consecutivos", () => {
    it("bloqueia cliques consecutivos no botão Validar de CorpoRelatorio e reabilita em erro", async () => {
      Object.defineProperty(global, "localStorage", {
        value: localStorageMock,
      });
      localStorage.setItem("tipo_perfil", TIPO_PERFIL.DIRETORIA_REGIONAL);

      let resolverPatch;
      const promisePatch = new Promise((resolve) => {
        resolverPatch = resolve;
      });
      mock
        .onPatch(
          /solicitacao-kit-lanche-cemei\/.*\/diretoria-regional-valida-pedido\//,
        )
        .reply(() => promisePatch);

      render(
        <MemoryRouter
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <CorpoRelatorio
            visao={DRE}
            solicitacaoKitLancheCEMEI={mockGetSolicitacaoKitLancheRegular}
            endpointAprovaSolicitacao={DREValidaKitLancheCEMEI}
            endpointNaoAprovaSolicitacao={jest.fn()}
            textoBotaoAprova="Validar"
            textoBotaoNaoAprova="Não Validar"
            toastAprovaMensagem="Validado com sucesso"
            toastAprovaMensagemErro="Erro ao validar kit lanche"
            motivosDREnaoValida={{ results: [] }}
          />
          <ToastContainer />
        </MemoryRouter>,
      );

      const botaoValidar = screen.getByText("Validar").closest("button");
      const patchesAntes = mock.history.patch.length;

      fireEvent.click(botaoValidar);
      fireEvent.click(botaoValidar);
      fireEvent.click(botaoValidar);

      expect(botaoValidar).toBeDisabled();
      await waitFor(() => {
        expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
      });

      await act(async () => {
        resolverPatch([400, { detail: "erro" }]);
        await promisePatch;
      });

      await waitFor(() => {
        expect(
          screen.getByText("Erro ao validar kit lanche"),
        ).toBeInTheDocument();
      });

      expect(botaoValidar).not.toBeDisabled();
    });

    it("bloqueia cliques consecutivos no botão Sim de ModalAprovarSolicitacaoKitLanche enquanto envia", async () => {
      let resolverPatch;
      const promisePatch = new Promise((resolve) => {
        resolverPatch = resolve;
      });
      mock
        .onPatch(/solicitacao-kit-lanche-cemei\/.*\/codae-autoriza-pedido\//)
        .reply(() => promisePatch);

      const closeModal = jest.fn();
      const loadSolicitacao = jest.fn();

      render(
        <>
          <ModalAprovarSolicitacaoKitLanche
            showModal={true}
            closeModal={closeModal}
            solicitacao={{ uuid: "8ee718e3-6cb9-42a8-8bae-a44c013dc484" }}
            endpoint={CODAEAutorizaKitLancheCEMEI}
            loadSolicitacao={loadSolicitacao}
          />
          <ToastContainer />
        </>,
      );

      const botaoSim = screen.getByText("Sim").closest("button");
      const botaoNao = screen.getByText("Não").closest("button");
      const patchesAntes = mock.history.patch.length;

      fireEvent.click(botaoSim);
      fireEvent.click(botaoSim);
      fireEvent.click(botaoSim);

      expect(botaoSim).toBeDisabled();
      expect(botaoNao).toBeDisabled();
      await waitFor(() => {
        expect(mock.history.patch.slice(patchesAntes)).toHaveLength(1);
      });

      await act(async () => {
        resolverPatch([200, {}]);
        await promisePatch;
      });

      await waitFor(() => {
        expect(closeModal).toHaveBeenCalledTimes(1);
      });
      expect(loadSolicitacao).toHaveBeenCalledTimes(1);
    });
  });
});
