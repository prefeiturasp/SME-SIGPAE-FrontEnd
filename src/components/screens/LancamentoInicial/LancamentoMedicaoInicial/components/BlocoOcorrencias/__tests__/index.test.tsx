import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import React, { useState } from "react";
import { BlocoOcorrencias } from "..";
import { buscarOcorrenciasDiretor } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import { excluirOcorrenciasSolicitacaoMedicaoInicial } from "src/services/medicaoInicial/solicitacaoMedicaoInicial.service";
import { ArquivoFormInterface } from "src/interfaces/imr.interface";
import { baixarAnexoOcorrencia } from "src/services/medicaoInicial/anexosOcorrencia.service";
import { toastError } from "src/components/Shareable/Toast/dialogs";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

jest.mock("src/constants/config", () => ({
  ...jest.requireActual("src/constants/config"),
  ENVIRONMENT: "homolog",
}));

jest.mock("src/services/imr/relatorioFiscalizacaoTerceirizadas", () => ({
  buscarOcorrenciasDiretor: jest.fn(),
}));

jest.mock(
  "src/services/medicaoInicial/solicitacaoMedicaoInicial.service",
  () => ({
    excluirOcorrenciasSolicitacaoMedicaoInicial: jest.fn(),
  }),
);

jest.mock("src/services/medicaoInicial/anexosOcorrencia.service", () => ({
  baixarAnexoOcorrencia: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  ...jest.requireActual("src/components/Shareable/Toast/dialogs"),
  toastError: jest.fn(),
}));

const buscarOcorrenciasDiretorMock = buscarOcorrenciasDiretor as jest.Mock;
const excluirOcorrenciasMock =
  excluirOcorrenciasSolicitacaoMedicaoInicial as jest.Mock;

const escolaSimples = {
  uuid: "53d62b6b-3844-42f1-b72d-564eaa089a01",
  nome: "EMEF Teste",
  codigo_eol: "000546",
  lote: {
    uuid: "1ad35cc6-24b4-4c8d-9eaf-67323bb7c902",
    nome: "Lote 1",
    contratos_do_lote: [
      {
        uuid: "a4f681c2-8a12-49a5-9556-16186c807903",
        encerrado: false,
        edital: "5376ef75-75ba-4f99-9fd6-3450fe3eb904",
      },
    ],
  },
} as any;

const BlocoComModo = (props: React.ComponentProps<typeof BlocoOcorrencias>) => {
  const [modoOcorrencias, setModoOcorrencias] = useState<"anexos" | "registro">(
    "anexos",
  );

  return (
    <BlocoOcorrencias
      {...props}
      modoOcorrencias={modoOcorrencias}
      setModoOcorrencias={setModoOcorrencias}
    />
  );
};

const selecionarRegistro = () => {
  fireEvent.click(screen.getByRole("radio", { name: "Registro" }));
};

const renderizar = (comOcorrencias: string) => {
  const setComOcorrencias = jest.fn();
  const setErrosAoSalvar = jest.fn();

  render(
    <MemoryRouter>
      <BlocoComModo
        comOcorrencias={comOcorrencias}
        setComOcorrencias={setComOcorrencias}
        errosAoSalvar={[]}
        setErrosAoSalvar={setErrosAoSalvar}
        ano="2026"
        mes="09"
        escolaSimples={escolaSimples}
        logsOcorrencia={[]}
        arquivos={[]}
        setArquivos={jest.fn()}
        statusSolicitacao="MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE"
        solicitacaoMedicaoInicialUuid="5ec9304b-544e-4c71-8cd2-2558b479a905"
      />
    </MemoryRouter>,
  );

  return { setComOcorrencias, setErrosAoSalvar };
};

const clicarSemOcorrencias = () => {
  fireEvent.click(
    screen.getByRole("radio", {
      name: "Serviço prestado sem ocorrências",
    }),
  );
};

describe("BlocoOcorrencias", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 0 },
    });
    excluirOcorrenciasMock.mockResolvedValue({ status: 204 });
  });

  describe("modos em homologação", () => {
    it("mostra apenas o botão do modo selecionado", async () => {
      renderizar("true");

      expect(screen.getByRole("radio", { name: "Anexos" })).toBeChecked();
      expect(
        screen.getByRole("button", { name: "Anexar arquivos" }),
      ).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Registrar Ocorrências" }),
      ).not.toBeInTheDocument();

      selecionarRegistro();

      expect(
        await screen.findByRole("button", { name: "Registrar Ocorrências" }),
      ).toBeEnabled();
      expect(
        screen.queryByRole("button", { name: "Anexar arquivos" }),
      ).not.toBeInTheDocument();
    });

    it.each([
      ["sem avaliação", ""],
      ["com serviço sem ocorrências", "false"],
    ])("desabilita as ações %s", async (_, avaliacao) => {
      renderizar(avaliacao);

      expect(
        screen.getByRole("button", { name: "Anexar arquivos" }),
      ).toBeDisabled();
      selecionarRegistro();
      expect(
        await screen.findByRole("button", { name: "Registrar Ocorrências" }),
      ).toBeDisabled();
    });
  });

  describe("pendências dos anexos", () => {
    const erroPdf = {
      periodo_escolar: "OCORRENCIAS",
      erro: "Falta anexar o arquivo em PDF",
    };
    const erroExcel = {
      periodo_escolar: "OCORRENCIAS",
      erro: "Falta anexar o arquivo em Excel",
    };

    const renderizarPendencias = () => {
      const BlocoComPendencias = () => {
        const [arquivos, setArquivos] = useState<ArquivoFormInterface[]>([]);
        const [erros, setErros] = useState([erroPdf, erroExcel]);

        return (
          <BlocoOcorrencias
            comOcorrencias="true"
            setComOcorrencias={jest.fn()}
            errosAoSalvar={erros}
            setErrosAoSalvar={setErros}
            ano="2026"
            mes="09"
            escolaSimples={escolaSimples}
            logsOcorrencia={[]}
            arquivos={arquivos}
            setArquivos={setArquivos}
            statusSolicitacao="MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE"
            solicitacaoMedicaoInicialUuid="5ec9304b-544e-4c71-8cd2-2558b479a905"
          />
        );
      };

      return render(
        <MemoryRouter>
          <BlocoComPendencias />
        </MemoryRouter>,
      );
    };

    const anexarArquivo = (arquivo: File) => {
      fireEvent.change(
        screen.getByTestId("input-anexar-arquivos-ocorrencias"),
        { target: { files: [arquivo] } },
      );
    };

    const criarPdf = () =>
      new File(["%PDF-1.4\n%%EOF"], "ocorrencias.pdf", {
        type: "application/pdf",
      });

    it("exibe as duas pendências e destaca o bloco quando faltam os anexos", async () => {
      const { container } = renderizarPendencias();

      await waitFor(() => {
        expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
      });

      expect(screen.getByText(erroPdf.erro)).toBeInTheDocument();
      expect(screen.getByText(erroExcel.erro)).toBeInTheDocument();
      expect(container.querySelector(".bloco-ocorrencias .box")).toHaveClass(
        "border-danger",
      );
    });

    it("remove somente a pendência do PDF ao anexar um PDF", async () => {
      const { container } = renderizarPendencias();

      anexarArquivo(criarPdf());

      await waitFor(() => {
        expect(screen.queryByText(erroPdf.erro)).not.toBeInTheDocument();
      });

      expect(screen.getByText(erroExcel.erro)).toBeInTheDocument();
      expect(screen.getByText("ocorrencias.pdf")).toBeInTheDocument();
      expect(container.querySelector(".bloco-ocorrencias .box")).toHaveClass(
        "border-danger",
      );
    });

    it.each([
      ["xls", "application/vnd.ms-excel"],
      [
        "xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      ],
      ["xlsm", "application/vnd.ms-excel.sheet.macroEnabled.12"],
    ])(
      "remove somente a pendência do Excel ao anexar um arquivo %s",
      async (extensao, tipo) => {
        const { container } = renderizarPendencias();
        const nome = `ocorrencias.${extensao}`;
        const arquivo = new File(["Planilha de teste"], nome, { type: tipo });

        anexarArquivo(arquivo);

        await waitFor(() => {
          expect(screen.queryByText(erroExcel.erro)).not.toBeInTheDocument();
        });

        expect(screen.getByText(erroPdf.erro)).toBeInTheDocument();
        expect(screen.getByText(nome)).toBeInTheDocument();
        expect(container.querySelector(".bloco-ocorrencias .box")).toHaveClass(
          "border-danger",
        );
      },
    );

    it("preserva o PDF e remove a última pendência ao incluir o Excel", async () => {
      const { container } = renderizarPendencias();

      anexarArquivo(criarPdf());
      await screen.findByText("ocorrencias.pdf");
      expect(screen.getByText(erroExcel.erro)).toBeInTheDocument();

      anexarArquivo(
        new File(["Planilha de teste"], "ocorrencias.xlsx", {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );

      await waitFor(() => {
        expect(screen.queryByText(erroPdf.erro)).not.toBeInTheDocument();
        expect(screen.queryByText(erroExcel.erro)).not.toBeInTheDocument();
      });

      expect(screen.getByText("ocorrencias.pdf")).toBeInTheDocument();
      expect(screen.getByText("ocorrencias.xlsx")).toBeInTheDocument();
      expect(
        container.querySelector(".bloco-ocorrencias .box"),
      ).not.toHaveClass("border-danger");
    });
  });

  describe("bloqueio após o envio", () => {
    const anexosSalvos = [
      {
        nome: "ocorrencias.pdf",
        arquivo_url: "http://localhost:8000/media/ocorrencias.pdf",
      },
      {
        nome: "ocorrencias.xlsx",
        arquivo_url: "http://localhost:8000/media/ocorrencias.xlsx",
      },
    ];

    const renderizarBloqueio = (
      statusSolicitacao: string,
      arquivos: ArquivoFormInterface[] = [],
    ) => {
      const propriedades = {
        comOcorrencias: "true",
        setComOcorrencias: jest.fn(),
        errosAoSalvar: [],
        setErrosAoSalvar: jest.fn(),
        ano: "2026",
        mes: "09",
        escolaSimples,
        logsOcorrencia:
          statusSolicitacao === "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE"
            ? []
            : [{ anexos: anexosSalvos }],
        arquivos,
        setArquivos: jest.fn(),
        statusSolicitacao,
        solicitacaoMedicaoInicialUuid: "5ec9304b-544e-4c71-8cd2-2558b479a905",
      };

      const resultado = render(
        <MemoryRouter>
          <BlocoOcorrencias {...propriedades} />
        </MemoryRouter>,
      );

      return { ...resultado, propriedades };
    };

    it.each([
      "MEDICAO_ENVIADA_PELA_UE",
      "MEDICAO_CORRIGIDA_PELA_UE",
      "MEDICAO_CORRIGIDA_PARA_CODAE",
    ])("desabilita a avaliação e os botões no status %s", async (status) => {
      renderizarBloqueio(status);

      await waitFor(() => {
        expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
      });

      expect(
        screen.getByRole("radio", { name: "Com ocorrências" }),
      ).toBeChecked();
      expect(
        screen.getByRole("radio", { name: "Com ocorrências" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("radio", {
          name: "Serviço prestado sem ocorrências",
        }),
      ).toBeDisabled();
      expect(
        screen.queryByRole("button", { name: "Registrar Ocorrências" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Anexar arquivos" }),
      ).toBeDisabled();
      expect(
        screen.getByTestId("input-anexar-arquivos-ocorrencias"),
      ).toBeDisabled();
    });

    it("mantém os anexos salvos para consulta sem mostrar a exclusão", async () => {
      renderizarBloqueio("MEDICAO_ENVIADA_PELA_UE");

      expect(
        await screen.findByRole("button", {
          name: "Abrir anexo ocorrencias.pdf",
        }),
      ).toBeVisible();
      expect(
        screen.getByRole("button", {
          name: "Abrir anexo ocorrencias.xlsx",
        }),
      ).toBeVisible();
      expect(
        screen.queryByRole("button", { name: /Remover anexo/ }),
      ).not.toBeInTheDocument();
      expect(screen.queryByTestId("delete-file-0")).not.toBeInTheDocument();
      expect(screen.queryByTestId("delete-file-1")).not.toBeInTheDocument();
    });

    it("bloqueia a edição e remove o X ao mudar de preenchimento para enviada", async () => {
      const arquivos: ArquivoFormInterface[] = [
        {
          nome: "ocorrencias.pdf",
          base64: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0Y=",
        },
      ];
      const { rerender, propriedades } = renderizarBloqueio(
        "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE",
        arquivos,
      );

      await waitFor(() => {
        expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
      });

      expect(
        screen.getByRole("button", { name: "Anexar arquivos" }),
      ).toBeEnabled();
      expect(
        screen.getByRole("button", { name: "Remover anexo ocorrencias.pdf" }),
      ).toBeVisible();

      rerender(
        <MemoryRouter>
          <BlocoOcorrencias
            {...propriedades}
            statusSolicitacao="MEDICAO_ENVIADA_PELA_UE"
            logsOcorrencia={[{ anexos: anexosSalvos }]}
          />
        </MemoryRouter>,
      );

      expect(
        screen.getByRole("button", { name: "Anexar arquivos" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("radio", { name: "Com ocorrências" }),
      ).toBeDisabled();
      expect(
        screen.queryByRole("button", { name: /Remover anexo/ }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Abrir anexo ocorrencias.pdf" }),
      ).toBeVisible();
      expect(
        screen.getByRole("button", { name: "Abrir anexo ocorrencias.xlsx" }),
      ).toBeVisible();
      expect(propriedades.setArquivos).not.toHaveBeenCalled();
    });
  });

  describe("consulta dos anexos do histórico", () => {
    it.each([false, true])(
      "consulta os anexos mais recentes com evento posterior vazio: %s",
      async (possuiEventoSemAnexos) => {
        const anexosAnteriores = [
          {
            nome: "anterior.pdf",
            arquivo_url: "http://localhost:8000/media/anterior.pdf",
          },
          {
            nome: "anterior.xlsx",
            arquivo_url: "http://localhost:8000/media/anterior.xlsx",
          },
        ];
        const anexosAtuais = [
          {
            nome: "atual.pdf",
            arquivo_url: "http://localhost:8000/media/atual.pdf",
          },
          {
            nome: "atual.xlsx",
            arquivo_url: "http://localhost:8000/media/atual.xlsx",
          },
        ];
        const logs = [{ anexos: anexosAnteriores }, { anexos: anexosAtuais }];

        if (possuiEventoSemAnexos) {
          logs.push({ anexos: [] });
        }

        render(
          <MemoryRouter>
            <BlocoOcorrencias
              comOcorrencias="true"
              setComOcorrencias={jest.fn()}
              errosAoSalvar={[]}
              setErrosAoSalvar={jest.fn()}
              ano="2026"
              mes="09"
              escolaSimples={escolaSimples}
              logsOcorrencia={logs}
              arquivos={[]}
              setArquivos={jest.fn()}
              statusSolicitacao="MEDICAO_CORRIGIDA_PELA_UE"
              solicitacaoMedicaoInicialUuid="5ec9304b-544e-4c71-8cd2-2558b479a905"
            />
          </MemoryRouter>,
        );

        const botaoPdf = await screen.findByRole("button", {
          name: "Abrir anexo atual.pdf",
        });
        const botaoExcel = screen.getByRole("button", {
          name: "Abrir anexo atual.xlsx",
        });

        expect(botaoPdf).toBeVisible();
        expect(botaoExcel).toBeVisible();
        expect(screen.queryByText("anterior.pdf")).not.toBeInTheDocument();
        expect(screen.queryByText("anterior.xlsx")).not.toBeInTheDocument();

        fireEvent.click(botaoPdf);
        fireEvent.click(botaoExcel);

        await waitFor(() => {
          expect(baixarAnexoOcorrencia).toHaveBeenCalledTimes(2);
        });

        expect(baixarAnexoOcorrencia).toHaveBeenNthCalledWith(1, {
          nome: "atual.pdf",
          arquivo: anexosAtuais[0].arquivo_url,
          base64: "",
        });
        expect(baixarAnexoOcorrencia).toHaveBeenNthCalledWith(2, {
          nome: "atual.xlsx",
          arquivo: anexosAtuais[1].arquivo_url,
          base64: "",
        });
      },
    );
  });

  describe("falha no download dos anexos", () => {
    it.each(["pdf", "xlsx"])(
      "informa o erro ao falhar o download do arquivo %s",
      async (extensao) => {
        const baixarAnexoMock = baixarAnexoOcorrencia as jest.Mock;
        baixarAnexoMock.mockRejectedValueOnce(new Error("Falha no download"));
        const anexos = [
          {
            nome: "ocorrencias.pdf",
            arquivo_url: "http://localhost:8000/media/ocorrencias.pdf",
          },
          {
            nome: "ocorrencias.xlsx",
            arquivo_url: "http://localhost:8000/media/ocorrencias.xlsx",
          },
        ];

        render(
          <MemoryRouter>
            <BlocoOcorrencias
              comOcorrencias="true"
              setComOcorrencias={jest.fn()}
              errosAoSalvar={[]}
              setErrosAoSalvar={jest.fn()}
              ano="2026"
              mes="09"
              escolaSimples={escolaSimples}
              logsOcorrencia={[{ anexos }]}
              arquivos={[]}
              setArquivos={jest.fn()}
              statusSolicitacao="MEDICAO_ENVIADA_PELA_UE"
              solicitacaoMedicaoInicialUuid="5ec9304b-544e-4c71-8cd2-2558b479a905"
            />
          </MemoryRouter>,
        );

        const nome = `ocorrencias.${extensao}`;
        const botao = await screen.findByRole("button", {
          name: `Abrir anexo ${nome}`,
        });
        fireEvent.click(botao);

        await waitFor(() => {
          expect(toastError).toHaveBeenCalledWith(
            "Não foi possível baixar o arquivo. Tente novamente.",
          );
        });

        expect(baixarAnexoMock).toHaveBeenCalledTimes(1);
        expect(baixarAnexoMock).toHaveBeenCalledWith({
          nome,
          arquivo: `http://localhost:8000/media/${nome}`,
          base64: "",
        });
        expect(botao).toBeVisible();
      },
    );
  });

  it("seleciona 'Com ocorrências' quando com_ocorrencias é true", () => {
    renderizar("true");

    expect(
      screen.getByRole("radio", { name: "Com ocorrências" }),
    ).toBeChecked();
    expect(
      screen.getByRole("radio", {
        name: "Serviço prestado sem ocorrências",
      }),
    ).not.toBeChecked();
  });

  it("não seleciona nenhuma opção quando com_ocorrencias é false", () => {
    renderizar("");

    expect(
      screen.getByRole("radio", { name: "Com ocorrências" }),
    ).not.toBeChecked();
    expect(
      screen.getByRole("radio", {
        name: "Serviço prestado sem ocorrências",
      }),
    ).not.toBeChecked();
  });

  it("atualiza a seleção ao escolher 'Serviço prestado sem ocorrências'", async () => {
    const { setComOcorrencias } = renderizar("");

    await waitFor(() => {
      expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
      expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledWith({
        solicitacao_medicao_inicial: "5ec9304b-544e-4c71-8cd2-2558b479a905",
        page: 1,
        page_size: 1,
      });
    });

    clicarSemOcorrencias();

    expect(setComOcorrencias).toHaveBeenCalledWith("false");
    expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
  });

  it("mostra Registrar Ocorrências quando não há registros", async () => {
    renderizar("true");
    selecionarRegistro();

    await waitFor(() => {
      expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
      expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledWith({
        solicitacao_medicao_inicial: "5ec9304b-544e-4c71-8cd2-2558b479a905",
        page: 1,
        page_size: 1,
      });
    });

    expect(
      screen.getByRole("button", { name: "Registrar Ocorrências" }),
    ).toBeEnabled();
    expect(
      screen.queryByRole("button", {
        name: "Visualizar/ Registrar Ocorrências",
      }),
    ).not.toBeInTheDocument();
    expect(excluirOcorrenciasMock).not.toHaveBeenCalled();
  });

  it("mostra Visualizar/ Registrar Ocorrências quando há registros", async () => {
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 1 },
    });
    renderizar("true");
    selecionarRegistro();

    const botao = await screen.findByRole("button", {
      name: "Visualizar/ Registrar Ocorrências",
    });

    expect(botao).toBeEnabled();
    expect(
      screen.queryByRole("button", { name: "Registrar Ocorrências" }),
    ).not.toBeInTheDocument();
    expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(1);
    expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledWith({
      solicitacao_medicao_inicial: "5ec9304b-544e-4c71-8cd2-2558b479a905",
      page: 1,
      page_size: 1,
    });
    expect(excluirOcorrenciasMock).not.toHaveBeenCalled();
  });

  it("atualiza o texto ao trocar de medição", async () => {
    const primeiraMedicao = "5ec9304b-544e-4c71-8cd2-2558b479a905";
    const segundaMedicao = "f154a6ad-37e9-49b5-82cf-b51af1135e06";
    buscarOcorrenciasDiretorMock.mockResolvedValueOnce({
      status: 200,
      data: { count: 1 },
    });
    const propriedades = {
      comOcorrencias: "true",
      setComOcorrencias: jest.fn(),
      errosAoSalvar: [],
      setErrosAoSalvar: jest.fn(),
      ano: "2026",
      escolaSimples,
      logsOcorrencia: [],
      arquivos: [],
      setArquivos: jest.fn(),
      statusSolicitacao: "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE",
      modoOcorrencias: "registro" as const,
    };
    const { rerender } = render(
      <MemoryRouter>
        <BlocoOcorrencias
          {...propriedades}
          mes="09"
          solicitacaoMedicaoInicialUuid={primeiraMedicao}
        />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("button", {
        name: "Visualizar/ Registrar Ocorrências",
      }),
    ).toBeEnabled();

    rerender(
      <MemoryRouter>
        <BlocoOcorrencias
          {...propriedades}
          mes="10"
          solicitacaoMedicaoInicialUuid={segundaMedicao}
        />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Registrar Ocorrências" }),
      ).toBeEnabled();
    });
    expect(buscarOcorrenciasDiretorMock).toHaveBeenCalledTimes(2);
    expect(buscarOcorrenciasDiretorMock).toHaveBeenNthCalledWith(1, {
      solicitacao_medicao_inicial: primeiraMedicao,
      page: 1,
      page_size: 1,
    });
    expect(buscarOcorrenciasDiretorMock).toHaveBeenNthCalledWith(2, {
      solicitacao_medicao_inicial: segundaMedicao,
      page: 1,
      page_size: 1,
    });
    expect(
      screen.queryByRole("button", {
        name: "Visualizar/ Registrar Ocorrências",
      }),
    ).not.toBeInTheDocument();
    expect(excluirOcorrenciasMock).not.toHaveBeenCalled();
  });

  it("altera diretamente quando não há ocorrências registradas", async () => {
    const { setComOcorrencias } = renderizar("true");

    clicarSemOcorrencias();

    await waitFor(() => {
      expect(setComOcorrencias).toHaveBeenCalledWith("false");
    });
    expect(
      screen.queryByText("Alterar Avaliação do Serviço"),
    ).not.toBeInTheDocument();
  });

  it("abre o modal e só altera após confirmar quando há ocorrências", async () => {
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 1 },
    });
    const { setComOcorrencias } = renderizar("true");

    clicarSemOcorrencias();

    expect(
      await screen.findByText("Alterar Avaliação do Serviço"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Deseja alterar a avaliação do serviço/),
    ).toBeInTheDocument();
    expect(setComOcorrencias).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Sim" }));

    await waitFor(() => {
      expect(excluirOcorrenciasMock).toHaveBeenCalledWith(
        "5ec9304b-544e-4c71-8cd2-2558b479a905",
      );
      expect(setComOcorrencias).toHaveBeenCalledWith("false");
    });
  });

  it("fecha o modal sem alterar ao clicar em 'Não'", async () => {
    buscarOcorrenciasDiretorMock.mockResolvedValue({
      status: 200,
      data: { count: 1 },
    });
    const { setComOcorrencias } = renderizar("true");

    clicarSemOcorrencias();
    await screen.findByText("Alterar Avaliação do Serviço");

    fireEvent.click(screen.getByRole("button", { name: "Não" }));

    await waitFor(() => {
      expect(
        screen.queryByText("Alterar Avaliação do Serviço"),
      ).not.toBeInTheDocument();
    });
    expect(setComOcorrencias).not.toHaveBeenCalled();
    expect(excluirOcorrenciasMock).not.toHaveBeenCalled();
  });

  describe("editalUuid ao registrar ocorrências", () => {
    const EDITAL_LOTE = "5376ef75-75ba-4f99-9fd6-3450fe3eb904";
    const EDITAL_EMPRESA_ANTERIOR = "0d8c6f6e-4c1a-4b4f-9a35-7b1f1c2d3e4f";

    const renderizarComEdital = (editalMedicaoUuid?: string | null) =>
      render(
        <MemoryRouter>
          <BlocoOcorrencias
            modoOcorrencias="registro"
            comOcorrencias="true"
            setComOcorrencias={jest.fn()}
            errosAoSalvar={[]}
            setErrosAoSalvar={jest.fn()}
            ano="2026"
            mes="10"
            escolaSimples={escolaSimples}
            logsOcorrencia={[]}
            arquivos={[]}
            setArquivos={jest.fn()}
            statusSolicitacao="MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE"
            solicitacaoMedicaoInicialUuid="5ec9304b-544e-4c71-8cd2-2558b479a905"
            editalMedicaoUuid={editalMedicaoUuid}
          />
        </MemoryRouter>,
      );

    const editalEnviado = () =>
      new URLSearchParams(mockNavigate.mock.calls[0][0].search).get(
        "editalUuid",
      );

    const clicarRegistrar = async () => {
      fireEvent.click(
        await screen.findByRole("button", { name: "Registrar Ocorrências" }),
      );
    };

    it("usa o edital da empresa da medição dividida (e não o do lote)", async () => {
      renderizarComEdital(EDITAL_EMPRESA_ANTERIOR);

      await clicarRegistrar();

      expect(editalEnviado()).toBe(EDITAL_EMPRESA_ANTERIOR);
    });

    it("mantém o edital do contrato não encerrado do lote quando não informado", async () => {
      renderizarComEdital(undefined);

      await clicarRegistrar();

      expect(editalEnviado()).toBe(EDITAL_LOTE);
    });
  });
});
