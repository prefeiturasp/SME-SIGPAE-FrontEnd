import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ModalFinalizarAnalise } from "../index";

const renderizarModal = ({
  finalizando = false,
  show = true,
}: {
  finalizando?: boolean;
  show?: boolean;
} = {}) => {
  const handleClose = jest.fn();
  const finalizar = jest.fn().mockResolvedValue(undefined);

  render(
    <ModalFinalizarAnalise
      show={show}
      handleClose={handleClose}
      finalizar={finalizar}
      finalizando={finalizando}
    />,
  );

  return { handleClose, finalizar };
};

describe("ModalFinalizarAnalise", () => {
  it("não renderiza quando show é falso", () => {
    renderizarModal({ show: false });

    expect(screen.queryByText("Finalizar Análise")).not.toBeInTheDocument();
  });

  it("exibe o título e a mensagem", () => {
    renderizarModal();

    expect(screen.getByText("Finalizar Análise")).toBeInTheDocument();
    expect(
      screen.getByText("Deseja finalizar sua análise do relatório?"),
    ).toBeInTheDocument();
  });

  it("fecha sem finalizar ao clicar em Não", () => {
    const { handleClose, finalizar } = renderizarModal();

    fireEvent.click(screen.getByRole("button", { name: "Não" }));

    expect(handleClose).toHaveBeenCalledTimes(1);
    expect(finalizar).not.toHaveBeenCalled();
  });

  it("finaliza e fecha ao clicar em Sim", async () => {
    const { handleClose, finalizar } = renderizarModal();

    fireEvent.click(screen.getByRole("button", { name: "Sim" }));

    await waitFor(() => expect(finalizar).toHaveBeenCalledTimes(1));
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it("desabilita Sim enquanto a finalização está em andamento", () => {
    renderizarModal({ finalizando: true });

    expect(screen.getByRole("button", { name: "Sim" })).toBeDisabled();
  });
});
