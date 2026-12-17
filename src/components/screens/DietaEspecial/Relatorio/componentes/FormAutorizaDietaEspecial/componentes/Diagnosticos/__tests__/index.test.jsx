import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { Form } from "react-final-form";
import Diagnosticos from "../index";

const DIAGNOSTICOS_MOCK = [
  { uuid: "2", nome: "Intolerância à Lactose" },
  { uuid: "1", nome: "Alergia a Leite" },
  { uuid: "3", nome: "Doença Celíaca" },
];

describe("Diagnosticos", () => {
  it("renderiza valores pré-selecionados, exibe erro quando sinalizado e atualiza seleção", () => {
    const setDiagnosticosSelecionados = jest.fn();
    const setAlergiasError = jest.fn();

    render(
      <Form onSubmit={jest.fn()}>
        {() => (
          <Diagnosticos
            diagnosticos={DIAGNOSTICOS_MOCK}
            selectedValues={[{ uuid: "2", nome: "Intolerância à Lactose" }]}
            setDiagnosticosSelecionados={setDiagnosticosSelecionados}
            alergiasError={true}
            setAlergiasError={setAlergiasError}
          />
        )}
      </Form>,
    );

    expect(screen.getByText("Relação por Diagnóstico")).toBeInTheDocument();
    expect(screen.getByText("Intolerância à Lactose")).toBeInTheDocument();
    expect(screen.getByText("Campo obrigatório")).toBeInTheDocument();

    const combobox = screen.getByRole("combobox");
    fireEvent.mouseDown(combobox);

    const opcaoAlergia = screen.getByText("Alergia a Leite");
    fireEvent.click(opcaoAlergia);

    expect(setAlergiasError).toHaveBeenCalledWith(false);
    expect(setDiagnosticosSelecionados).toHaveBeenCalledWith(["2", "1"]);
  });
});
