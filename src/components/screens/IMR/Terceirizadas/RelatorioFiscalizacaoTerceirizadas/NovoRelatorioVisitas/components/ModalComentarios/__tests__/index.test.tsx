import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HTTP_STATUS from "http-status-codes";
import { ModalComentarios } from "../index";
import { createComentarioFormularioSupervisao } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { ComentarioRelatorioFiscalizacaoInterface } from "src/interfaces/imr.interface";

jest.mock("src/services/imr/relatorioFiscalizacaoTerceirizadas", () => ({
  createComentarioFormularioSupervisao: jest.fn(),
}));

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
}));

const mockCreateComentario =
  createComentarioFormularioSupervisao as jest.MockedFunction<
    typeof createComentarioFormularioSupervisao
  >;

const UUID_FORMULARIO = "11111111-1111-4111-8111-111111111111";
const UUID_OCORRENCIA = "22222222-2222-4222-8222-222222222222";

const comentarioExistente: ComentarioRelatorioFiscalizacaoInterface = {
  uuid: "33333333-3333-4333-8333-333333333333",
  tipo_ocorrencia: UUID_OCORRENCIA,
  grupo: 1,
  comentario: "Ajustar o uniforme dos manipuladores.",
  usuario: {
    uuid: "44444444-4444-4444-8444-444444444444",
    nome: "Maria Aparecida",
    perfil: "COORDENADOR_GESTAO_ALIMENTACAO_TERCEIRIZADA",
  },
  criado_em: "03/02/2023 08:10",
};

const renderizarModal = ({
  podeAdicionarComentario = true,
  show = true,
  comentarios = [] as Array<ComentarioRelatorioFiscalizacaoInterface>,
} = {}) => {
  const handleClose = jest.fn();
  const onComentarioSalvo = jest.fn();

  render(
    <ModalComentarios
      show={show}
      handleClose={handleClose}
      formularioUuid={UUID_FORMULARIO}
      tipoOcorrencia={UUID_OCORRENCIA}
      grupo={1}
      podeAdicionarComentario={podeAdicionarComentario}
      comentarios={comentarios}
      onComentarioSalvo={onComentarioSalvo}
    />,
  );

  return { handleClose, onComentarioSalvo };
};

const obterCampoComentario = () =>
  screen.getByLabelText(
    "Informe as correções necessárias no item do relatório:",
  );

describe("ModalComentarios", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockCreateComentario.mockResolvedValue({
      status: HTTP_STATUS.CREATED,
      data: {
        ...comentarioExistente,
        uuid: "55555555-5555-4555-8555-555555555555",
      },
    });
  });

  it("não renderiza quando show é falso", () => {
    renderizarModal({ show: false });

    expect(
      screen.queryByText("Comentários do Relatório"),
    ).not.toBeInTheDocument();
  });

  it("identifica o usuário CODAE que está realizando a análise", () => {
    localStorage.setItem("nome", JSON.stringify("Carolina Bastos"));
    renderizarModal();

    expect(screen.getAllByText("Carolina Bastos").length).toBeGreaterThan(0);
    expect(
      document.querySelector(".usuario-escrevendo + hr"),
    ).toBeInTheDocument();
  });

  it("lista os comentários existentes com usuário e data", () => {
    renderizarModal({ comentarios: [comentarioExistente] });

    expect(screen.getByText("Comentários do Relatório")).toBeInTheDocument();
    expect(screen.getByText("Maria Aparecida")).toBeInTheDocument();
    expect(screen.getByText("03/02/2023")).toBeInTheDocument();
    expect(screen.getByText("08:10")).toBeInTheDocument();
  });

  it("exibe o conteúdo do comentário selecionado", () => {
    renderizarModal({ comentarios: [comentarioExistente] });

    fireEvent.click(screen.getByRole("button", { name: /Maria Aparecida/i }));

    const comentarioVisualizado = screen.getByDisplayValue(
      "Ajustar o uniforme dos manipuladores.",
    );

    expect(comentarioVisualizado).toBeDisabled();
    expect(
      screen.queryByLabelText(
        "Informe as correções necessárias no item do relatório:",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Salvar Comentário" }),
    ).not.toBeInTheDocument();
  });

  it("não permite adicionar comentário fora do status permitido", () => {
    localStorage.setItem("nome", JSON.stringify("Carolina Bastos"));
    renderizarModal({
      comentarios: [comentarioExistente],
      podeAdicionarComentario: false,
    });

    expect(
      screen.getByDisplayValue("Ajustar o uniforme dos manipuladores."),
    ).toBeDisabled();
    expect(
      screen.queryByLabelText(
        "Informe as correções necessárias no item do relatório:",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Salvar Comentário" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Carolina Bastos")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument();
  });

  it("volta para o novo comentário ao selecionar o usuário logado", () => {
    localStorage.setItem("nome", JSON.stringify("Carolina Bastos"));
    renderizarModal({ comentarios: [comentarioExistente] });

    fireEvent.click(screen.getByRole("button", { name: /Maria Aparecida/i }));
    expect(
      screen.getByDisplayValue("Ajustar o uniforme dos manipuladores."),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Carolina Bastos/i }));

    expect(
      screen.queryByDisplayValue("Ajustar o uniforme dos manipuladores."),
    ).not.toBeInTheDocument();
  });

  it("permite desselecionar o comentário clicando nele novamente", () => {
    renderizarModal({ comentarios: [comentarioExistente] });
    const cartaoComentario = screen.getByRole("button", {
      name: /Maria Aparecida/i,
    });

    fireEvent.click(cartaoComentario);
    expect(
      screen.getByDisplayValue("Ajustar o uniforme dos manipuladores."),
    ).toBeInTheDocument();

    fireEvent.click(cartaoComentario);

    expect(
      screen.queryByDisplayValue("Ajustar o uniforme dos manipuladores."),
    ).not.toBeInTheDocument();
  });

  it("mantém o botão salvar desabilitado sem comentário", () => {
    renderizarModal();

    expect(
      screen.getByRole("button", { name: "Salvar Comentário" }),
    ).toBeDisabled();
  });

  it("mantém o botão salvar desabilitado com comentário em branco", () => {
    renderizarModal();

    fireEvent.change(obterCampoComentario(), { target: { value: "   " } });

    expect(
      screen.getByRole("button", { name: "Salvar Comentário" }),
    ).toBeDisabled();
  });

  it("limita o comentário a mil caracteres", () => {
    renderizarModal();

    expect(obterCampoComentario()).toHaveAttribute("maxLength", "1000");
  });

  it("salva o comentário e fecha o modal", async () => {
    const { handleClose, onComentarioSalvo } = renderizarModal();

    fireEvent.change(obterCampoComentario(), {
      target: { value: "Corrigir o item apontado." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar Comentário" }));

    await waitFor(() =>
      expect(mockCreateComentario).toHaveBeenCalledWith({
        uuid: UUID_FORMULARIO,
        tipo_ocorrencia: UUID_OCORRENCIA,
        grupo: 1,
        comentario: "Corrigir o item apontado.",
      }),
    );

    expect(toastSuccess).toHaveBeenCalledWith("Comentário salvo com sucesso!");
    expect(onComentarioSalvo).toHaveBeenCalledWith(
      expect.objectContaining({ uuid: "55555555-5555-4555-8555-555555555555" }),
    );
    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
  });

  it("exibe erro e não fecha o modal quando o salvamento falha", async () => {
    mockCreateComentario.mockResolvedValueOnce({
      status: HTTP_STATUS.BAD_REQUEST,
      data: {},
    });
    const { handleClose, onComentarioSalvo } = renderizarModal();

    fireEvent.change(obterCampoComentario(), {
      target: { value: "Corrigir o item apontado." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Salvar Comentário" }));

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "Erro ao salvar o comentário. Tente novamente mais tarde.",
      ),
    );

    expect(onComentarioSalvo).not.toHaveBeenCalled();
    expect(handleClose).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
  });

  it.each(["Enter", " "])(
    "seleciona o comentário pelo teclado com a tecla %s",
    (key) => {
      renderizarModal({ comentarios: [comentarioExistente] });

      fireEvent.keyDown(
        screen.getByRole("button", { name: /Maria Aparecida/i }),
        { key },
      );

      expect(
        screen.getByDisplayValue(comentarioExistente.comentario),
      ).toBeDisabled();
    },
  );

  it("exibe o nome salvo como texto no localStorage", () => {
    localStorage.setItem("nome", "Carolina Bastos");
    renderizarModal();

    expect(screen.getAllByText("Carolina Bastos").length).toBeGreaterThan(0);
  });

  it("desabilita o botão enquanto salva o comentário", () => {
    mockCreateComentario.mockReturnValueOnce(new Promise(() => {}));
    renderizarModal();

    fireEvent.change(obterCampoComentario(), {
      target: { value: "Corrigir o item apontado." },
    });
    const botaoSalvar = screen.getByRole("button", {
      name: "Salvar Comentário",
    });
    fireEvent.click(botaoSalvar);

    expect(botaoSalvar).toBeDisabled();
    expect(mockCreateComentario).toHaveBeenCalledTimes(1);
  });

  it("limpa o comentário ao fechar e reabrir o modal", () => {
    const propriedades = {
      handleClose: jest.fn(),
      formularioUuid: UUID_FORMULARIO,
      tipoOcorrencia: UUID_OCORRENCIA,
      grupo: 1,
      comentarios: [],
      onComentarioSalvo: jest.fn(),
    };
    const { rerender } = render(<ModalComentarios {...propriedades} show />);

    fireEvent.change(obterCampoComentario(), {
      target: { value: "Comentário não salvo." },
    });
    rerender(<ModalComentarios {...propriedades} show={false} />);
    rerender(<ModalComentarios {...propriedades} show />);

    expect(obterCampoComentario()).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Salvar Comentário" }),
    ).toBeDisabled();
  });
});
