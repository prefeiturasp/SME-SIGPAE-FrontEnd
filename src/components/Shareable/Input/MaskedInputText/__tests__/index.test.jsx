import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  cepMask,
  cnpjMask,
  cpfMask,
  dataMask,
  numeroChamadaPublicamMask,
  numeroProcessoContratoSEIMask,
  telefoneMask,
} from "src/constants/shared";
import MaskedInputText, { aplicarMascara } from "../index";

describe("MaskedInputText e aplicarMascara", () => {
  it("aplica máscaras de CPF, CNPJ alfanumérico, CEP, telefone, data, SEI e Chamada Pública", () => {
    expect(aplicarMascara("12345678901", cpfMask)).toBe("123.456.789-01");
    expect(aplicarMascara("12ABC345000199", cnpjMask)).toBe(
      "12.ABC.345/0001-99",
    );
    expect(aplicarMascara("01310100", cepMask)).toBe("01310-100");
    expect(aplicarMascara("11987654321", telefoneMask)).toBe("(11) 9876-54321");
    expect(aplicarMascara("15122026", dataMask)).toBe("15/12/2026");
    expect(
      aplicarMascara("6016202600012345", numeroProcessoContratoSEIMask),
    ).toBe("6016.2026/0001234-5");
    expect(aplicarMascara("00122026", numeroChamadaPublicamMask)).toBe(
      "0012/SME/CODAE/2026",
    );
  });

  it("permite apagar sem travar em literais da máscara", () => {
    expect(aplicarMascara("123.", cpfMask)).toBe("123.");
    expect(aplicarMascara("123", cpfMask)).toBe("123");
    expect(aplicarMascara("0012", numeroChamadaPublicamMask)).toBe("0012");
  });

  it("renderiza input formatado e aciona input.onChange e inputOnChange", () => {
    const valoresRecebidosOnChange = [];
    const valoresRecebidosInputOnChange = [];
    const onChange = jest.fn((e) =>
      valoresRecebidosOnChange.push(e.target.value),
    );
    const inputOnChange = jest.fn((e) =>
      valoresRecebidosInputOnChange.push(e.target.value),
    );

    render(
      <MaskedInputText
        name="cpf"
        label="CPF"
        required
        mask={cpfMask}
        dataTestId="campo-cpf"
        input={{ name: "cpf", value: "12345678901", onChange }}
        inputOnChange={inputOnChange}
        meta={{ touched: true, error: "CPF inválido" }}
      />,
    );

    const campo = screen.getByTestId("campo-cpf");
    expect(campo).toHaveValue("123.456.789-01");
    expect(campo).toHaveClass("invalid-field");

    fireEvent.change(campo, { target: { value: "98765432100" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(inputOnChange).toHaveBeenCalledTimes(1);
    expect(valoresRecebidosOnChange).toEqual(["987.654.321-00"]);
    expect(valoresRecebidosInputOnChange).toEqual(["987.654.321-00"]);
  });
});
