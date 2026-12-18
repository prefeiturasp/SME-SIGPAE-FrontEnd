import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import InputFile from "src/components/Shareable/Input/InputFile";
import InputPassword from "src/components/Shareable/Input/InputPassword";
import ModalConfirmacaoSimNao from "src/components/Shareable/ModalConfirmacaoSimNao";
import TooltipIcone from "src/components/Shareable/TooltipIcone";

describe("Defaults sem defaultProps (compatibilidade React 19)", () => {
  it("renderiza InputFile sem props opcionais (input, meta, validationFile)", () => {
    const { container } = render(
      <InputFile texto="Anexar" setFiles={jest.fn()} removeFile={jest.fn()} />,
    );
    expect(container.querySelector('input[type="file"]')).toBeInTheDocument();
  });

  it("renderiza InputPassword sem props opcionais (input, meta, className)", () => {
    const { container } = render(<InputPassword />);
    const campo = container.querySelector('input[type="password"]');
    expect(campo).toBeInTheDocument();
  });

  it("executa clique em Não no ModalConfirmacaoSimNao sem onNaoClick informado", () => {
    const closeModal = jest.fn();
    render(
      <ModalConfirmacaoSimNao
        showModal={true}
        closeModal={closeModal}
        titulo="Confirmar ação"
        onSimClick={jest.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Não" }));
    expect(closeModal).toHaveBeenCalledTimes(1);
  });

  it("renderiza TooltipIcone com ícone padrão fa-question-circle", () => {
    const { container } = render(<TooltipIcone />);
    const icone = container.querySelector("i");
    expect(icone).toHaveClass("fas", "fa-question-circle");
  });
});
