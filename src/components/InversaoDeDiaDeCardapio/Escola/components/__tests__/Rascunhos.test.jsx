import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { Rascunhos } from "../Rascunhos";

describe("Rascunhos de Inversão de Dia de Cardápio", () => {
  const form = { name: "formulario" };

  const rascunhoBase = {
    uuid: "uuid-1",
    id_externo: "RASC1",
    criado_em: "23/05/2025 14:56:51",
    data_de_inversao: "10/06/2025",
    data_para_inversao: "11/06/2025",
    data_de_inversao_2: "12/06/2025",
    data_para_inversao_2: "13/06/2025",
  };

  it("renderiza as datas de inversão quando os cardápios não são informados", () => {
    render(
      <Rascunhos
        rascunhos={[rascunhoBase]}
        removerRascunho={jest.fn()}
        carregarRascunho={jest.fn()}
        form={form}
      />,
    );

    expect(
      screen.getByText("Inversão de dia de Cardápio # RASC1"),
    ).toBeInTheDocument();
    expect(screen.getByText("10/06/2025")).toBeInTheDocument();
    expect(screen.getByText("11/06/2025")).toBeInTheDocument();
    expect(screen.getByText("12/06/2025")).toBeInTheDocument();
    expect(screen.getByText("13/06/2025")).toBeInTheDocument();
  });

  it("prioriza as datas dos cardápios quando elas são informadas", () => {
    const rascunhoComCardapios = {
      ...rascunhoBase,
      cardapio_de: { data: "01/07/2025" },
      cardapio_para: { data: "02/07/2025" },
    };

    render(
      <Rascunhos
        rascunhos={[rascunhoComCardapios]}
        removerRascunho={jest.fn()}
        carregarRascunho={jest.fn()}
        form={form}
      />,
    );

    expect(screen.getAllByText("01/07/2025")).toHaveLength(2);
    expect(screen.getAllByText("02/07/2025")).toHaveLength(2);
    expect(screen.queryByText("10/06/2025")).not.toBeInTheDocument();
    expect(screen.queryByText("11/06/2025")).not.toBeInTheDocument();
  });

  it("remove e carrega rascunho pelos eventos de clique e teclado", () => {
    const removerRascunho = jest.fn();
    const carregarRascunho = jest.fn();

    render(
      <Rascunhos
        rascunhos={[rascunhoBase]}
        removerRascunho={removerRascunho}
        carregarRascunho={carregarRascunho}
        form={form}
      />,
    );

    const botaoRemover = screen.getByTestId("botao-remover-rascunho");
    const botaoCarregar = screen.getByTestId("botao-carregar-rascunho");

    fireEvent.click(botaoRemover);
    expect(removerRascunho).toHaveBeenCalledWith("RASC1", "uuid-1", form);

    fireEvent.click(botaoCarregar);
    expect(carregarRascunho).toHaveBeenCalledWith(rascunhoBase, form);

    removerRascunho.mockClear();
    fireEvent.keyDown(botaoRemover, { key: "Enter" });
    expect(removerRascunho).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(botaoRemover, { key: " " });
    expect(removerRascunho).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(botaoRemover, { key: "a" });
    expect(removerRascunho).toHaveBeenCalledTimes(2);

    carregarRascunho.mockClear();
    fireEvent.keyDown(botaoCarregar, { key: "Enter" });
    expect(carregarRascunho).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(botaoCarregar, { key: " " });
    expect(carregarRascunho).toHaveBeenCalledTimes(2);
    fireEvent.keyDown(botaoCarregar, { key: "a" });
    expect(carregarRascunho).toHaveBeenCalledTimes(2);
  });
});
