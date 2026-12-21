import { saveAs } from "file-saver";
import { corrigeLinkAnexo } from "src/helpers/utilities";
import { ArquivoFormInterface } from "src/interfaces/imr.interface";
import axios from "src/services/_base";

export const baixarAnexoOcorrencia = async (
  arquivo: ArquivoFormInterface,
): Promise<void> => {
  const origem = arquivo.base64 || arquivo.arquivo;

  if (!origem) {
    throw new Error("O arquivo não possui conteúdo ou endereço para download.");
  }

  let conteudo: Blob;

  if (origem.startsWith("data:")) {
    const resposta = await fetch(origem);
    conteudo = await resposta.blob();
  } else {
    const resposta = await axios.get(corrigeLinkAnexo(origem), {
      responseType: "blob",
    });
    conteudo = resposta.data;
  }

  saveAs(conteudo, arquivo.nome);
};
