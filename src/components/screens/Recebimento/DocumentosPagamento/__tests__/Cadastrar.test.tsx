import "@testing-library/jest-dom";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { ToastContainer } from "react-toastify";

import CadastroDocumentosPagamentoPage from "src/pages/Recebimento/DocumentosPagamento/CadastroDocumentosPagamentoPage";
import { DOCUMENTOS_PAGAMENTO, RECEBIMENTO } from "src/configs/constants";
import mock from "src/services/_mock";

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => ({
  ...jest.requireActual("react-router-dom"),
  useNavigate: () => mockNavigate,
}));

const mockCronogramas = {
  results: [
    {
      uuid: "cronograma-a-uuid",
      numero: "196/2026A",
      nome_produto: "LEITE CONDENSADO",
      programa_leve_leite: false,
      ponto_a_ponto: false,
    },
    {
      uuid: "cronograma-p-uuid",
      numero: "196/2026P",
      nome_produto: "BANANA NANICA",
      programa_leve_leite: false,
      ponto_a_ponto: true,
    },
  ],
};

const mockOpcoesA = {
  tipo: "A",
  nome_produto: "LEITE CONDENSADO",
  programa_leve_leite: false,
  etapas: [
    { uuid: "etapa-1-uuid", etapa: 1, parte: 1, nome: "Etapa 1 - Parte 1" },
    { uuid: "etapa-2-uuid", etapa: 2, parte: null, nome: "Etapa 2" },
  ],
  cronogramas_semanais: [],
};

const mockOpcoesP = {
  tipo: "P",
  nome_produto: "BANANA NANICA",
  programa_leve_leite: false,
  etapas: [],
  cronogramas_semanais: [
    { uuid: "semanal-1-uuid", numero: "001/2026", nome: "001/2026" },
    { uuid: "semanal-2-uuid", numero: "002/2026", nome: "002/2026" },
  ],
};

const criarArquivo = (
  nome: string,
  tipo = "application/pdf",
  tamanhoBytes?: number,
) => {
  const file = new File(["%PDF-1.4\nconteudo"], nome, { type: tipo });
  if (tamanhoBytes !== undefined) {
    Object.defineProperty(file, "size", { value: tamanhoBytes });
  }
  return file;
};

const registrarMocksBasePagina = () => {
  mock.onGet(/\/meus-dados\/?/).reply(200, {
    nome: "Fornecedor Teste",
    tipo_usuario: "terceirizada",
    aceitou_termos: true,
  });
  mock.onGet(/\/notificacoes\/quantidade-nao-lidos\/?/).reply(200, {
    quantidade: 0,
  });
  mock.onGet(/\/notificacoes\/?/).reply(200, { results: [] });
};

const registrarMocksPadrao = () => {
  registrarMocksBasePagina();
  mock
    .onGet(/\/documentos-de-pagamento\/cronogramas\/?/)
    .reply(200, mockCronogramas);
  mock
    .onGet("/documentos-de-pagamento/opcoes-cronograma/", {
      params: { cronograma_uuid: "cronograma-a-uuid" },
    })
    .reply(200, mockOpcoesA);
  mock
    .onGet("/documentos-de-pagamento/opcoes-cronograma/", {
      params: { cronograma_uuid: "cronograma-p-uuid" },
    })
    .reply(200, mockOpcoesP);
  mock
    .onPost(/\/documentos-de-pagamento\/?$/)
    .reply(201, { uuid: "doc-pagamento-uuid" });
};

const renderizarTela = async () => {
  await act(async () => {
    render(
      <MemoryRouter>
        <CadastroDocumentosPagamentoPage />
        <ToastContainer />
      </MemoryRouter>,
    );
  });

  await waitFor(() => {
    expect(screen.getByText("Dados da Nota Fiscal")).toBeInTheDocument();
  });
};

const selecionarCronograma = async (numero: string) => {
  const input = screen.getByTestId("cronograma");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: numero } });

  await waitFor(() => {
    const opcoes = Array.from(
      document.querySelectorAll(".ant-select-item-option-content"),
    );
    const alvo = opcoes.find((el) => el.textContent === numero);
    expect(alvo).toBeTruthy();
    fireEvent.click(alvo);
  });
};

const anexarNotaFiscal = async (
  indiceBloco: number,
  arquivo: File,
  esperarNome = true,
) => {
  const inputFile = screen.getByTestId(`input-file-nota-fiscal-${indiceBloco}`);
  await act(async () => {
    fireEvent.change(inputFile, { target: { files: [arquivo] } });
  });
  if (esperarNome) {
    await waitFor(() => {
      const bloco = screen.getByTestId(`bloco-nota-fiscal-${indiceBloco}`);
      expect(within(bloco).getByText(arquivo.name)).toBeInTheDocument();
    });
  }
};

const abrirESelecionarOutrosDocumentos = async (labels: string[]) => {
  const trigger = document.querySelector(
    ".final-form-multi-select .dropdown-heading",
  );
  expect(trigger).toBeTruthy();
  fireEvent.click(trigger);

  for (const label of labels) {
    const item = await screen.findByText(label);
    fireEvent.click(item);
  }
};

beforeEach(() => {
  mockNavigate.mockClear();
  registrarMocksPadrao();
});

afterEach(() => {
  cleanup();
  mock.reset();
  jest.clearAllMocks();
});

describe("CadastrarDocumentosPagamento", () => {
  it("exibe o estado inicial correto dos campos e botões", async () => {
    await renderizarTela();

    const cronogramaInput = screen.getByTestId("cronograma");
    const produtoInput = screen.getByPlaceholderText("Nome do Produto");
    const nfInput = screen.getByPlaceholderText("Nº da Nota Fiscal");

    expect(cronogramaInput).toBeEnabled();
    expect(screen.getByText("Digite o Nº do Cronograma")).toBeInTheDocument();
    expect(produtoInput).toBeDisabled();
    expect(nfInput).toBeEnabled();
    expect(screen.queryByText("Nº da Etapa - Parte")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Nº do Cronograma Semanal"),
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("Anexar Nota Fiscal").closest("button"),
    ).toBeEnabled();
    expect(
      screen.getByText(/Envie um arquivo no formato PDF com até 10 MB/),
    ).toBeInTheDocument();
    expect(screen.getByTestId("botao-adicionar-nota-fiscal")).toBeDisabled();
    expect(screen.getByText("Cancelar").closest("button")).toBeEnabled();
    expect(
      screen.getByText("Salvar e Enviar").closest("button"),
    ).toBeDisabled();
    expect(screen.getByText("Selecione os Documentos")).toBeInTheDocument();
  });

  it("exibe Nº da Etapa - Parte ao selecionar cronograma terminado em A e preenche Nome do Produto", async () => {
    await renderizarTela();

    await selecionarCronograma("196/2026A");

    await waitFor(() => {
      expect(screen.getByText("Nº da Etapa - Parte")).toBeInTheDocument();
      expect(screen.getByText("Etapa 1 - Parte 1")).toBeInTheDocument();
      expect(screen.getByText("Etapa 2")).toBeInTheDocument();
    });

    expect(
      screen.queryByText("Nº do Cronograma Semanal"),
    ).not.toBeInTheDocument();
    expect(screen.getByTestId("nome-produto")).toHaveValue("LEITE CONDENSADO");
    expect(screen.getByTestId("nome-produto")).toBeDisabled();
  });

  it("exibe Nº do Cronograma Semanal ao selecionar cronograma terminado em P e limpa dados ao trocar de A para P", async () => {
    await renderizarTela();

    await selecionarCronograma("196/2026A");
    await waitFor(() => {
      expect(screen.getByText("Etapa 1 - Parte 1")).toBeInTheDocument();
    });

    const selectEtapa = screen
      .getByTestId("etapa-cronograma")
      .querySelector("select");
    fireEvent.change(selectEtapa, { target: { value: "etapa-1-uuid" } });
    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-100" },
    });
    await anexarNotaFiscal(0, criarArquivo("nf100.pdf"));

    await selecionarCronograma("196/2026P");

    await waitFor(() => {
      expect(screen.getByText("Nº do Cronograma Semanal")).toBeInTheDocument();
      expect(screen.getByText("001/2026")).toBeInTheDocument();
    });

    expect(screen.queryByText("Nº da Etapa - Parte")).not.toBeInTheDocument();
    expect(screen.getByTestId("nome-produto")).toHaveValue("BANANA NANICA");
    expect(screen.getByTestId("numero-nota-fiscal-0")).toHaveValue("");
    expect(screen.queryByText("nf100.pdf")).not.toBeInTheDocument();
    expect(screen.getByTestId("botao-adicionar-nota-fiscal")).toBeDisabled();
  });

  it("valida formato, tamanho e limite de 1 PDF por Nota Fiscal, permitindo remover via ícone X e cancelar seletor", async () => {
    await renderizarTela();

    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-555" },
    });

    // Formato inválido (PNG)
    await anexarNotaFiscal(0, criarArquivo("imagem.png", "image/png"), false);
    await waitFor(() => {
      expect(
        screen.getByText("Extensão do arquivo não suportada: PNG"),
      ).toBeInTheDocument();
    });
    expect(
      screen.getByText("Anexar Nota Fiscal").closest("button"),
    ).toBeEnabled();

    // Tamanho excedido (> 10 MB)
    await anexarNotaFiscal(
      0,
      criarArquivo("grande.pdf", "application/pdf", 10 * 1024 * 1024 + 500),
      false,
    );
    await waitFor(() => {
      expect(
        screen.getByText(
          "Arquivo superior a 10MB, não é possível fazer o upload",
        ),
      ).toBeInTheDocument();
    });

    // Cancelar seletor de arquivos mantém dados e botão habilitado
    fireEvent.change(screen.getByTestId("input-file-nota-fiscal-0"), {
      target: { files: [] },
    });
    expect(screen.getByTestId("numero-nota-fiscal-0")).toHaveValue("NF-555");
    expect(
      screen.getByText("Anexar Nota Fiscal").closest("button"),
    ).toBeEnabled();

    // PDF válido anexa, desabilita botão e exibe ícone X
    await anexarNotaFiscal(0, criarArquivo("nota_valida.pdf"));
    expect(
      screen.getByText("Anexar Nota Fiscal").closest("button"),
    ).toBeDisabled();
    const iconeRemover = screen.getByLabelText("Remover anexo nota_valida.pdf");
    expect(iconeRemover).toHaveClass("fa-times");

    // Remover arquivo reabilita o botão e mantém número da NF
    fireEvent.click(iconeRemover);
    expect(screen.queryByText("nota_valida.pdf")).not.toBeInTheDocument();
    expect(
      screen.getByText("Anexar Nota Fiscal").closest("button"),
    ).toBeEnabled();
    expect(screen.getByTestId("numero-nota-fiscal-0")).toHaveValue("NF-555");
  });

  it("permite adicionar bloco adicional, valida NF duplicada, limpa ao alterar etapa e exclui via modal", async () => {
    await renderizarTela();

    await selecionarCronograma("196/2026A");
    await waitFor(() => {
      expect(screen.getByText("Etapa 1 - Parte 1")).toBeInTheDocument();
    });

    const selectEtapa = screen
      .getByTestId("etapa-cronograma")
      .querySelector("select");
    fireEvent.change(selectEtapa, { target: { value: "etapa-1-uuid" } });

    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "12345" },
    });
    await anexarNotaFiscal(0, criarArquivo("nf1.pdf"));

    const botaoAdicionar = screen.getByTestId("botao-adicionar-nota-fiscal");
    expect(botaoAdicionar).toBeEnabled();
    expect(
      screen.queryByTestId("excluir-nota-fiscal-0"),
    ).not.toBeInTheDocument();

    // Adiciona bloco 2
    fireEvent.click(botaoAdicionar);
    expect(screen.getByTestId("bloco-nota-fiscal-1")).toBeInTheDocument();
    expect(screen.getByTestId("excluir-nota-fiscal-1")).toBeEnabled();
    expect(botaoAdicionar).toBeDisabled();

    // Preenche número repetido -> bloqueia botão e mostra erro
    fireEvent.change(screen.getByTestId("numero-nota-fiscal-1"), {
      target: { value: "12345" },
    });
    await anexarNotaFiscal(1, criarArquivo("nf2.pdf"));
    expect(
      screen.getAllByText("Nº da Nota Fiscal já informado.").length,
    ).toBeGreaterThanOrEqual(2);
    expect(botaoAdicionar).toBeDisabled();

    // Corrige para número distinto -> habilita novamente
    fireEvent.change(screen.getByTestId("numero-nota-fiscal-1"), {
      target: { value: "67890" },
    });
    expect(botaoAdicionar).toBeEnabled();

    // Alterar etapa limpa números e anexos das NFs preenchidas
    fireEvent.change(selectEtapa, { target: { value: "etapa-2-uuid" } });
    expect(screen.getByTestId("numero-nota-fiscal-0")).toHaveValue("");
    expect(screen.getByTestId("numero-nota-fiscal-1")).toHaveValue("");
    expect(screen.queryByText("nf1.pdf")).not.toBeInTheDocument();
    expect(screen.queryByText("nf2.pdf")).not.toBeInTheDocument();
    expect(botaoAdicionar).toBeDisabled();

    // Modal de exclusão: cancelar preserva bloco, confirmar remove bloco
    fireEvent.click(screen.getByTestId("excluir-nota-fiscal-1"));
    expect(screen.getByText("Excluir Nota Fiscal")).toBeInTheDocument();
    expect(
      screen.getByText("Deseja realmente excluir a Nota Fiscal?"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Não").closest("button"));
    await waitFor(() => {
      expect(
        screen.queryByText("Deseja realmente excluir a Nota Fiscal?"),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("bloco-nota-fiscal-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("excluir-nota-fiscal-1"));
    fireEvent.click(screen.getByText("Sim").closest("button"));
    await waitFor(() => {
      expect(
        screen.queryByTestId("bloco-nota-fiscal-1"),
      ).not.toBeInTheDocument();
    });
  });

  it("gerencia Outros Documentos (seleção múltipla, contagem, Outros, anexos válidos/inválidos, remoção e desmarcação) e envia com sucesso", async () => {
    await renderizarTela();

    await selecionarCronograma("196/2026A");
    await waitFor(() => {
      expect(screen.getByText("Etapa 1 - Parte 1")).toBeInTheDocument();
    });
    const selectEtapa = screen
      .getByTestId("etapa-cronograma")
      .querySelector("select");
    fireEvent.change(selectEtapa, { target: { value: "etapa-1-uuid" } });
    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-900" },
    });
    await anexarNotaFiscal(0, criarArquivo("nf900.pdf"));

    // Seleciona 2 tipos em Outros Documentos -> exibe "Selecionou 2 documentos"
    await abrirESelecionarOutrosDocumentos([
      "Solicitação de Pagamento",
      "Outros",
    ]);

    expect(screen.getByText("Selecionou 2 documentos")).toBeInTheDocument();
    expect(
      screen.getByTestId("bloco-documento-SOLICITACAO_PAGAMENTO"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("bloco-documento-OUTROS")).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText("Informe a descrição dos documentos."),
    ).toBeEnabled();

    // Tenta anexar arquivo XLSX inválido em Solicitação de Pagamento
    const inputSolicitacao = screen.getByTestId(
      "input-file-SOLICITACAO_PAGAMENTO",
    );
    await act(async () => {
      fireEvent.change(inputSolicitacao, {
        target: {
          files: [
            criarArquivo(
              "planilha.xlsx",
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            ),
          ],
        },
      });
    });
    await waitFor(() => {
      expect(
        screen.getByText("Extensão do arquivo não suportada: XLSX"),
      ).toBeInTheDocument();
    });

    // Anexa múltiplos arquivos válidos em Solicitação de Pagamento
    await act(async () => {
      fireEvent.change(inputSolicitacao, {
        target: {
          files: [
            criarArquivo("solicitacao.pdf"),
            criarArquivo("comprovante.png", "image/png"),
          ],
        },
      });
    });
    await waitFor(() => {
      expect(screen.getByText("solicitacao.pdf")).toBeInTheDocument();
      expect(screen.getByText("comprovante.png")).toBeInTheDocument();
    });

    // Remove apenas um arquivo via lixeira
    const removerComprovante = screen.getByLabelText(
      "Remover anexo comprovante.png",
    );
    expect(removerComprovante).toHaveClass("fa-trash-alt");
    fireEvent.click(removerComprovante);
    expect(screen.queryByText("comprovante.png")).not.toBeInTheDocument();
    expect(screen.getByText("solicitacao.pdf")).toBeInTheDocument();

    // Sem descrição de Outros ou anexo -> Salvar e Enviar permanece desabilitado
    const botaoSalvar = screen.getByText("Salvar e Enviar").closest("button");
    expect(botaoSalvar).toBeDisabled();

    // Preenche descrição e anexo de Outros -> habilita Salvar e Enviar
    fireEvent.change(screen.getByTestId("descricao-documentos"), {
      target: { value: "Planilha comprobatória convertida" },
    });
    await act(async () => {
      fireEvent.change(screen.getByTestId("input-file-OUTROS"), {
        target: { files: [criarArquivo("outro_doc.jpg", "image/jpeg")] },
      });
    });
    await waitFor(() => {
      expect(screen.getByText("outro_doc.jpg")).toBeInTheDocument();
    });
    expect(botaoSalvar).toBeEnabled();

    // Desmarcar Outros remove o bloco e mantém Solicitação de Pagamento pronto
    const itemOutros = screen.getByText("Outros", {
      selector: ".select-item span",
    });
    fireEvent.click(itemOutros);
    expect(
      screen.queryByTestId("bloco-documento-OUTROS"),
    ).not.toBeInTheDocument();
    expect(screen.getByText("solicitacao.pdf")).toBeInTheDocument();
    expect(botaoSalvar).toBeEnabled();

    // Salvar e Enviar envia diretamente (sem modal) e redireciona com toast verde
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });

    await waitFor(() => {
      expect(mock.history.post.length).toBe(1);
    });

    const payloadEnviado = JSON.parse(mock.history.post[0].data);
    expect(payloadEnviado.cronograma).toBe("cronograma-a-uuid");
    expect(payloadEnviado.etapa_cronograma).toBe("etapa-1-uuid");
    expect(payloadEnviado.cronograma_semanal).toBeUndefined();
    expect(payloadEnviado.notas_fiscais).toHaveLength(1);
    expect(payloadEnviado.notas_fiscais[0].numero).toBe("NF-900");
    expect(payloadEnviado.tipos_de_documentos).toHaveLength(1);
    expect(payloadEnviado.tipos_de_documentos[0].tipo_documento).toBe(
      "SOLICITACAO_PAGAMENTO",
    );

    expect(
      await screen.findByText(
        "Documento de Pagamento salvo e enviado com sucesso.",
      ),
    ).toBeInTheDocument();
    expect(mockNavigate).toHaveBeenCalledWith(
      `/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`,
    );
  });

  it("exibe modal ao clicar em Cancelar e permite desistir ou confirmar cancelamento", async () => {
    await renderizarTela();

    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-CANCEL" },
    });

    fireEvent.click(screen.getByText("Cancelar").closest("button"));
    expect(screen.getByText("Cancelar Cadastro")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Deseja realmente cancelar o cadastro dos documentos de pagamento?",
      ),
    ).toBeInTheDocument();

    // Clicar em Não mantém dados preenchidos
    fireEvent.click(screen.getByText("Não").closest("button"));
    await waitFor(() => {
      expect(screen.queryByText("Cancelar Cadastro")).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("numero-nota-fiscal-0")).toHaveValue("NF-CANCEL");
    expect(mockNavigate).not.toHaveBeenCalled();

    // Clicar em Sim redireciona para Documentos de Pagamento
    fireEvent.click(screen.getByText("Cancelar").closest("button"));
    fireEvent.click(screen.getByText("Sim").closest("button"));
    expect(mockNavigate).toHaveBeenCalledWith(
      `/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`,
    );
  });

  it("sincroniza a opção Todos em Outros Documentos e envia cadastro com cronograma P e Outros", async () => {
    await renderizarTela();

    await selecionarCronograma("196/2026P");
    await waitFor(() => {
      expect(screen.getByText("001/2026")).toBeInTheDocument();
    });

    const selectSemanal = screen
      .getByTestId("cronograma-semanal")
      .querySelector("select");
    fireEvent.change(selectSemanal, { target: { value: "semanal-1-uuid" } });

    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-P1" },
    });
    await anexarNotaFiscal(0, criarArquivo("nfp1.pdf"));

    // Adiciona bloco 2 vazio -> botão adicionar desabilita; excluir bloco 2 reabilita botão
    const botaoAdicionar = screen.getByTestId("botao-adicionar-nota-fiscal");
    expect(botaoAdicionar).toBeEnabled();
    fireEvent.click(botaoAdicionar);
    expect(botaoAdicionar).toBeDisabled();
    fireEvent.click(screen.getByTestId("excluir-nota-fiscal-1"));
    fireEvent.click(screen.getByText("Sim").closest("button"));
    await waitFor(() => {
      expect(
        screen.queryByTestId("bloco-nota-fiscal-1"),
      ).not.toBeInTheDocument();
    });
    expect(botaoAdicionar).toBeEnabled();

    // Alterar cronograma semanal limpa NF preenchida
    fireEvent.change(selectSemanal, { target: { value: "semanal-2-uuid" } });
    expect(screen.getByTestId("numero-nota-fiscal-0")).toHaveValue("");
    expect(screen.queryByText("nfp1.pdf")).not.toBeInTheDocument();

    // Repreenche NF para o semanal 2
    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-P2" },
    });
    await anexarNotaFiscal(0, criarArquivo("nfp2.pdf"));

    // Sincronização da opção Todos
    await abrirESelecionarOutrosDocumentos(["Todos"]);
    expect(
      screen.getByTestId("bloco-documento-DECLARACAO_ISENCAO_IMPOSTO_RENDA"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("bloco-documento-OUTROS")).toBeInTheDocument();

    // Desmarcar Todos limpa todos os blocos
    fireEvent.click(
      screen.getByText("Todos", { selector: ".select-item span" }),
    );
    expect(
      screen.queryByTestId("bloco-documento-OUTROS"),
    ).not.toBeInTheDocument();

    // Seleciona apenas Outros com descrição e anexo
    fireEvent.click(
      screen.getByText("Outros", { selector: ".select-item span" }),
    );
    fireEvent.change(screen.getByTestId("descricao-documentos"), {
      target: { value: "Recibo assinado" },
    });
    await act(async () => {
      fireEvent.change(screen.getByTestId("input-file-OUTROS"), {
        target: { files: [criarArquivo("recibo.jpeg", "image/jpeg")] },
      });
    });
    await waitFor(() => {
      expect(screen.getByText("recibo.jpeg")).toBeInTheDocument();
    });

    const botaoSalvar = screen.getByText("Salvar e Enviar").closest("button");
    expect(botaoSalvar).toBeEnabled();
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });

    await waitFor(() => {
      expect(mock.history.post.length).toBe(1);
    });
    const payload = JSON.parse(mock.history.post[0].data);
    expect(payload.cronograma).toBe("cronograma-p-uuid");
    expect(payload.cronograma_semanal).toBe("semanal-2-uuid");
    expect(payload.etapa_cronograma).toBeUndefined();
    expect(payload.tipos_de_documentos[0].tipo_documento).toBe("OUTROS");
    expect(payload.tipos_de_documentos[0].descricao_documento).toBe(
      "Recibo assinado",
    );
  });

  it("limpa seleção ao digitar cronograma inválido, aplica fallback sem sufixo A/P e exibe TagLeveLeite", async () => {
    mock.reset();
    registrarMocksBasePagina();
    mock.onGet(/\/documentos-de-pagamento\/cronogramas\/?/).reply(200, {
      results: [
        {
          uuid: "cronograma-sem-sufixo-a",
          numero: "300/2026",
          nome_produto: "LEITE EM PO",
          programa_leve_leite: true,
          ponto_a_ponto: false,
        },
        {
          uuid: "cronograma-sem-sufixo-p",
          numero: "301/2026",
          nome_produto: "MACA FUJI",
          programa_leve_leite: false,
          ponto_a_ponto: true,
        },
      ],
    });
    mock
      .onGet("/documentos-de-pagamento/opcoes-cronograma/", {
        params: { cronograma_uuid: "cronograma-sem-sufixo-a" },
      })
      .reply(200, {
        tipo: "A",
        nome_produto: "LEITE EM PO",
        programa_leve_leite: true,
        etapas: [
          {
            uuid: "etapa-ll-1",
            etapa: 1,
            parte: 1,
            nome: "Etapa 1 - Parte 1",
          },
        ],
        cronogramas_semanais: [],
      });
    mock
      .onGet("/documentos-de-pagamento/opcoes-cronograma/", {
        params: { cronograma_uuid: "cronograma-sem-sufixo-p" },
      })
      .reply(200, {
        tipo: "P",
        nome_produto: "MACA FUJI",
        programa_leve_leite: false,
        etapas: [],
        cronogramas_semanais: [
          { uuid: "sem-ll-1", numero: "010/2026", nome: "010/2026" },
        ],
      });

    await renderizarTela();

    // Digitar texto sem correspondência antes de selecionar qualquer cronograma mantém estado inicial
    const inputCronograma = screen.getByTestId("cronograma");
    fireEvent.change(inputCronograma, { target: { value: "999" } });
    expect(screen.queryByText("Nº da Etapa - Parte")).not.toBeInTheDocument();

    // Seleciona cronograma sem sufixo (ponto_a_ponto: false -> A) com Leve Leite
    await selecionarCronograma("300/2026");
    await waitFor(() => {
      expect(screen.getByText("Etapa 1 - Parte 1")).toBeInTheDocument();
    });
    expect(screen.getByText("LEVE LEITE - PLL")).toBeInTheDocument();

    // Limpar o campo do cronograma limpa produto e oculta campo dependente
    fireEvent.change(inputCronograma, { target: { value: "" } });
    expect(screen.getByTestId("nome-produto")).toHaveValue("");
    expect(screen.queryByText("Nº da Etapa - Parte")).not.toBeInTheDocument();

    // Seleciona cronograma sem sufixo (ponto_a_ponto: true -> P)
    await selecionarCronograma("301/2026");
    await waitFor(() => {
      expect(screen.getByText("Nº do Cronograma Semanal")).toBeInTheDocument();
      expect(screen.getByText("010/2026")).toBeInTheDocument();
    });
  });

  it("exibe mensagens de erro ao falhar carregamento de cronogramas, opções e envio do formulário", async () => {
    mock.reset();
    registrarMocksBasePagina();
    mock.onGet(/\/documentos-de-pagamento\/cronogramas\/?/).reply(500);

    await renderizarTela();
    expect(await screen.findByText(/Erro interno/i)).toBeInTheDocument();

    cleanup();
    mock.reset();
    registrarMocksBasePagina();
    mock
      .onGet(/\/documentos-de-pagamento\/cronogramas\/?/)
      .reply(200, mockCronogramas);
    mock
      .onGet("/documentos-de-pagamento/opcoes-cronograma/", {
        params: { cronograma_uuid: "cronograma-a-uuid" },
      })
      .replyOnce(500)
      .onGet("/documentos-de-pagamento/opcoes-cronograma/", {
        params: { cronograma_uuid: "cronograma-a-uuid" },
      })
      .reply(200, mockOpcoesA);
    mock
      .onPost(/\/documentos-de-pagamento\/?$/)
      .replyOnce(204)
      .onPost(/\/documentos-de-pagamento\/?$/)
      .replyOnce(500, { detail: "Falha ao gravar documento." });

    await renderizarTela();

    // Primeira tentativa de buscar opções retorna 500
    await selecionarCronograma("196/2026A");
    await waitFor(() => {
      expect(
        mock.history.get.filter((req) =>
          req.url?.includes("opcoes-cronograma"),
        ),
      ).toHaveLength(1);
    });

    // Limpa e seleciona novamente para carregar opções com sucesso
    fireEvent.change(screen.getByTestId("cronograma"), {
      target: { value: "" },
    });
    await selecionarCronograma("196/2026A");
    await waitFor(() => {
      expect(screen.getByText("Etapa 1 - Parte 1")).toBeInTheDocument();
    });

    const selectEtapa = screen
      .getByTestId("etapa-cronograma")
      .querySelector("select");
    fireEvent.change(selectEtapa, { target: { value: "etapa-1-uuid" } });
    fireEvent.change(screen.getByTestId("numero-nota-fiscal-0"), {
      target: { value: "NF-ERR" },
    });
    await anexarNotaFiscal(0, criarArquivo("nferr.pdf"));
    await abrirESelecionarOutrosDocumentos(["Solicitação de Pagamento"]);
    await act(async () => {
      fireEvent.change(screen.getByTestId("input-file-SOLICITACAO_PAGAMENTO"), {
        target: { files: [criarArquivo("sol_err.pdf")] },
      });
    });
    await waitFor(() => {
      expect(screen.getByText("sol_err.pdf")).toBeInTheDocument();
    });

    const botaoSalvar = screen.getByText("Salvar e Enviar").closest("button");
    expect(botaoSalvar).toBeEnabled();

    // Resposta com status inesperado (204) exibe erro genérico e não redireciona
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });
    expect(
      await screen.findByText(
        "Ocorreu um erro ao salvar o Documento de Pagamento.",
      ),
    ).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();

    // Resposta 500 aciona exibeError e mantém na tela
    await act(async () => {
      fireEvent.click(botaoSalvar);
    });
    expect(
      await screen.findByText(/Falha ao gravar documento\./),
    ).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
