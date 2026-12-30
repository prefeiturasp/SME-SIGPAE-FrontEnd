import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { Form } from "react-final-form";
import { CheckboxPeriodo } from "..";

const renderizarCheckbox = () => {
  const onSubmit = jest.fn();
  const onAlternar = jest.fn();

  render(
    <Form onSubmit={onSubmit}>
      {({ handleSubmit, form, values }) => (
        <form onSubmit={handleSubmit}>
          <div>
            <CheckboxPeriodo
              name="periodo.check"
              nomePeriodo="MANHA"
              onAlternar={() => {
                onAlternar();
                form.change("periodo.check", !values.periodo?.check);
              }}
            />
            <div>MANHA</div>
          </div>
          <button type="submit">Salvar</button>
        </form>
      )}
    </Form>,
  );

  return {
    onAlternar,
    onSubmit,
    user: userEvent.setup(),
    checkbox: screen.getByRole("checkbox", { name: "MANHA" }),
  };
};

describe("CheckboxPeriodo", () => {
  it("alterna uma única vez a cada clique na caixa", async () => {
    const { checkbox, onAlternar, user } = renderizarCheckbox();
    const caixa = document.querySelector('[data-cy="checkbox-MANHA"]');

    await user.click(caixa);
    expect(checkbox).toBeChecked();

    await user.click(caixa);
    expect(checkbox).not.toBeChecked();
    expect(onAlternar).toHaveBeenCalledTimes(2);
  });

  it("não alterna ao clicar no nome do período", async () => {
    const { checkbox, onAlternar, user } = renderizarCheckbox();

    await user.click(screen.getByText("MANHA"));

    expect(checkbox).not.toBeChecked();
    expect(onAlternar).not.toHaveBeenCalled();
  });

  it.each(["{Enter}", " "])(
    "alterna pelo teclado com a tecla '%s' sem enviar o formulário",
    async (tecla) => {
      const { checkbox, onAlternar, onSubmit, user } = renderizarCheckbox();

      await user.tab();
      expect(checkbox).toHaveFocus();
      await user.keyboard(tecla);

      expect(checkbox).toBeChecked();
      expect(onAlternar).toHaveBeenCalledTimes(1);
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );
});
