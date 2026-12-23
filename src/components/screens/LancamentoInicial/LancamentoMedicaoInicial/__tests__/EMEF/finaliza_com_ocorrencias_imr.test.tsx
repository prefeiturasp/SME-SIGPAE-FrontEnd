import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { MODULO_GESTAO, PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { MeusDadosContext } from "src/context/MeusDadosContext";
import { localStorageMock } from "src/mocks/localStorageMock";
import { mockDiasCalendarioEMEFMaio2025 } from "src/mocks/medicaoInicial/PeriodoLancamentoMedicaoInicial/EMEF/Maio2025/diasCalendario";
import { mockMeusDadosEscolaEMEFPericles } from "src/mocks/meusDados/escolaEMEFPericles";
import { mockVinculosTipoAlimentacaoPeriodoEscolarEMEF } from "src/mocks/services/cadastroTipoAlimentacao.service/EMEF/vinculosTipoAlimentacaoPeriodoEscolar";
import { mockEscolaSimplesEMEF } from "src/mocks/services/escola.service/EMEF/escolaSimples";
import { quantidadesAlimentacaoesLancadasPeriodoGrupoEMEFMaio2025 } from "src/mocks/services/medicaoInicial/solicitacaoMedicaoinicial.service/EMEF/Maio2025/quantidadesAlimentacaoesLancadasPeriodoGrupo";
import { mockSolicitacaoMedicaoInicialEMEFMaio2025 } from "src/mocks/services/solicitacaoMedicaoInicial.service/EMEF/solicitacaoMedicaoInicialMaio2025";
import { mockGetTiposDeContagemAlimentacao } from "src/mocks/services/solicitacaoMedicaoInicial.service/getTiposDeContagemAlimentacao";
import { LancamentoMedicaoInicialPage } from "src/pages/LancamentoMedicaoInicial/LancamentoMedicaoInicialPage";
import mock from "src/services/_mock";

import { buscarOcorrenciasDiretor } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";

jest.mock("src/constants/config", () => ({
  ...jest.requireActual("src/constants/config"),
  ENVIRONMENT: "homolog",
}));

jest.mock("src/services/imr/relatorioFiscalizacaoTerceirizadas", () => ({
  ...jest.requireActual("src/services/imr/relatorioFiscalizacaoTerceirizadas"),
  buscarOcorrenciasDiretor: jest.fn(),
}));

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  ...jest.requireActual("src/components/Shareable/Toast/dialogs"),
  toastSuccess: jest.fn(),
  toastError: jest.fn(),
}));

describe("Finalização da medição com IMR", () => {
  const rotaMedicao =
    "/lancamento-inicial/lancamento-medicao-inicial?mes=05&ano=2025";
  const escolaUuid =
    mockMeusDadosEscolaEMEFPericles.vinculo_atual.instituicao.uuid;

  const medicao = mockSolicitacaoMedicaoInicialEMEFMaio2025[0];
  const urlMedicao = `/medicao-inicial/solicitacao-medicao-inicial/${medicao.uuid}/`;
  const erroPdf = {
    periodo_escolar: "OCORRENCIAS",
    erro: "Falta anexar o arquivo em PDF",
  };
  const erroExcel = {
    periodo_escolar: "OCORRENCIAS",
    erro: "Falta anexar o arquivo em Excel",
  };
  const tiposExcel = [
    ["xls", "application/vnd.ms-excel"],
    [
      "xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
    ["xlsm", "application/vnd.ms-excel.sheet.macroEnabled.12"],
  ];

  const renderPage = async () => {
    await act(async () => {
      render(
        <MemoryRouter
          initialEntries={[rotaMedicao]}
          future={{
            v7_startTransition: true,
            v7_relativeSplatPath: true,
          }}
        >
          <MeusDadosContext.Provider
            value={{
              meusDados: mockMeusDadosEscolaEMEFPericles,
              setMeusDados: jest.fn(),
            }}
          >
            <LancamentoMedicaoInicialPage />
            <ToastContainer />
          </MeusDadosContext.Provider>
        </MemoryRouter>,
      );
    });

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    mock.reset();
    jest.clearAllMocks();
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-06-01T10:00:00Z"));
    (buscarOcorrenciasDiretor as jest.Mock).mockResolvedValue({
      status: 200,
      data: { count: 0, results: [] },
    });
    const escolaComImr = {
      ...mockEscolaSimplesEMEF,
      lote: {
        ...mockEscolaSimplesEMEF.lote,
        contratos_do_lote: mockEscolaSimplesEMEF.lote.contratos_do_lote.map(
          (contrato) => ({ ...contrato, encerrado: false, eh_imr: true }),
        ),
      },
    };

    mock
      .onGet("/usuarios/meus-dados/")
      .reply(200, mockMeusDadosEscolaEMEFPericles);
    mock.onGet("/notificacoes/").reply(200, { results: [] });
    mock
      .onGet("/notificacoes/quantidade-nao-lidos/")
      .reply(200, { quantidade_nao_lidos: 0 });
    mock.onGet(`/escolas-simples/${escolaUuid}/`).reply(200, escolaComImr);
    mock.onGet(`/historico-escola/${escolaUuid}/`).reply(200, {});
    mock
      .onGet(
        "/medicao-inicial/solicitacao-medicao-inicial/solicitacoes-lancadas/",
      )
      .reply(200, []);
    mock.onGet("/medicao-inicial/recreio-nas-ferias/").reply(200, {
      count: 0,
      next: null,
      previous: null,
      results: [],
    });
    mock
      .onGet(
        `/vinculos-tipo-alimentacao-u-e-periodo-escolar/escola/${escolaUuid}/`,
      )
      .reply(200, mockVinculosTipoAlimentacaoPeriodoEscolarEMEF);
    mock
      .onGet(
        "/medicao-inicial/permissao-lancamentos-especiais/periodos-permissoes-lancamentos-especiais-mes-ano/",
      )
      .reply(200, { results: [] });
    mock
      .onGet("/medicao-inicial/solicitacao-medicao-inicial/")
      .reply(200, mockSolicitacaoMedicaoInicialEMEFMaio2025);
    mock.onGet("/escola-aberta/por-escola/").reply(200, {
      possui_cadastro: false,
      cadastro: null,
    });
    mock.onGet("/medicao-inicial/lanches-emergenciais-diarios/").reply(200, []);
    mock.onGet("/dias-calendario/").reply(200, mockDiasCalendarioEMEFMaio2025);
    mock
      .onGet("/medicao-inicial/tipo-contagem-alimentacao/")
      .reply(200, mockGetTiposDeContagemAlimentacao);
    mock.onGet("/periodos-escolares/inclusao-continua-por-mes/").reply(200, {
      periodos: { MANHA: "5067e137-e5f3-4876-a63f-7f58cce93f33" },
    });
    mock
      .onGet("/escola-solicitacoes/kit-lanches-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/alteracoes-alimentacao-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet("/escola-solicitacoes/inclusoes-etec-autorizadas/")
      .reply(200, { results: [] });
    mock
      .onGet(
        "/vinculos-tipo-alimentacao-u-e-periodo-escolar/vinculos-inclusoes-evento-especifico-autorizadas/",
      )
      .reply(200, []);
    mock
      .onGet(
        `/medicao-inicial/solicitacao-medicao-inicial/${mockSolicitacaoMedicaoInicialEMEFMaio2025[0].uuid}/ceu-gestao-frequencias-dietas/`,
      )
      .reply(200, []);
    mock
      .onGet(
        "/medicao-inicial/solicitacao-medicao-inicial/quantidades-alimentacoes-lancadas-periodo-grupo/",
      )
      .reply(200, quantidadesAlimentacaoesLancadasPeriodoGrupoEMEFMaio2025);
    mock
      .onGet(
        "/escola-solicitacoes/ultimo-dia-com-solicitacao-autorizada-no-mes/",
      )
      .reply(200, { ultima_data: null });

    window.history.pushState({}, "", rotaMedicao);

    Object.defineProperty(global, "localStorage", { value: localStorageMock });
    localStorage.clear();
    localStorage.setItem(
      "nome_instituicao",
      `"EMEF PERICLES EUGENIO DA SILVA RAMOS"`,
    );
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.ESCOLA);
    localStorage.setItem("perfil", PERFIL.DIRETOR_UE);
    localStorage.setItem("modulo_gestao", MODULO_GESTAO.TERCEIRIZADA);
  });

  afterEach(() => {
    mock.reset();
    jest.useRealTimers();
  });

  const selecionarComOcorrencias = async () => {
    await renderPage();
    fireEvent.click(
      await screen.findByRole("radio", { name: "Com ocorrências" }),
    );
    expect(
      screen.getByRole("radio", { name: "Com ocorrências" }),
    ).toBeChecked();
  };

  const anexarArquivo = async (nome: string, tipo: string) => {
    const conteudo = nome.endsWith(".pdf")
      ? "%PDF-1.4\nTeste"
      : "Planilha de teste";
    const arquivo = new File([conteudo], nome, { type: tipo });
    fireEvent.change(screen.getByTestId("input-anexar-arquivos-ocorrencias"), {
      target: { files: [arquivo] },
    });
    await screen.findByText(nome);
    return `data:${arquivo.type};base64,${btoa(conteudo)}`;
  };

  const anexarPdf = () => anexarArquivo("ocorrencias.pdf", "application/pdf");
  const anexarExcel = () => anexarArquivo("ocorrencias.xlsx", tiposExcel[1][1]);

  const finalizar = async () => {
    const botao = screen.getByRole("button", { name: "Finalizar" });
    await waitFor(() => expect(botao).toBeEnabled());
    fireEvent.click(botao);
    await waitFor(() => expect(mock.history.patch).toHaveLength(1));
  };

  const obterDadosEnviados = () => mock.history.patch[0].data as FormData;

  const contarConsultasMedicao = () =>
    mock.history.get.filter((requisicao) =>
      requisicao.url?.endsWith("medicao-inicial/solicitacao-medicao-inicial/"),
    ).length;

  it.each(tiposExcel)(
    "envia PDF e Excel %s em base64 e exibe a mensagem de sucesso do IMR",
    async (extensao, tipo) => {
      mock.onPatch(urlMedicao).reply(200, {
        ...medicao,
        status: "MEDICAO_ENVIADA_PELA_UE",
        com_ocorrencias: true,
      });
      await selecionarComOcorrencias();
      const pdf = await anexarPdf();
      const excel = await anexarArquivo(`ocorrencias.${extensao}`, tipo);

      await finalizar();

      const dados = obterDadosEnviados();
      expect(dados.get("escola")).toBe(escolaUuid);
      expect(dados.get("com_ocorrencias")).toBe("true");
      expect(dados.get("finaliza_medicao")).toBe("true");
      expect(JSON.parse(dados.get("responsaveis") as string)).toEqual(
        medicao.responsaveis,
      );
      expect(JSON.parse(dados.get("anexos") as string)).toEqual([
        { nome: "ocorrencias.pdf", base64: pdf },
        { nome: `ocorrencias.${extensao}`, base64: excel },
      ]);
      await waitFor(() => {
        expect(toastSuccess).toHaveBeenCalledWith(
          "Medição enviada com sucesso!",
        );
      });
      expect(toastSuccess).not.toHaveBeenCalledWith(
        "Medição Inicial finalizada com sucesso!",
      );
      expect(toastError).not.toHaveBeenCalled();
    },
  );

  it.each(["nenhum", "pdf", "excel"])(
    "preserva a avaliação e os anexos após erro por arquivo faltante: %s",
    async (arquivoPresente) => {
      const erros =
        arquivoPresente === "pdf"
          ? [erroExcel]
          : arquivoPresente === "excel"
            ? [erroPdf]
            : [erroPdf, erroExcel];
      mock.onPatch(urlMedicao).reply(400, erros);
      await selecionarComOcorrencias();
      if (arquivoPresente === "pdf") await anexarPdf();
      if (arquivoPresente === "excel") await anexarExcel();
      const consultasAntes = contarConsultasMedicao();

      await finalizar();

      for (const erro of erros) {
        expect(await screen.findByText(erro.erro)).toBeInTheDocument();
      }
      expect(
        screen.getByRole("radio", { name: "Com ocorrências" }),
      ).toBeChecked();
      if (arquivoPresente === "pdf")
        expect(screen.getByText("ocorrencias.pdf")).toBeInTheDocument();
      if (arquivoPresente === "excel")
        expect(screen.getByText("ocorrencias.xlsx")).toBeInTheDocument();
      expect(contarConsultasMedicao()).toBe(consultasAntes);
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível finalizar as alterações!",
      );
      expect(toastSuccess).not.toHaveBeenCalledWith(
        "Medição enviada com sucesso!",
      );
      expect(
        JSON.parse(obterDadosEnviados().get("anexos") as string),
      ).toHaveLength(arquivoPresente === "nenhum" ? 0 : 1);
    },
  );

  it("preserva PDF e Excel após outro erro e permite reenviar sem anexar novamente", async () => {
    mock.onPatch(urlMedicao).replyOnce(400, [
      {
        periodo_escolar: "MANHA",
        erro: "Restam dias a serem lançados nas alimentações.",
      },
    ]);
    mock.onPatch(urlMedicao).reply(200, {
      ...medicao,
      status: "MEDICAO_ENVIADA_PELA_UE",
      com_ocorrencias: true,
    });
    await selecionarComOcorrencias();
    await anexarPdf();
    await anexarExcel();
    const consultasAntes = contarConsultasMedicao();

    await finalizar();
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "Não foi possível finalizar as alterações!",
      ),
    );
    const anexosPrimeiroEnvio = obterDadosEnviados().get("anexos");
    expect(
      screen.getByRole("radio", { name: "Com ocorrências" }),
    ).toBeChecked();
    expect(screen.getByText("ocorrencias.pdf")).toBeInTheDocument();
    expect(screen.getByText("ocorrencias.xlsx")).toBeInTheDocument();
    expect(contarConsultasMedicao()).toBe(consultasAntes);
    expect(toastSuccess).not.toHaveBeenCalledWith(
      "Medição enviada com sucesso!",
    );

    fireEvent.click(screen.getByRole("button", { name: "Finalizar" }));

    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith("Medição enviada com sucesso!"),
    );
    expect(mock.history.patch).toHaveLength(2);
    const segundoEnvio = mock.history.patch[1].data as FormData;
    expect(segundoEnvio.get("anexos")).toBe(anexosPrimeiroEnvio);
    expect(segundoEnvio.get("com_ocorrencias")).toBe("true");
  });
});
