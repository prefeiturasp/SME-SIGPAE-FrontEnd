import { saveAs } from "file-saver";
import axios from "src/services/_base";
import { baixarAnexoOcorrencia } from "src/services/medicaoInicial/anexosOcorrencia.service";

jest.mock("file-saver", () => ({ saveAs: jest.fn() }));

jest.mock("src/services/_base", () => ({
  __esModule: true,
  default: { get: jest.fn() },
}));

jest.mock("src/helpers/utilities", () => ({
  corrigeLinkAnexo: jest.fn((endereco: string) => endereco),
}));

const obterArquivoMock = axios.get as jest.Mock;

describe("Download de anexos de ocorrências", () => {
  let buscarConteudoMock: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    buscarConteudoMock = jest.spyOn(global, "fetch");
  });

  afterEach(() => {
    buscarConteudoMock.mockRestore();
  });

  it.each([
    ["pdf", "application/pdf"],
    [
      "xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
  ])("salva o arquivo local %s com o nome original", async (extensao, tipo) => {
    const nome = `Ocorrências setembro.${extensao}`;
    const origem = `data:${tipo};base64,${btoa("Conteúdo de teste")}`;
    const conteudo = new Blob(["Conteúdo de teste"], { type: tipo });
    buscarConteudoMock.mockResolvedValueOnce({
      blob: jest.fn().mockResolvedValue(conteudo),
    });

    await baixarAnexoOcorrencia({ nome, base64: origem });

    expect(buscarConteudoMock).toHaveBeenCalledWith(origem);
    expect(obterArquivoMock).not.toHaveBeenCalled();
    expect(saveAs).toHaveBeenCalledTimes(1);
    expect(saveAs).toHaveBeenCalledWith(conteudo, nome);
  });

  it.each([
    ["pdf", "application/pdf"],
    [
      "xlsx",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ],
  ])(
    "salva o arquivo remoto %s com o nome original",
    async (extensao, tipo) => {
      const nome = `Ocorrências setembro.${extensao}`;
      const endereco = `http://localhost:8000/media/5ec9304b-544e-4c71-8cd2-2558b479a905.${extensao}`;
      const conteudo = new Blob(["Conteúdo de teste"], { type: tipo });
      obterArquivoMock.mockResolvedValueOnce({ data: conteudo });

      await baixarAnexoOcorrencia({ nome, base64: "", arquivo: endereco });

      expect(obterArquivoMock).toHaveBeenCalledWith(endereco, {
        responseType: "blob",
      });
      expect(buscarConteudoMock).not.toHaveBeenCalled();
      expect(saveAs).toHaveBeenCalledTimes(1);
      expect(saveAs).toHaveBeenCalledWith(conteudo, nome);
    },
  );

  it("não salva o arquivo quando a requisição remota falha", async () => {
    const erro = new Error("Falha ao buscar arquivo");
    obterArquivoMock.mockRejectedValueOnce(erro);

    await expect(
      baixarAnexoOcorrencia({
        nome: "ocorrencias.pdf",
        arquivo: "http://localhost:8000/media/ocorrencias.pdf",
        base64: "",
      }),
    ).rejects.toBe(erro);

    expect(saveAs).not.toHaveBeenCalled();
  });

  it("não salva o arquivo quando a leitura do conteúdo local falha", async () => {
    const erro = new Error("Falha ao ler conteúdo");
    buscarConteudoMock.mockRejectedValueOnce(erro);

    await expect(
      baixarAnexoOcorrencia({
        nome: "ocorrencias.pdf",
        base64: "data:application/pdf;base64,JVBERi0xLjQKJSVFT0Y=",
      }),
    ).rejects.toBe(erro);

    expect(obterArquivoMock).not.toHaveBeenCalled();
    expect(saveAs).not.toHaveBeenCalled();
  });

  it("rejeita anexos sem conteúdo e sem endereço", async () => {
    await expect(
      baixarAnexoOcorrencia({ nome: "ocorrencias.pdf", base64: "" }),
    ).rejects.toThrow(
      "O arquivo não possui conteúdo ou endereço para download.",
    );

    expect(buscarConteudoMock).not.toHaveBeenCalled();
    expect(obterArquivoMock).not.toHaveBeenCalled();
    expect(saveAs).not.toHaveBeenCalled();
  });
});
