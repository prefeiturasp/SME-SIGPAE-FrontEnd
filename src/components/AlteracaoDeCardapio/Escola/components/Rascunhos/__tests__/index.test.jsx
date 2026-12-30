import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Rascunhos } from "..";

const criarRascunhos = () =>
  ["A1", "B2", "C3"].map((id_externo) => ({
    uuid: `uuid-${id_externo}`,
    id_externo,
    status: "RASCUNHO",
    criado_em: "10/03/2025 10:00:00",
    data: "20/03/2025",
  }));

const Tela = ({ confirmaExclusao }) => {
  const [rascunhos, setRascunhos] = useState(criarRascunhos());

  return (
    <>
      <Rascunhos
        rascunhos={rascunhos}
        carregarRascunho={jest.fn()}
        removerRascunho={(_id, uuid) =>
          setRascunhos(
            rascunhos.filter(
              (rascunho) => !confirmaExclusao || rascunho.uuid !== uuid,
            ),
          )
        }
      />
      <button type="button" onClick={() => setRascunhos(criarRascunhos())}>
        Atualizar
      </button>
    </>
  );
};

const obterBotoesRemover = () =>
  screen.getAllByTestId("botao-remover-rascunho");

describe("Rascunhos da alteração de cardápio", () => {
  it("mantém o foco no rascunho que ocupa a posição do excluído", async () => {
    const user = userEvent.setup();
    render(<Tela confirmaExclusao />);

    obterBotoesRemover()[1].focus();
    await user.keyboard("{Enter}");

    expect(screen.queryByText(/# B2/)).not.toBeInTheDocument();
    expect(obterBotoesRemover()).toHaveLength(2);
    expect(obterBotoesRemover()[1]).toHaveFocus();
  });

  it("não move o foco quando o último rascunho da lista é excluído", async () => {
    const user = userEvent.setup();
    render(<Tela confirmaExclusao />);

    obterBotoesRemover()[2].focus();
    await user.keyboard("{Enter}");

    expect(obterBotoesRemover()).toHaveLength(2);
    expect(document.body).toHaveFocus();
  });

  it("não altera o foco nas atualizações seguintes se a exclusão não ocorrer", async () => {
    const user = userEvent.setup();
    render(<Tela confirmaExclusao={false} />);

    await user.click(obterBotoesRemover()[0]);
    await user.click(screen.getByRole("button", { name: "Atualizar" }));

    expect(obterBotoesRemover()).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Atualizar" })).toHaveFocus();
  });
});
