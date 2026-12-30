import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { Form } from "react-final-form";
import WizardFormSegundaPagina from "src/components/screens/Produto/AtualizacaoProdutoForm/components/WizardFormSegundaPagina";
import { PERFIL } from "src/constants/shared";

const UUID_CALORIA = "22222222-2222-4222-8222-222222222222";
const MENSAGEM_VALOR_INVALIDO = "Somente números inteiros ou decimais";

const criarInformacoes = () => [
  {
    nome: "CALORIA",
    informacoes_nutricionais: [
      { uuid: UUID_CALORIA, nome: "Valor energético", medida: "kcal" },
    ],
  },
];

const criarProduto = () => ({
  porcao: "100 g",
  unidade_caseira: "1 xícara",
  homologacao: { status: "CODAE_HOMOLOGADO" },
  informacoes_nutricionais: [],
});

const obterCampo = (nome) => document.querySelector(`[data-cy="${nome}"]`);

const renderizarPagina = () => {
  const informacoes = criarInformacoes();
  const produto = criarProduto();

  render(
    <Form
      onSubmit={jest.fn()}
      render={({ handleSubmit, form, values }) => (
        <WizardFormSegundaPagina
          previousPage={jest.fn()}
          handleSubmit={handleSubmit}
          change={form.change}
          valuesForm={values}
          produto={produto}
          informacoes={informacoes}
          valoresSegundoForm={{}}
          segundoStep={false}
          passouSegundoStep={jest.fn()}
          showModal={jest.fn()}
        />
      )}
    />,
  );

  fireEvent.click(screen.getByRole("button", { name: "Expandir" }));
};

describe("WizardFormSegundaPagina - campos das informações nutricionais", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it.each(["porcao", "valor_diario"])(
    "passa a validar o campo %s depois que o usuário sai dele",
    async (campo) => {
      renderizarPagina();
      const input = obterCampo(`informacao=${UUID_CALORIA}.${campo}`);

      fireEvent.focus(input);
      fireEvent.change(input, { target: { value: "abc" } });
      expect(
        screen.queryByText(MENSAGEM_VALOR_INVALIDO),
      ).not.toBeInTheDocument();

      fireEvent.blur(input);
      fireEvent.change(input, { target: { value: "abcd" } });

      expect(
        await screen.findByText(MENSAGEM_VALOR_INVALIDO),
      ).toBeInTheDocument();
      expect(input).toHaveValue("abcd");
    },
  );

  it("desabilita os campos para o usuário empresa", () => {
    localStorage.setItem("perfil", PERFIL.USUARIO_EMPRESA);
    renderizarPagina();

    expect(obterCampo(`informacao=${UUID_CALORIA}.porcao`)).toBeDisabled();
    expect(
      obterCampo(`informacao=${UUID_CALORIA}.valor_diario`),
    ).toBeDisabled();
  });
});
