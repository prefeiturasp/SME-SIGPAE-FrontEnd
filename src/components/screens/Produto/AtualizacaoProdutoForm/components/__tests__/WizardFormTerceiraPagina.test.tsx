import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { ToastContainer } from "react-toastify";
import arrayMutators from "final-form-arrays";
import { Form } from "react-final-form";
import { MemoryRouter } from "react-router-dom";
import WizardFormTerceiraPagina from "src/components/screens/Produto/AtualizacaoProdutoForm/components/WizardFormTerceiraPagina.jsx";
import {
  alteracaoProdutoHomologado,
  updateProduto,
} from "src/services/produto.service";

jest.mock("src/services/produto.service", () => ({
  alteracaoProdutoHomologado: jest.fn(),
  updateProduto: jest.fn(),
  getUnidadesDeMedidaProduto: jest.fn().mockResolvedValue({
    data: { results: [] },
  }),
  getEmbalagensProduto: jest.fn().mockResolvedValue({
    data: { results: [] },
  }),
  excluirImagemDoProduto: jest.fn(),
}));

describe("WizardFormTerceiraPagina – proteção contra cliques múltiplos", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    updateProduto.mockResolvedValue({ status: 200 });
    alteracaoProdutoHomologado.mockResolvedValue({ status: 200 });
  });

  const getComponentInstance = (element: any): any => {
    for (const key in element) {
      if (
        key.startsWith("__reactFiber$") ||
        key.startsWith("__reactInternalInstance$")
      ) {
        let node = element[key].return;
        while (node) {
          if (node.stateNode && node.stateNode.setState) {
            return node.stateNode;
          }
          node = node.return;
        }
      }
    }
    throw new Error("Não foi possível acessar a instância do componente");
  };

  const setup = () => {
    const defaultProps = {
      homologacao: { esta_homologado: false, uuid: "h123", status: "OK" },
      produto: {
        uuid: "p123",
        numero_registro: "",
        tipo: "",
        imagens: [],
        especificacoes: [],
        prazo_validade: "",
        info_armazenamento: "",
        outras_informacoes: "",
        homologacao: { status: "OK" },
      },
      valuesForm: {
        uuid: "p123",
        numero_registro: "",
        tipo: "",
        especificacoes: [],
        prazo_validade: "10 dias",
        info_armazenamento: "Armazenar em local seco",
        outras_informacoes: "",
        anexos: [],
      },
      valoresSegundoForm: { informacoes_nutricionais: {} },
      valoresterceiroForm: {
        numero_registro: "",
        tipo: "",
        especificacoes: [],
        prazo_validade: "",
        info_armazenamento: "",
        outras_informacoes: "",
      },
      terceiroStep: false,
      change: jest.fn(),
      handleSubmit: (cb) => (e) => {
        e.preventDefault();
        cb();
      },
      previousPage: jest.fn(),
      passouTerceiroStep: jest.fn(),
      setFiles: jest.fn(),
      removeFile: jest.fn(),
      showModal: jest.fn(),
      navigate: jest.fn(),
      pristine: false,
      submitting: false,
    };

    const paginaRef = React.createRef<any>();
    return render(
      <MemoryRouter
        future={{
          v7_startTransition: true,
          v7_relativeSplatPath: true,
        }}
      >
        <Form
          mutators={{ ...arrayMutators }}
          initialValues={defaultProps.valuesForm}
          onSubmit={(values) => paginaRef.current?.onSubmit(values)}
          render={({ handleSubmit, form }) => (
            <WizardFormTerceiraPagina
              {...defaultProps}
              innerRef={paginaRef}
              handleSubmit={handleSubmit}
              change={form.change}
              pristine={false}
              submitting={false}
            />
          )}
        />
        <ToastContainer />
      </MemoryRouter>,
    );
  };

  test("nao deve permitir multiplas requisiçoes ao clicar varias vezes", async () => {
    setup();
    fireEvent.change(
      screen.getByPlaceholderText(/Digite o prazo da validade/i),
      {
        target: { value: "10 dias" },
      },
    );
    fireEvent.click(screen.getByText("Enviar"));
    expect(await screen.findByText(/Deseja continuar?/i)).toBeInTheDocument();

    const botaoSim = screen.getByText("Sim");

    fireEvent.click(botaoSim);
    fireEvent.click(botaoSim);
    fireEvent.click(botaoSim);

    await waitFor(() => {
      expect(updateProduto).toHaveBeenCalledTimes(1);
    });
  });

  test("deve normalizar volume com virgula antes de enviar para API", async () => {
    const { container } = setup();
    const instance = getComponentInstance(container.firstChild);

    await instance.enviaDados({
      numero_registro: "123",
      tipo: "tipo",
      especificacoes: [
        {
          volume: "2,5",
          unidade_de_medida: "u1",
          embalagem_produto: "e1",
        },
      ],
      prazo_validade: "10 dias",
      info_armazenamento: "Local seco",
      outras_informacoes: "",
      anexos: [],
      eh_para_alunos_com_dieta: "0",
      tem_aditivos_alergenicos: "0",
      aditivos: "",
    });

    expect(updateProduto).toHaveBeenCalledTimes(1);
    expect(updateProduto).toHaveBeenCalledWith(
      expect.objectContaining({
        especificacoes: [
          expect.objectContaining({
            volume: 2.5,
          }),
        ],
      }),
      "h123",
    );
  });
});
