import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import InputFile from "..";
import { readerFile } from "../helper";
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
});
