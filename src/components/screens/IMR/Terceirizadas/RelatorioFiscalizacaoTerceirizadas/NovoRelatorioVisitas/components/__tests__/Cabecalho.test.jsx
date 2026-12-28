import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AutoCompleteField from "src/components/Shareable/AutoCompleteField";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { InputText } from "src/components/Shareable/Input/InputText";
import { getDiretoriaregionalSimplissima } from "src/services/diretoriaRegional.service";
import {
  getEscolaSimples,
  getEscolasTercTotal,
  getQuantidadeAlunosMatriculadosPorData,
} from "src/services/escola.service";
import {
  buscarMaiorFrequenciaMedicao,
  exportarPDFRelatorioFiscalizacao,
  getPeriodosVisita,
} from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import { Cabecalho } from "../Cabecalho";

jest.mock("antd", () => ({
  Spin: ({ children }) => <>{children}</>,
}));

jest.mock("react-final-form", () => ({
  Field: ({ component: Componente, ...props }) => {
    const [valor, setValor] = require("react").useState("");
    if (props.name === "maior_frequencia_no_periodo") {
      return (
        <Componente
          {...props}
          input={{
            value: valor,
            onChange: (evento) => setValor(evento.target.value),
          }}
        />
      );
    }
    if (Componente === "input") {
      const propriedadesCampo = { ...props };
      delete propriedadesCampo.validate;

      return <input {...propriedadesCampo} aria-label={props.id} />;
    }

    return <Componente {...props} />;
  },
}));

jest.mock("src/components/Shareable/Select", () =>
  jest.fn(({ label, onChangeEffect, options = [] }) => (
    <label>
      {label}
      <select
        aria-label={label}
        onChange={(evento) => onChangeEffect?.(evento)}
      >
        {options.map((opcao) => (
          <option key={opcao.uuid} value={opcao.uuid}>
            {opcao.nome}
          </option>
        ))}
      </select>
    </label>
  )),
);

jest.mock("src/components/Shareable/AutoCompleteField", () =>
  jest.fn(({ inputOnChange, label, options = [] }) => (
    <div>
      <label>
        {label}
        <input
          aria-label={label}
          onChange={(evento) => inputOnChange(evento.target.value)}
        />
      </label>
      <div>{options.map((opcao) => opcao.label).join("|")}</div>
    </div>
  )),
);

jest.mock("src/components/Shareable/DatePicker", () => ({
  InputComData: ({ inputOnChange, label }) => (
    <label>
      {label}
      <input
        aria-label={label}
        onChange={(evento) => inputOnChange(evento.target.value)}
      />
    </label>
  ),
}));

jest.mock("src/components/Shareable/Input/InputText", () => ({
  InputText: jest.fn((propriedades) =>
    propriedades.name === "maior_frequencia_no_periodo" ? (
      <input
        aria-label={propriedades.label}
        type="number"
        disabled={propriedades.disabled}
        value={propriedades.input?.value || ""}
        onChange={propriedades.input?.onChange}
      />
    ) : null,
  ),
}));

jest.mock("src/components/Shareable/Botao", () => ({
  Botao: ({ onClick, texto, dataTestId, disabled }) => (
    <button
      aria-label={texto || "Exportar relatório em PDF"}
      data-testid={dataTestId}
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      {texto}
    </button>
  ),
}));

jest.mock("src/components/Shareable/ModalSolicitacaoDownload", () =>
  jest.fn(({ show }) =>
    show ? <div>Solicitação enviada para a Central de Downloads</div> : null,
  ),
);

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
}));

jest.mock("src/helpers/utilities", () => ({
  composeValidators:
    (...validadores) =>
    (valor, ...args) =>
      validadores.reduce(
        (erro, validar) => erro || validar(valor, ...args),
        undefined,
      ),
  converterDDMMYYYYparaYYYYMMDD: jest.fn(() => "2026-08-20"),
}));

jest.mock("src/services/diretoriaRegional.service", () => ({
  getDiretoriaregionalSimplissima: jest.fn(),
}));

jest.mock("src/services/escola.service", () => ({
  getEscolaSimples: jest.fn(),
  getEscolasTercTotal: jest.fn(),
  getQuantidadeAlunosMatriculadosPorData: jest.fn(),
}));

jest.mock("src/services/imr/relatorioFiscalizacaoTerceirizadas", () => ({
  buscarMaiorFrequenciaMedicao: jest.fn(),
  exportarPDFRelatorioFiscalizacao: jest.fn(),
  getPeriodosVisita: jest.fn(),
}));

const UUID_DRE = "ee0fb879-5225-46b8-a14e-2395873416db";
const UUID_ESCOLA = "28649d3e-b46c-45f3-a60f-87bd1968c26a";
const UUID_EDITAL = "62d4dc6a-c51f-47e8-a0fb-a9d5f9e97d36";
const UUID_PERIODO = "4ff87974-519d-4613-bf29-7d7440707444";
const UUID_RELATORIO = "c2092fe5-fc87-4480-9b97-f003809e1e36";

const escola = {
  codigo_eol: "123456",
  lote_obj: {
    contratos_do_lote: [
      { edital: "edital-encerrado", encerrado: true },
      { edital: UUID_EDITAL, encerrado: false },
    ],
    nome: "Lote 01",
  },
  nome: "EMEF Teste",
  terceirizada: "Empresa Terceirizada",
  uuid: UUID_ESCOLA,
};

const escolaFormatada = {
  edital: UUID_EDITAL,
  label: "123456 - EMEF Teste",
  lote_nome: "Lote 01",
  terceirizada: "Empresa Terceirizada",
  uuid: UUID_ESCOLA,
  value: "123456 - EMEF Teste",
};

const criarFormulario = (initialValues, values) => ({
  change: jest.fn(),
  getState: jest.fn(() => ({ initialValues, values })),
});

const renderizarComponente = ({
  form = criarFormulario(),
  escolaSelecionada = escolaFormatada,
  values = {
    acompanhou_visita: "nao",
    data: "20/08/2026",
    diretoria_regional: UUID_DRE,
    total_matriculados_por_data: 300,
  },
} = {}) => {
  const setEscolaSelecionada = jest.fn();
  const setTiposOcorrencia = jest.fn();
  const getTiposOcorrenciaPorEditalNutrisupervisaoAsync = jest
    .fn()
    .mockResolvedValue(undefined);

  render(
    <Cabecalho
      escolaSelecionada={escolaSelecionada}
      form={form}
      getTiposOcorrenciaPorEditalNutrisupervisaoAsync={
        getTiposOcorrenciaPorEditalNutrisupervisaoAsync
      }
      setEscolaSelecionada={setEscolaSelecionada}
      setTiposOcorrencia={setTiposOcorrencia}
      values={values}
    />,
  );

  return {
    form,
    getTiposOcorrenciaPorEditalNutrisupervisaoAsync,
    setEscolaSelecionada,
  };
};

describe("Cabecalho", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getDiretoriaregionalSimplissima.mockResolvedValue({
      data: { results: [{ nome: "DRE Teste", uuid: UUID_DRE }] },
      status: 200,
    });
    getPeriodosVisita.mockResolvedValue({
      data: { results: [{ nome: "Manhã", uuid: UUID_PERIODO }] },
      status: 200,
    });
    getEscolasTercTotal.mockResolvedValue({ data: [escola], status: 200 });
    getEscolaSimples.mockResolvedValue({
      data: {
        ...escola,
        quantidade_alunos: 300,
        tipo_unidade: { iniciais: "EMEF" },
      },
      status: 200,
    });
    getQuantidadeAlunosMatriculadosPorData.mockResolvedValue({
      data: 300,
      status: 200,
    });
    exportarPDFRelatorioFiscalizacao.mockResolvedValue({ status: 200 });
  });

  it("exibe Buscar Frequência no ambiente de testes", async () => {
    renderizarComponente();

    expect(
      await screen.findByTestId("botao-buscar-frequencia"),
    ).toHaveAttribute("aria-label", "Buscar Frequência");
  });

  it("valida a frequência em relação ao total de matriculados", async () => {
    renderizarComponente({
      values: { total_matriculados_por_data: 300 },
    });

    await waitFor(() => {
      expect(InputText).toHaveBeenCalled();
    });

    const campo = InputText.mock.calls
      .map(([propriedades]) => propriedades)
      .find(
        (propriedades) => propriedades.name === "maior_frequencia_no_periodo",
      );

    expect(
      campo.validate(176, { total_matriculados_por_data: 300 }),
    ).toBeUndefined();
    expect(
      campo.validate(300, { total_matriculados_por_data: 300 }),
    ).toBeUndefined();
    expect(campo.validate(301, { total_matriculados_por_data: 300 })).toBe(
      "Não pode ser maior que o Nº de matriculados",
    );
  });

  describe("busca da frequência", () => {
    it("permite editar manualmente a frequência", async () => {
      renderizarComponente({
        values: {
          escola: escolaFormatada.value,
          periodo_visita: UUID_PERIODO,
          total_matriculados_por_data: 300,
        },
      });

      const campo = await screen.findByRole("spinbutton", {
        name: "Maior Nº de Frequentes no Período",
      });
      expect(campo).toBeEnabled();
      fireEvent.change(campo, { target: { value: "150" } });
      expect(campo).toHaveValue(150);
    });

    it("limpa a frequência ao alterar a escola", async () => {
      const { form } = renderizarComponente();
      fireEvent.change(
        await screen.findByLabelText("Diretoria Regional de Educação"),
        {
          target: { value: UUID_DRE },
        },
      );
      await screen.findByText(escolaFormatada.label);
      fireEvent.change(screen.getByLabelText("Unidade Educacional"), {
        target: { value: escolaFormatada.value },
      });
      expect(form.change).toHaveBeenCalledWith(
        "maior_frequencia_no_periodo",
        undefined,
      );
    });

    it.each(["escola", "periodo_visita"])(
      "ignora a resposta quando %s muda durante a busca",
      async (campo) => {
        const values = {
          escola: escolaFormatada.value,
          periodo_visita: UUID_PERIODO,
        };
        const form = criarFormulario(undefined, values);
        let resolverBusca;
        buscarMaiorFrequenciaMedicao.mockReturnValueOnce(
          new Promise((resolve) => {
            resolverBusca = resolve;
          }),
        );
        renderizarComponente({ form, values });
        const botao = await screen.findByTestId("botao-buscar-frequencia");
        await waitFor(() => expect(botao).toBeEnabled());
        fireEvent.click(botao);

        values[campo] = "alterado";
        resolverBusca({
          status: 200,
          data: { maior_frequencia_no_periodo: 176 },
        });

        await waitFor(() => expect(botao).toBeEnabled());
        expect(form.change).not.toHaveBeenCalledWith(
          "maior_frequencia_no_periodo",
          176,
        );
      },
    );

    it.each([
      [
        "sem medição aprovada",
        {
          status: 200,
          data: {
            maior_frequencia_no_periodo: null,
            mensagem:
              "Não foi localizada Medição Inicial aprovada pela CODAE para esta Unidade Educacional.",
          },
        },
        "informativa",
      ],
      ["com erro na consulta", { status: 500 }, "erro"],
    ])(
      "exibe mensagem %s e mantém o preenchimento manual",
      async (_, resposta, tipo) => {
        const values = {
          escola: escolaFormatada.value,
          periodo_visita: UUID_PERIODO,
        };
        const form = criarFormulario(undefined, values);
        buscarMaiorFrequenciaMedicao.mockResolvedValue(resposta);
        renderizarComponente({ form, values });

        const botao = await screen.findByTestId("botao-buscar-frequencia");
        await waitFor(() => expect(botao).toBeEnabled());
        fireEvent.click(botao);

        await waitFor(() => {
          if (tipo === "informativa") {
            expect(toastSuccess).toHaveBeenCalledWith(resposta.data.mensagem);
          } else {
            expect(toastError).toHaveBeenCalledWith(
              "Não foi possível buscar a frequência. Tente novamente.",
            );
          }
        });
        expect(form.change).not.toHaveBeenCalledWith(
          "maior_frequencia_no_periodo",
          expect.anything(),
        );
        await waitFor(() => expect(botao).toBeEnabled());
      },
    );

    it("mostra o carregamento e desabilita o botão durante a busca", async () => {
      const values = {
        escola: escolaFormatada.value,
        periodo_visita: UUID_PERIODO,
      };
      let resolverBusca;
      buscarMaiorFrequenciaMedicao.mockReturnValueOnce(
        new Promise((resolve) => {
          resolverBusca = resolve;
        }),
      );
      renderizarComponente({
        form: criarFormulario(undefined, values),
        values,
      });

      const botao = await screen.findByTestId("botao-buscar-frequencia");
      await waitFor(() => expect(botao).toBeEnabled());
      fireEvent.click(botao);

      expect(botao).toBeDisabled();
      expect(botao).toHaveTextContent("Buscando...");
      fireEvent.click(botao);
      expect(buscarMaiorFrequenciaMedicao).toHaveBeenCalledTimes(1);

      resolverBusca({
        status: 200,
        data: { maior_frequencia_no_periodo: 176 },
      });
      await waitFor(() => {
        expect(botao).toBeEnabled();
        expect(botao).toHaveTextContent("Buscar Frequência");
      });
    });

    it("consulta a escola selecionada e preenche a maior frequência", async () => {
      const values = {
        escola: escolaFormatada.value,
        periodo_visita: UUID_PERIODO,
      };
      const form = criarFormulario(undefined, values);
      buscarMaiorFrequenciaMedicao.mockResolvedValue({
        status: 200,
        data: { maior_frequencia_no_periodo: 176 },
      });
      renderizarComponente({ form, values });

      await waitFor(() =>
        expect(screen.getByTestId("botao-buscar-frequencia")).toBeEnabled(),
      );
      fireEvent.click(screen.getByTestId("botao-buscar-frequencia"));

      await waitFor(() =>
        expect(form.change).toHaveBeenCalledWith(
          "maior_frequencia_no_periodo",
          176,
        ),
      );
      expect(buscarMaiorFrequenciaMedicao).toHaveBeenCalledWith(UUID_ESCOLA);
    });

    it("atualiza a frequência ao buscar novamente", async () => {
      const values = {
        escola: escolaFormatada.value,
        periodo_visita: UUID_PERIODO,
      };
      const form = criarFormulario(undefined, values);
      buscarMaiorFrequenciaMedicao
        .mockResolvedValueOnce({
          status: 200,
          data: { maior_frequencia_no_periodo: 176 },
        })
        .mockResolvedValueOnce({
          status: 200,
          data: { maior_frequencia_no_periodo: 190 },
        });
      renderizarComponente({ form, values });

      await waitFor(() =>
        expect(screen.getByTestId("botao-buscar-frequencia")).toBeEnabled(),
      );
      fireEvent.click(screen.getByTestId("botao-buscar-frequencia"));
      await waitFor(() =>
        expect(form.change).toHaveBeenCalledWith(
          "maior_frequencia_no_periodo",
          176,
        ),
      );
      await waitFor(() =>
        expect(screen.getByTestId("botao-buscar-frequencia")).toBeEnabled(),
      );
      fireEvent.click(screen.getByTestId("botao-buscar-frequencia"));
      await waitFor(() =>
        expect(form.change).toHaveBeenCalledWith(
          "maior_frequencia_no_periodo",
          190,
        ),
      );
    });
  });

  describe("habilitação da busca de frequência", () => {
    it("habilita a busca após selecionar escola e período de visita", async () => {
      renderizarComponente({
        values: { escola: escolaFormatada.value, periodo_visita: UUID_PERIODO },
      });

      await waitFor(() =>
        expect(screen.getByTestId("botao-buscar-frequencia")).toBeEnabled(),
      );
    });

    it.each([
      ["sem escola", { periodo_visita: UUID_PERIODO }, null],
      ["sem período", { escola: escolaFormatada.value }, escolaFormatada],
    ])("desabilita a busca %s", async (_, values, escolaSelecionada) => {
      renderizarComponente({ values, escolaSelecionada });

      expect(
        await screen.findByTestId("botao-buscar-frequencia"),
      ).toBeDisabled();
    });

    it.each([
      ["CEMEI", 300],
      ["CEU CEMEI", 300],
      ["EMEBS", 300],
      ["CEU GESTÃO", 0],
    ])("desabilita a busca para %s", async (tipo, quantidadeAlunos) => {
      getEscolaSimples.mockResolvedValue({
        status: 200,
        data: {
          ...escola,
          quantidade_alunos: quantidadeAlunos,
          tipo_unidade: { iniciais: tipo },
        },
      });

      renderizarComponente({
        values: { escola: escolaFormatada.value, periodo_visita: UUID_PERIODO },
      });

      await waitFor(() =>
        expect(getEscolaSimples).toHaveBeenCalledWith(UUID_ESCOLA),
      );
      expect(
        await screen.findByTestId("botao-buscar-frequencia"),
      ).toBeDisabled();
    });
  });

  it("oculta Buscar Frequência em produção", async () => {
    let CabecalhoProducao;
    jest.doMock("src/constants/config", () => ({
      ...jest.requireActual("src/constants/config"),
      ENVIRONMENT: "production",
    }));
    jest.isolateModules(() => {
      jest.doMock("react", () => React);
      CabecalhoProducao = require("../Cabecalho").Cabecalho;
    });

    render(
      <CabecalhoProducao
        form={criarFormulario()}
        values={{}}
        setEscolaSelecionada={jest.fn()}
        setTiposOcorrencia={jest.fn()}
      />,
    );

    expect(
      await screen.findByText("Dados da Unidade Educacional"),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("botao-buscar-frequencia"),
    ).not.toBeInTheDocument();
    jest.dontMock("src/constants/config");
    jest.dontMock("react");
  });

  it("preenche os dados relacionados ao selecionar uma escola", async () => {
    const {
      form,
      getTiposOcorrenciaPorEditalNutrisupervisaoAsync,
      setEscolaSelecionada,
    } = renderizarComponente();

    fireEvent.change(
      await screen.findByLabelText("Diretoria Regional de Educação"),
      { target: { value: UUID_DRE } },
    );
    await screen.findByText(escolaFormatada.label);
    fireEvent.change(screen.getByLabelText("Unidade Educacional"), {
      target: { value: escolaFormatada.value },
    });

    await waitFor(() => {
      expect(setEscolaSelecionada).toHaveBeenCalledWith(escolaFormatada);
      expect(
        getTiposOcorrenciaPorEditalNutrisupervisaoAsync,
      ).toHaveBeenCalledWith(form, escolaFormatada);
      expect(getQuantidadeAlunosMatriculadosPorData).toHaveBeenCalledWith({
        data: "2026-08-20",
        escola_uuid: UUID_ESCOLA,
      });
    });
    expect(form.change).toHaveBeenCalledWith("lote", "Lote 01");
    expect(form.change).toHaveBeenCalledWith(
      "terceirizada",
      "Empresa Terceirizada",
    );
    expect(form.change).toHaveBeenCalledWith(
      "total_matriculados_por_data",
      300,
    );
  });

  it("limpa a escola selecionada quando o texto não corresponde a uma opção", async () => {
    const { setEscolaSelecionada } = renderizarComponente();

    fireEvent.change(
      await screen.findByLabelText("Diretoria Regional de Educação"),
      { target: { value: UUID_DRE } },
    );
    await screen.findByText(escolaFormatada.label);
    fireEvent.change(screen.getByLabelText("Unidade Educacional"), {
      target: { value: "Escola inexistente" },
    });

    expect(setEscolaSelecionada).toHaveBeenCalledWith(undefined);
  });

  it("filtra as escolas sem diferenciar letras maiúsculas e minúsculas", async () => {
    renderizarComponente();

    await screen.findByLabelText("Unidade Educacional");

    const ultimaChamada = AutoCompleteField.mock.calls.length - 1;
    const { filterOption } = AutoCompleteField.mock.calls[ultimaChamada][0];
    const opcao = { label: "123456 - EMEF Teste" };

    expect(filterOption("emef", opcao)).toBe(true);
    expect(filterOption("escola inexistente", opcao)).toBe(false);
  });

  it("restaura a escola dos valores iniciais durante a edição", async () => {
    const escolaInicial = {
      codigo_eol: escola.codigo_eol,
      lote: "Lote 01",
      nome: escola.nome,
      terceirizada: escola.terceirizada,
      uuid: UUID_ESCOLA,
    };
    const form = criarFormulario({ escola: escolaInicial });
    const {
      getTiposOcorrenciaPorEditalNutrisupervisaoAsync,
      setEscolaSelecionada,
    } = renderizarComponente({ form });

    await waitFor(() => {
      expect(form.change).toHaveBeenCalledWith("escola", "123456 - EMEF Teste");
      expect(setEscolaSelecionada).toHaveBeenCalledWith(escolaInicial);
      expect(
        getTiposOcorrenciaPorEditalNutrisupervisaoAsync,
      ).toHaveBeenCalledWith(form, escolaInicial);
    });
  });

  it("exporta o PDF de um relatório enviado", async () => {
    renderizarComponente({
      values: {
        acompanhou_visita: "nao",
        data: "20/08/2026",
        diretoria_regional: UUID_DRE,
        status: "ENVIADO_PARA_CODAE",
        total_matriculados_por_data: 300,
        uuid: UUID_RELATORIO,
      },
    });

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Exportar relatório em PDF",
      }),
    );

    await waitFor(() => {
      expect(exportarPDFRelatorioFiscalizacao).toHaveBeenCalledWith({
        uuid: UUID_RELATORIO,
      });
      expect(
        screen.getByText("Solicitação enviada para a Central de Downloads"),
      ).toBeInTheDocument();
    });
  });

  it("informa erro quando não consegue exportar o PDF", async () => {
    exportarPDFRelatorioFiscalizacao.mockResolvedValue({ status: 500 });
    renderizarComponente({
      values: {
        acompanhou_visita: "nao",
        status: "ENVIADO_PARA_CODAE",
        total_matriculados_por_data: 300,
        uuid: UUID_RELATORIO,
      },
    });

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Exportar relatório em PDF",
      }),
    );

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Erro ao baixar PDF. Tente novamente mais tarde",
      );
    });
  });

  it("apresenta erro quando não consegue carregar as DREs", async () => {
    getDiretoriaregionalSimplissima.mockResolvedValue({ status: 500 });

    renderizarComponente();

    expect(
      await screen.findByText(
        "Erro ao carregar DREs. Tente novamente mais tarde.",
      ),
    ).toBeInTheDocument();
  });

  it("apresenta erro quando não consegue carregar as escolas", async () => {
    getEscolasTercTotal.mockResolvedValue({ status: 500 });
    renderizarComponente();

    fireEvent.change(
      await screen.findByLabelText("Diretoria Regional de Educação"),
      { target: { value: UUID_DRE } },
    );

    expect(
      await screen.findByText(
        "Erro ao carregar escolas. Tente novamente mais tarde.",
      ),
    ).toBeInTheDocument();
  });

  it("apresenta erro quando não consegue carregar o total de matriculados", async () => {
    getQuantidadeAlunosMatriculadosPorData.mockResolvedValue({ status: 500 });
    renderizarComponente();

    fireEvent.change(await screen.findByLabelText("Data da Visita"), {
      target: { value: "21/08/2026" },
    });

    expect(
      await screen.findByText(
        "Erro ao carregar quantidade alunos matriculados por data. Tente novamente mais tarde.",
      ),
    ).toBeInTheDocument();
  });

  it("apresenta erro quando não consegue carregar os períodos", async () => {
    getPeriodosVisita.mockResolvedValue({ status: 500 });

    renderizarComponente();

    expect(
      await screen.findByText(
        "Erro ao carregar Períodos de Visita. Tente novamente mais tarde.",
      ),
    ).toBeInTheDocument();
  });
});
