import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import Reclamacao from "src/components/screens/Produto/Reclamacao/components/Reclamacao";
import { mockGetHomologacao } from "src/mocks/services/produto.service/mockGetHomologacao";

const reclamacaoBase = mockGetHomologacao.produto.homologacao.reclamacoes[0];

const montaReclamacao = ({ escola = {}, ...sobrescritas } = {}) => ({
  ...reclamacaoBase,
  ...sobrescritas,
  escola: { ...reclamacaoBase.escola, ...escola },
});

const valorDoCampo = (label) =>
  screen.getByText(label, { selector: ".label-item" }).nextElementSibling;

describe("Reclamacao - cabeçalho de identificação", () => {
  it("exibe os campos já existentes sem alteração", () => {
    render(<Reclamacao reclamacao={montaReclamacao()} />);

    expect(screen.getByText("Reclamação #0213A")).toBeInTheDocument();
    expect(
      screen.getByText("Aguardando resposta da terceirizada"),
    ).toBeInTheDocument();
    expect(valorDoCampo("Nome Reclamante")).toHaveTextContent(
      "SUPER USUARIO ESCOLA EMEF",
    );
    expect(valorDoCampo("RF")).toHaveTextContent("8115257");
    expect(valorDoCampo("Cód. EOL")).toHaveTextContent("017981");
  });

  it("exibe DRE/Lote no formato lote - DRE e o label Nome Unidade Educacional", () => {
    render(<Reclamacao reclamacao={montaReclamacao()} />);

    expect(valorDoCampo("DRE/Lote")).toHaveTextContent(
      "3567-3 - DIRETORIA REGIONAL DE EDUCACAO IPIRANGA",
    );
    expect(valorDoCampo("Nome Unidade Educacional")).toHaveTextContent(
      "EMEF PERICLES EUGENIO DA SILVA RAMOS",
    );
    expect(screen.queryByText("Nome Escola")).not.toBeInTheDocument();
    expect(screen.queryByText("DRE")).not.toBeInTheDocument();
  });

  it("exibe apenas a DRE quando a escola não possui lote", () => {
    render(
      <Reclamacao reclamacao={montaReclamacao({ escola: { lote: null } })} />,
    );

    expect(valorDoCampo("DRE/Lote")).toHaveTextContent(
      /^DIRETORIA REGIONAL DE EDUCACAO IPIRANGA$/,
    );
  });

  it("exibe traço quando a escola não possui lote nem DRE", () => {
    render(
      <Reclamacao
        reclamacao={montaReclamacao({
          escola: { lote: null, diretoria_regional: null },
        })}
      />,
    );

    expect(valorDoCampo("DRE/Lote")).toHaveTextContent(/^-$/);
  });

  it("exibe a empresa terceirizada do lote da escola", () => {
    render(<Reclamacao reclamacao={montaReclamacao()} />);

    expect(valorDoCampo("Empresa")).toHaveTextContent(/^teste 007$/);
  });

  it.each([
    ["a escola não possui lote", null],
    [
      "o lote não possui terceirizada",
      { ...reclamacaoBase.escola.lote, terceirizada: null },
    ],
  ])("exibe traço na empresa quando %s", (_, lote) => {
    render(<Reclamacao reclamacao={montaReclamacao({ escola: { lote } })} />);

    expect(valorDoCampo("Empresa")).toHaveTextContent(/^-$/);
  });
});
