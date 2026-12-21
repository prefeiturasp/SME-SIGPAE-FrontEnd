import axios from "../../_base";
import { API_URL } from "src/constants/config";
import { ErrorHandlerFunction } from "../../service-helpers";
import { NovoRelatorioVisitasFormInterface } from "src/interfaces/imr.interface";
import {
  RespostaListagemOcorrenciasDiretorInterface,
  RespostaOcorrenciaDiretorEdicaoInterface,
  ResponseEquipamentoInterface,
  ResponseExportarPDFAssincronoInterface,
  ResponseFormularioSupervisaoTiposOcorrenciasInterface,
  ResponseInsumoInterface,
  ResponseMobiliarioInterface,
  ResponsePeriodosDeVisitaInterface,
  RespostaMaiorFrequenciaMedicaoInterface,
  ResponseReparoEAdaptacaoInterface,
  ResponseUtensilioCozinhaInterface,
  ResponseUtensilioMesaInterface,
} from "src/interfaces/responses.interface";

export const getPeriodosVisita = async () => {
  const url = `${API_URL}/imr/periodos-de-visita/`;
  const response: ResponsePeriodosDeVisitaInterface = await axios
    .get(url)
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const createRascunhoFormularioSupervisao = async (
  params: NovoRelatorioVisitasFormInterface,
) => {
  const url = `${API_URL}/imr/rascunho-formulario-supervisao/`;
  const response = await axios.post(url, params).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const updateRascunhoFormularioSupervisao = async (
  params: NovoRelatorioVisitasFormInterface,
) => {
  const url = `${API_URL}/imr/rascunho-formulario-supervisao/${params.uuid}/`;
  const response = await axios.put(url, params).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const createFormularioSupervisao = async (
  params: NovoRelatorioVisitasFormInterface,
) => {
  const url = `${API_URL}/imr/formulario-supervisao/`;
  const response = await axios.post(url, params).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const updateFormularioSupervisao = async (
  params: NovoRelatorioVisitasFormInterface,
) => {
  const url = `${API_URL}/imr/formulario-supervisao/${params.uuid}/`;
  const response = await axios.put(url, params).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const deleteFormularioSupervisao = async (params: { uuid: string }) => {
  const url = `${API_URL}/imr/rascunho-formulario-supervisao/${params.uuid}/`;
  const response = await axios.delete(url).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getFormularioSupervisao = async (uuid: string) => {
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getRespostasFormularioSupervisao = async (uuid: string) => {
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/respostas/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getRespostasNaoSeAplicaFormularioSupervisao = async (
  uuid: string,
) => {
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/respostas_nao_se_aplica/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const createFormularioDiretor = async (
  params: NovoRelatorioVisitasFormInterface,
) => {
  const url = `${API_URL}/imr/formulario-diretor/`;
  const response = await axios.post(url, params).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const buscarOcorrenciasDiretor = async (parametros: {
  solicitacao_medicao_inicial: string;
  page?: number;
  page_size?: number;
}): Promise<RespostaListagemOcorrenciasDiretorInterface | undefined> => {
  const url = `${API_URL}/imr/formulario-diretor/`;
  const resposta: RespostaListagemOcorrenciasDiretorInterface = await axios
    .get(url, { params: parametros })
    .catch(ErrorHandlerFunction);
  if (resposta) {
    return { data: resposta.data, status: resposta.status };
  }
};

export const buscarOcorrenciaDiretor = async (parametros: {
  uuid: string;
  tipo_ocorrencia: string;
  grupo: number;
}): Promise<RespostaOcorrenciaDiretorEdicaoInterface | undefined> => {
  const url = `${API_URL}/imr/formulario-diretor/${parametros.uuid}/`;
  const resposta: RespostaOcorrenciaDiretorEdicaoInterface = await axios
    .get(url, {
      params: {
        tipo_ocorrencia: parametros.tipo_ocorrencia,
        grupo: parametros.grupo,
      },
    })
    .catch(ErrorHandlerFunction);
  if (resposta) {
    return { data: resposta.data, status: resposta.status };
  }
};

export const atualizarOcorrenciaDiretor = async (parametros: {
  uuid: string;
  tipo_ocorrencia: string;
  grupo: number;
  data: string;
  ocorrencias: Array<{
    parametrizacao: string;
    grupo: number;
    resposta: unknown;
    tipoOcorrencia?: string;
  }>;
}): Promise<RespostaOcorrenciaDiretorEdicaoInterface | undefined> => {
  const { uuid, ...dados } = parametros;
  const url = `${API_URL}/imr/formulario-diretor/${uuid}/`;
  const resposta: RespostaOcorrenciaDiretorEdicaoInterface = await axios
    .put(url, dados)
    .catch(ErrorHandlerFunction);
  if (resposta) {
    return { data: resposta.data, status: resposta.status };
  }
};

export const excluirOcorrenciaDiretor = async (parametros: {
  uuid: string;
  tipo_ocorrencia: string;
  grupo: number;
}): Promise<{ data: unknown; status: number } | undefined> => {
  const url = `${API_URL}/imr/formulario-diretor/${parametros.uuid}/`;
  const resposta: { data: unknown; status: number } = await axios
    .delete(url, {
      params: {
        tipo_ocorrencia: parametros.tipo_ocorrencia,
        grupo: parametros.grupo,
      },
    })
    .catch(ErrorHandlerFunction);
  if (resposta) {
    return { data: resposta.data, status: resposta.status };
  }
};

export const getTiposOcorrenciaPorEditalNutrisupervisao = async (params: {
  edital_uuid: string;
  escola_uuid: string;
}) => {
  const url = `${API_URL}/imr/formulario-supervisao/tipos-ocorrencias/`;
  const response: ResponseFormularioSupervisaoTiposOcorrenciasInterface =
    await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getTiposOcorrenciaPorEditalDiretor = async (params: {
  edital_uuid: string;
}) => {
  const url = `${API_URL}/imr/formulario-diretor/tipos-ocorrencias/`;
  const response: ResponseFormularioSupervisaoTiposOcorrenciasInterface =
    await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getUtensiliosCozinha = async (params: { edital_uuid: string }) => {
  const url = `${API_URL}/imr/utensilios-cozinha/`;
  const response: ResponseUtensilioCozinhaInterface = await axios
    .get(url, { params })
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getUtensiliosMesa = async (params: { edital_uuid: string }) => {
  const url = `${API_URL}/imr/utensilios-mesa/`;
  const response: ResponseUtensilioMesaInterface = await axios
    .get(url, { params })
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getEquipamentos = async (params: { edital_uuid: string }) => {
  const url = `${API_URL}/imr/equipamentos/`;
  const response: ResponseEquipamentoInterface = await axios
    .get(url, { params })
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getMobiliarios = async (params: { edital_uuid: string }) => {
  const url = `${API_URL}/imr/mobiliarios/`;
  const response: ResponseMobiliarioInterface = await axios
    .get(url, { params })
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getReparosEAdaptacoes = async (params: {
  edital_uuid: string;
}) => {
  const url = `${API_URL}/imr/reparos-e-adaptacoes/`;
  const response: ResponseReparoEAdaptacaoInterface = await axios
    .get(url, { params })
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getInsumos = async (params: { edital_uuid: string }) => {
  const url = `${API_URL}/imr/insumos/`;
  const response: ResponseInsumoInterface = await axios
    .get(url, { params })
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getComentariosFormularioSupervisao = async (uuid: string) => {
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/comentarios/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    return { data: response.data, status: response.status };
  }
};

export const createComentarioFormularioSupervisao = async (params: {
  uuid: string;
  tipo_ocorrencia: string;
  grupo: number;
  comentario: string;
}) => {
  const { uuid, ...dados } = params;
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/comentarios/`;
  const response = await axios.post(url, dados).catch(ErrorHandlerFunction);
  if (response) {
    return { data: response.data, status: response.status };
  }
};

export const finalizarAnaliseFormularioSupervisao = async (uuid: string) => {
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/finalizar-analise/`;
  const response = await axios.post(url).catch(ErrorHandlerFunction);
  if (response) {
    return { data: response.data, status: response.status };
  }
};

export const exportarPDFRelatorioFiscalizacao = async (params: {
  uuid: string;
}) => {
  const url = `${API_URL}/imr/formulario-supervisao/${params.uuid}/relatorio-pdf/`;
  const response: ResponseExportarPDFAssincronoInterface = await axios
    .get(url)
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const exportarPDFRelatorioNotificacao = async (uuid: string) => {
  const url = `${API_URL}/imr/formulario-supervisao/${uuid}/gerar-relatorio-notificacoes/`;
  const response: ResponseExportarPDFAssincronoInterface = await axios
    .get(url)
    .catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const buscarMaiorFrequenciaMedicao = async (escolaUuid: string) => {
  const url = `${API_URL}/imr/formulario-supervisao/maior-frequencia/`;
  const resposta: RespostaMaiorFrequenciaMedicaoInterface = await axios
    .get(url, { params: { escola_uuid: escolaUuid } })
    .catch(ErrorHandlerFunction);
  if (resposta) {
    const dados = { data: resposta.data, status: resposta.status };
    return dados;
  }
};
