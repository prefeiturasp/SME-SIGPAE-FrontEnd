import React from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import InputFile from "..";
import { openFile, readerFile } from "../helper";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { ArquivoFormInterface } from "src/interfaces/imr.interface";

jest.mock("../helper", () => ({
  readerFile: jest.fn(),
  openFile: jest.fn(),
}));

jest.mock("src/components/Shareable/Toast/dialogs", () => ({
  toastError: jest.fn(),
  toastSuccess: jest.fn(),
}));

type PropriedadesTeste = {
  quantidadeMaximaArquivos?: number;
  concatenarNovosArquivos?: boolean;
  arquivosPreCarregados?: ArquivoFormInterface[];
};

const criarArquivo = (nome: string) =>
  new File(["%PDF-1.4\n%%EOF"], nome, { type: "application/pdf" });

const arquivoAnterior: ArquivoFormInterface = {
  nome: "anterior.pdf",
  base64: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0Y=",
};

const renderizarCampo = (propriedades: PropriedadesTeste = {}) => {
  const setFiles = jest.fn();

  render(
    <InputFile
      input={{ name: "arquivos", multiple: true }}
      texto="Anexar arquivos"
      accept=".pdf"
      dataTestId="input-arquivos"
      setFiles={setFiles}
      removeFile={jest.fn()}
      {...propriedades}
    />,
  );

  const campo = screen.getByTestId("input-arquivos");
  return { campo, setFiles };
};

const selecionarArquivos = (campo: HTMLElement, arquivos: File[]) => {
  fireEvent.change(campo, { target: { files: arquivos } });
};

describe("Limite opcional de arquivos do InputFile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (readerFile as jest.Mock).mockImplementation((arquivo: File) =>
      Promise.resolve({
        nome: arquivo.name,
        arquivo: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0Y=",
      }),
    );
  });

  it("aceita uma seleção com a quantidade exata do limite", async () => {
    const { campo, setFiles } = renderizarCampo({
      quantidadeMaximaArquivos: 2,
    });

    selecionarArquivos(campo, [
      criarArquivo("um.pdf"),
      criarArquivo("dois.pdf"),
    ]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        expect.objectContaining({ nome: "um.pdf" }),
        expect.objectContaining({ nome: "dois.pdf" }),
      ]);
    });

    expect(screen.getByText("um.pdf")).toBeVisible();
    expect(screen.getByText("dois.pdf")).toBeVisible();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("rejeita uma seleção acima do limite antes de ler os arquivos", () => {
    const { campo, setFiles } = renderizarCampo({
      quantidadeMaximaArquivos: 2,
    });

    selecionarArquivos(campo, [
      criarArquivo("um.pdf"),
      criarArquivo("dois.pdf"),
      criarArquivo("tres.pdf"),
    ]);

    expect(toastError).toHaveBeenCalledWith("Quantidade máxima de arquivos: 2");
    expect(readerFile).not.toHaveBeenCalled();
    expect(setFiles).not.toHaveBeenCalled();
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(screen.queryByText("um.pdf")).not.toBeInTheDocument();
  });

  it("aceita o segundo arquivo ao concatenar até o limite", async () => {
    const { campo, setFiles } = renderizarCampo({
      quantidadeMaximaArquivos: 2,
      concatenarNovosArquivos: true,
      arquivosPreCarregados: [arquivoAnterior],
    });

    selecionarArquivos(campo, [criarArquivo("novo.pdf")]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        arquivoAnterior,
        expect.objectContaining({ nome: "novo.pdf" }),
      ]);
    });

    expect(screen.getByText("anterior.pdf")).toBeVisible();
    expect(screen.getByText("novo.pdf")).toBeVisible();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("preserva os anexos anteriores ao rejeitar uma concatenação acima do limite", () => {
    const { campo, setFiles } = renderizarCampo({
      quantidadeMaximaArquivos: 2,
      concatenarNovosArquivos: true,
      arquivosPreCarregados: [arquivoAnterior],
    });

    selecionarArquivos(campo, [
      criarArquivo("um.pdf"),
      criarArquivo("dois.pdf"),
    ]);

    expect(toastError).toHaveBeenCalledWith("Quantidade máxima de arquivos: 2");
    expect(readerFile).not.toHaveBeenCalled();
    expect(setFiles).not.toHaveBeenCalled();
    expect(screen.getByText("anterior.pdf")).toBeVisible();
    expect(screen.queryByText("um.pdf")).not.toBeInTheDocument();
    expect(screen.queryByText("dois.pdf")).not.toBeInTheDocument();
  });

  it("conta somente os novos arquivos quando não há concatenação", async () => {
    const { campo, setFiles } = renderizarCampo({
      quantidadeMaximaArquivos: 2,
      concatenarNovosArquivos: false,
      arquivosPreCarregados: [arquivoAnterior],
    });

    selecionarArquivos(campo, [
      criarArquivo("um.pdf"),
      criarArquivo("dois.pdf"),
    ]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        expect.objectContaining({ nome: "um.pdf" }),
        expect.objectContaining({ nome: "dois.pdf" }),
      ]);
    });

    expect(screen.queryByText("anterior.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("um.pdf")).toBeVisible();
    expect(screen.getByText("dois.pdf")).toBeVisible();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("aceita mais de dois arquivos quando o limite não é informado", async () => {
    const { campo, setFiles } = renderizarCampo();

    selecionarArquivos(campo, [
      criarArquivo("um.pdf"),
      criarArquivo("dois.pdf"),
      criarArquivo("tres.pdf"),
    ]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        expect.objectContaining({ nome: "um.pdf" }),
        expect.objectContaining({ nome: "dois.pdf" }),
        expect.objectContaining({ nome: "tres.pdf" }),
      ]);
    });

    expect(screen.getByText("tres.pdf")).toBeVisible();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("concatena mais de dois arquivos quando o limite não é informado", async () => {
    const { campo, setFiles } = renderizarCampo({
      concatenarNovosArquivos: true,
      arquivosPreCarregados: [arquivoAnterior],
    });

    selecionarArquivos(campo, [
      criarArquivo("um.pdf"),
      criarArquivo("dois.pdf"),
      criarArquivo("tres.pdf"),
    ]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        arquivoAnterior,
        expect.objectContaining({ nome: "um.pdf" }),
        expect.objectContaining({ nome: "dois.pdf" }),
        expect.objectContaining({ nome: "tres.pdf" }),
      ]);
    });

    expect(screen.getByText("anterior.pdf")).toBeVisible();
    expect(screen.getByText("tres.pdf")).toBeVisible();
    expect(toastError).not.toHaveBeenCalled();
  });

  it("rejeita apenas os arquivos inválidos ao selecionar lote misto e preserva os válidos", async () => {
    const { campo, setFiles } = renderizarCampo();
    const invalido = new File(["dados"], "planilha.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    selecionarArquivos(campo, [criarArquivo("valido.pdf"), invalido]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        expect.objectContaining({ nome: "valido.pdf" }),
      ]);
    });

    expect(toastError).toHaveBeenCalledWith(
      "Extensão do arquivo não suportada: XLSX",
    );
    expect(screen.getByText("valido.pdf")).toBeVisible();
    expect(screen.queryByText("planilha.xlsx")).not.toBeInTheDocument();
  });

  it("respeita iconeRemover e multiple passados diretamente nas props", async () => {
    const setFiles = jest.fn();
    render(
      <InputFile
        input={{ name: "nota" }}
        texto="Anexar Nota Fiscal"
        accept=".pdf"
        dataTestId="input-nota"
        setFiles={setFiles}
        removeFile={jest.fn()}
        multiple={false}
        iconeRemover="fa-times"
        arquivosPreCarregados={[arquivoAnterior]}
      />,
    );

    const campo = screen.getByTestId("input-nota");
    expect(campo).not.toHaveAttribute("multiple");
    expect(screen.getByTestId("delete-file-0")).toHaveClass("fa-times");
  });

  it("valida regras de planilha de medição inicial (PDF + XLS, duplicidade, extensão e tamanho)", async () => {
    const setFiles = jest.fn();
    const criarArquivoComTamanho = (
      nome: string,
      tipo: string,
      tamanho: number,
    ) => {
      const file = new File(["conteudo"], nome, { type: tipo });
      Object.defineProperty(file, "size", { value: tamanho });
      return file;
    };

    const { rerender } = render(
      <InputFile
        input={{ name: "planilha" }}
        texto="Anexar medição"
        dataTestId="input-medicao"
        setFiles={setFiles}
        removeFile={jest.fn()}
        ehPlanilhaMedicaoInicial
        concatenarNovosArquivos
      />,
    );

    const campo = screen.getByTestId("input-medicao");

    // Extensão inválida na medição inicial
    selecionarArquivos(campo, [
      new File(["img"], "foto.png", { type: "image/png" }),
    ]);
    expect(toastError).toHaveBeenCalledWith(
      "Extensão do arquivo não suportada: png",
    );

    // PDF acima de 10 MB
    selecionarArquivos(campo, [
      criarArquivoComTamanho(
        "grande.pdf",
        "application/pdf",
        10 * 1024 * 1024 + 10,
      ),
    ]);
    expect(toastError).toHaveBeenCalledWith("Tamanho máximo: 10MB");

    // XLS acima de 25 MB
    selecionarArquivos(campo, [
      criarArquivoComTamanho(
        "grande.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        25 * 1024 * 1024 + 10,
      ),
    ]);
    expect(toastError).toHaveBeenCalledWith("Tamanho máximo: 25MB");

    // Seleção válida (PDF + XLSX)
    (readerFile as jest.Mock).mockImplementation((arquivo: File) =>
      Promise.resolve({
        nome: arquivo.name,
        arquivo: arquivo.name.endsWith(".xlsx")
          ? "data:application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;base64,UEs="
          : "data:application/pdf;base64,JVBERi0=",
      }),
    );

    selecionarArquivos(campo, [
      criarArquivo("medicao.pdf"),
      new File(["planilha"], "medicao.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    ]);

    await waitFor(() => {
      expect(setFiles).toHaveBeenCalledWith([
        expect.objectContaining({ nome: "medicao.pdf" }),
        expect.objectContaining({ nome: "medicao.xlsx" }),
      ]);
    });

    // Duplicidade de PDF e XLS quando já anexados
    selecionarArquivos(campo, [criarArquivo("outro.pdf")]);
    expect(toastError).toHaveBeenCalledWith(
      "Já existe um arquivo PDF anexado.",
    );

    selecionarArquivos(campo, [
      new File(["planilha"], "outra.xls", {
        type: "application/vnd.ms-excel",
      }),
    ]);
    expect(toastError).toHaveBeenCalledWith("Já existe uma planilha anexada.");

    // Limpa lista ao marcar submitted=true
    rerender(
      <InputFile
        input={{ name: "planilha" }}
        texto="Anexar medição"
        dataTestId="input-medicao"
        setFiles={setFiles}
        removeFile={jest.fn()}
        ehPlanilhaMedicaoInicial
        concatenarNovosArquivos
        submitted
      />,
    );
    expect(screen.queryByText("medicao.pdf")).not.toBeInTheDocument();
  });

  it("valida limites padrão sem limiteTamanho e interações de clique, teclado e permiteExcluir", () => {
    const removeFile = jest.fn();
    const criarArquivoComTamanho = (
      nome: string,
      tipo: string,
      tamanho: number,
    ) => {
      const file = new File(["conteudo"], nome, { type: tipo });
      Object.defineProperty(file, "size", { value: tamanho });
      return file;
    };

    render(
      <InputFile
        input={{ name: "geral", multiple: true }}
        texto="Selecionar"
        dataTestId="input-geral"
        setFiles={jest.fn()}
        removeFile={removeFile}
        arquivosPreCarregados={[arquivoAnterior]}
      />,
    );

    const campo = screen.getByTestId("input-geral");
    const clickSpy = jest.spyOn(campo, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByText("Selecionar").closest("button"));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    clickSpy.mockRestore();

    // PDF > 10 MB e planilha > 25 MB sem limiteTamanho explícito (e sem accept)
    selecionarArquivos(campo, [
      criarArquivoComTamanho(
        "pesado.pdf",
        "application/pdf",
        10 * 1024 * 1024 + 10,
      ),
    ]);
    expect(toastError).toHaveBeenCalledWith(
      "Arquivo PDF superior a 10MB, não é possível fazer o upload",
    );

    selecionarArquivos(campo, [
      criarArquivoComTamanho(
        "pesada.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        25 * 1024 * 1024 + 10,
      ),
    ]);
    expect(toastError).toHaveBeenCalledWith(
      "Arquivo de planilha superior a 25MB, não é possível fazer o upload",
    );

    // Abertura por clique e teclado (Enter / Space)
    const nomeArquivo = screen.getByLabelText("Abrir anexo anterior.pdf");
    fireEvent.click(nomeArquivo);
    fireEvent.keyDown(nomeArquivo, { key: "Enter" });
    fireEvent.keyDown(nomeArquivo, { key: " " });
    expect(openFile).toHaveBeenCalledTimes(3);

    // Remoção por teclado (Enter)
    const botaoRemover = screen.getByTestId("delete-file-0");
    fireEvent.keyDown(botaoRemover, { key: "Enter" });
    expect(removeFile).toHaveBeenCalledWith(0);
  });

  it("omite o botão de exclusão quando permiteExcluir é false", () => {
    render(
      <InputFile
        input={{ name: "somente-leitura" }}
        texto="Anexar"
        dataTestId="input-readonly"
        setFiles={jest.fn()}
        removeFile={jest.fn()}
        permiteExcluir={false}
        arquivosPreCarregados={[arquivoAnterior]}
      />,
    );

    expect(screen.getByText("anterior.pdf")).toBeVisible();
    expect(screen.queryByTestId("delete-file-0")).not.toBeInTheDocument();
  });

  it("permite atualizar a lista de arquivos via ref imperativa", () => {
    const ref = React.createRef<{
      setFiles: (_arquivos: ArquivoFormInterface[]) => void;
    }>();

    render(
      <InputFile
        ref={ref}
        input={{ name: "imperativo" }}
        texto="Anexar"
        dataTestId="input-imperativo"
        setFiles={jest.fn()}
        removeFile={jest.fn()}
      />,
    );

    act(() => {
      ref.current?.setFiles([arquivoAnterior]);
    });

    expect(screen.getByText("anterior.pdf")).toBeVisible();
  });
});
