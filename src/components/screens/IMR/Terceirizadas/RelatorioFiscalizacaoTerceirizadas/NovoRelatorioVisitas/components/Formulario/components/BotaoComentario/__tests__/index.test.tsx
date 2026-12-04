import { fireEvent, render, screen } from "@testing-library/react";
import { BotaoComentario } from "../index";
import { BUTTON_STYLE } from "src/components/Shareable/Botao/constants";
import { ComentarioRelatorioFiscalizacaoInterface } from "src/interfaces/imr.interface";

const UUID_OCORRENCIA = "11111111-1111-4111-8111-111111111111";

const comentario: ComentarioRelatorioFiscalizacaoInterface = {
  uuid: "22222222-2222-4222-8222-222222222222",
  tipo_ocorrencia: UUID_OCORRENCIA,
  grupo: 1,
  comentario: "Ajustar item.",
  usuario: {
    uuid: "33333333-3333-4333-8333-333333333333",
    nome: "Maria Aparecida",
    perfil: "COORDENADOR_GESTAO_ALIMENTACAO_TERCEIRIZADA",
  },
  criado_em: "03/02/2023 08:10",
};

const renderizarBotao = ({
  comentarios = [] as Array<ComentarioRelatorioFiscalizacaoInterface>,
  grupo = 1,
  podeAdicionarComentario = true,
} = {}) => {
  const onComentar = jest.fn();
  const { container } = render(
    <BotaoComentario
      tipoOcorrencia={UUID_OCORRENCIA}
      grupo={grupo}
      comentarios={comentarios}
      onComentar={onComentar}
      podeAdicionarComentario={podeAdicionarComentario}
    />,
  );
  return { onComentar, container };
};

describe("BotaoComentario", () => {
  it("exibe Comentar em verde outline quando o item não possui comentários", () => {
    const { container } = renderizarBotao();

    expect(
      screen.getByRole("button", { name: "Comentar" }),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".green-button-outline"),
    ).toBeInTheDocument();
  });

  it("exibe Comentários em laranja outline quando o item possui comentários", () => {
    const { container } = renderizarBotao({ comentarios: [comentario] });

    expect(
      screen.getByRole("button", { name: "Comentários" }),
    ).toBeInTheDocument();
    expect(
      container.querySelector(".orange-button-outline"),
    ).toBeInTheDocument();
    expect(BUTTON_STYLE.ORANGE_OUTLINE).toBe("orange-button-outline");
  });

  it("considera apenas os comentários do grupo informado", () => {
    renderizarBotao({ comentarios: [comentario], grupo: 2 });

    expect(
      screen.getByRole("button", { name: "Comentar" }),
    ).toBeInTheDocument();
  });

  it("não exibe Comentar quando não pode adicionar e não há comentários", () => {
    renderizarBotao({ podeAdicionarComentario: false });

    expect(
      screen.queryByRole("button", { name: "Comentar" }),
    ).not.toBeInTheDocument();
  });

  it("exibe Comentários para consulta mesmo quando não pode adicionar", () => {
    renderizarBotao({
      comentarios: [comentario],
      podeAdicionarComentario: false,
    });

    expect(
      screen.getByRole("button", { name: "Comentários" }),
    ).toBeInTheDocument();
  });

  it("chama onComentar com o tipo de ocorrência e o grupo", () => {
    const { onComentar } = renderizarBotao();

    fireEvent.click(screen.getByRole("button", { name: "Comentar" }));

    expect(onComentar).toHaveBeenCalledWith(UUID_OCORRENCIA, 1);
  });
});
