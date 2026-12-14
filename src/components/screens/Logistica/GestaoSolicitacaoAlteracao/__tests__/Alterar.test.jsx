import "@testing-library/jest-dom";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { ToastContainer } from "react-toastify";
import mock from "src/services/_mock";
import Alterar from "../components/Alterar";
import { BOTAO_ACEITAR, BOTAO_NEGAR } from "../constans";

const solicitacao = {
  uuid: "uuid-solicitacao-1",
  numero_solicitacao: "ALT-00001",
};

const URL_ACEITA = `/solicitacao-de-alteracao-de-requisicao/${solicitacao.uuid}/dilog-aceita-alteracao/`;
const URL_NEGA = `/solicitacao-de-alteracao-de-requisicao/${solicitacao.uuid}/dilog-nega-alteracao/`;

describe("Alterar - Gestão de Solicitação de Alteração", () => {
  let mockUpdatePage;

  const setup = async (acao) => {
    await act(async () => {
      render(
        <>
          <Alterar
            solicitacao={solicitacao}
            updatePage={mockUpdatePage}
            acao={acao}
          />
          <ToastContainer />
        </>,
      );
    });
  };

  const abrirModal = (textoBotao) => {
    fireEvent.click(screen.getByText(textoBotao));
  };

  const preencherJustificativa = (texto) => {
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: texto },
    });
  };

  const enviarEConfirmar = async () => {
    fireEvent.click(screen.getByText("Enviar"));
    await waitFor(() =>
      expect(
        screen.getByText(/Deseja .* a solicitação de alteração\?/),
      ).toBeInTheDocument(),
    );
    fireEvent.click(screen.getByText("Sim"));
  };

  beforeEach(() => {
    mockUpdatePage = jest.fn();
    mock.resetHandlers();
    mock.resetHistory();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("Ação de aceitar", () => {
    it("deve renderizar o botão Aceitar e abrir o modal com os dados da solicitação", async () => {
      await setup(BOTAO_ACEITAR);

      abrirModal("Aceitar");

      expect(
        screen.getByText("Aceitar solicitação de alteração"),
      ).toBeInTheDocument();
      expect(
        screen.getByText(solicitacao.numero_solicitacao),
      ).toBeInTheDocument();
      expect(screen.getByText("Justificativa de aceite")).toBeInTheDocument();
    });

    it("não deve abrir a confirmação quando a justificativa não for preenchida", async () => {
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");

      fireEvent.click(screen.getByText("Enviar"));

      await waitFor(() =>
        expect(
          screen.queryByText("Deseja aceitar a solicitação de alteração?"),
        ).not.toBeInTheDocument(),
      );
    });

    it("deve aceitar a solicitação com sucesso", async () => {
      mock.onPatch(URL_ACEITA).reply(200, {});
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");
      preencherJustificativa("Justificativa do aceite");

      await enviarEConfirmar();

      expect(screen.getByText("Confirmar Aceite")).toBeInTheDocument();
      await waitFor(() =>
        expect(
          screen.getByText("Solicitação de alteração aceita"),
        ).toBeInTheDocument(),
      );
      expect(mockUpdatePage).toHaveBeenCalledTimes(1);
      expect(JSON.parse(mock.history.patch.at(-1).data)).toEqual({
        justificativa_aceite: "Justificativa do aceite",
      });
      await waitFor(() =>
        expect(
          screen.queryByText("Aceitar solicitação de alteração"),
        ).not.toBeInTheDocument(),
      );
    });

    it("deve exibir erro quando a API não retornar status 200 ao aceitar", async () => {
      mock.onPatch(URL_ACEITA).reply(204);
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");
      preencherJustificativa("Justificativa do aceite");

      await enviarEConfirmar();

      await waitFor(() =>
        expect(
          screen.getByText(
            "Houve um erro ao aceitar a solicitação de alteração.",
          ),
        ).toBeInTheDocument(),
      );
      expect(mockUpdatePage).not.toHaveBeenCalled();
    });

    it("deve exibir erro e fechar os modais quando falhar ao atualizar a página após aceitar", async () => {
      mock.onPatch(URL_ACEITA).reply(200, {});
      mockUpdatePage.mockImplementation(() => {
        throw new Error("falha ao atualizar");
      });
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");
      preencherJustificativa("Justificativa do aceite");

      await enviarEConfirmar();

      await waitFor(() =>
        expect(
          screen.getByText(
            "Houve um erro ao negar a solicitação de alteração.",
          ),
        ).toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(screen.queryByText("Confirmar Aceite")).not.toBeInTheDocument(),
      );
    });
  });

  describe("Ação de negar", () => {
    it("deve renderizar o botão Negar e o rótulo de justificativa de negação", async () => {
      await setup(BOTAO_NEGAR);

      abrirModal("Negar");

      expect(
        screen.getByText("Negar solicitação de alteração"),
      ).toBeInTheDocument();
      expect(screen.getByText("Justificativa de negação")).toBeInTheDocument();
    });

    it("deve negar a solicitação com sucesso", async () => {
      mock.onPatch(URL_NEGA).reply(200, {});
      await setup(BOTAO_NEGAR);
      abrirModal("Negar");
      preencherJustificativa("Justificativa da negação");

      await enviarEConfirmar();

      expect(screen.getByText("Confirmar Negação")).toBeInTheDocument();
      await waitFor(() =>
        expect(
          screen.getByText("Solicitação de alteração negada"),
        ).toBeInTheDocument(),
      );
      expect(mockUpdatePage).toHaveBeenCalledTimes(1);
      expect(JSON.parse(mock.history.patch.at(-1).data)).toEqual({
        justificativa_negacao: "Justificativa da negação",
      });
    });

    it("deve exibir erro quando a API não retornar status 200 ao negar", async () => {
      mock.onPatch(URL_NEGA).reply(204);
      await setup(BOTAO_NEGAR);
      abrirModal("Negar");
      preencherJustificativa("Justificativa da negação");

      await enviarEConfirmar();

      await waitFor(() =>
        expect(
          screen.getByText(
            "Houve um erro ao aceitar a solicitação de alteração.",
          ),
        ).toBeInTheDocument(),
      );
      expect(mockUpdatePage).not.toHaveBeenCalled();
    });

    it("deve exibir erro quando a API falhar ao negar", async () => {
      mock.onPatch(URL_NEGA).reply(400, {});
      await setup(BOTAO_NEGAR);
      abrirModal("Negar");
      preencherJustificativa("Justificativa da negação");

      await enviarEConfirmar();

      await waitFor(() =>
        expect(
          screen.getByText(
            "Houve um erro ao negar a solicitação de alteração.",
          ),
        ).toBeInTheDocument(),
      );
      expect(mockUpdatePage).not.toHaveBeenCalled();
      await waitFor(() =>
        expect(
          screen.queryByText("Negar solicitação de alteração"),
        ).not.toBeInTheDocument(),
      );
    });
  });

  describe("Fechamento dos modais", () => {
    it("deve fechar o modal principal ao clicar em Voltar", async () => {
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");

      fireEvent.click(screen.getByText("Voltar"));

      await waitFor(() =>
        expect(
          screen.queryByText("Aceitar solicitação de alteração"),
        ).not.toBeInTheDocument(),
      );
    });

    it("deve fechar o modal principal ao clicar no botão de fechar do cabeçalho", async () => {
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");

      fireEvent.click(screen.getByRole("button", { name: "Close" }));

      await waitFor(() =>
        expect(
          screen.queryByText("Aceitar solicitação de alteração"),
        ).not.toBeInTheDocument(),
      );
    });

    it("deve fechar a confirmação ao clicar em Não sem chamar a API", async () => {
      await setup(BOTAO_ACEITAR);
      abrirModal("Aceitar");
      preencherJustificativa("Justificativa do aceite");
      fireEvent.click(screen.getByText("Enviar"));
      await waitFor(() =>
        expect(screen.getByText("Confirmar Aceite")).toBeInTheDocument(),
      );

      fireEvent.click(screen.getByText("Não"));

      await waitFor(() =>
        expect(screen.queryByText("Confirmar Aceite")).not.toBeInTheDocument(),
      );
      expect(
        screen.getByText("Aceitar solicitação de alteração"),
      ).toBeInTheDocument();
      expect(mock.history.patch).toHaveLength(0);
    });

    it("deve fechar a confirmação ao clicar no botão de fechar do cabeçalho", async () => {
      await setup(BOTAO_NEGAR);
      abrirModal("Negar");
      preencherJustificativa("Justificativa da negação");
      fireEvent.click(screen.getByText("Enviar"));
      await waitFor(() =>
        expect(screen.getByText("Confirmar Negação")).toBeInTheDocument(),
      );

      const botoesFechar = screen.getAllByRole("button", { name: "Close" });
      fireEvent.click(botoesFechar.at(-1));

      await waitFor(() =>
        expect(screen.queryByText("Confirmar Negação")).not.toBeInTheDocument(),
      );
    });
  });

  it("não deve chamar a API quando a ação não for aceitar nem negar", async () => {
    await setup("acao-desconhecida");
    abrirModal("Negar");
    preencherJustificativa("Justificativa qualquer");

    await enviarEConfirmar();

    await waitFor(() =>
      expect(screen.getByText("Confirmar Negação")).toBeInTheDocument(),
    );
    expect(mock.history.patch).toHaveLength(0);
    expect(mockUpdatePage).not.toHaveBeenCalled();
  });
});
