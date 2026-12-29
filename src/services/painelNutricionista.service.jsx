import { API_URL } from "../constants/config";
import { SOLICITACOES } from "./constants";
import { ErrorHandlerFunction } from "./service-helpers";
import axios from "./_base";

const TODAS_SOLICITACOES_NUTRISUPERVISAO_URL = `${API_URL}/nutrisupervisao-solicitacoes`;
const SOLICITACOES_NUTRIMANIFESTACAO_URL = `${API_URL}/nutrimanifestacao-solicitacoes`;

export const getMotivosNegacaoDietaEspecial = async (params) => {
  const url = `/motivos-negacao/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesAutorizadasNutrisupervisao = async (params) => {
  const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.AUTORIZADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesCanceladasNutrisupervisao = async (params) => {
  const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.CANCELADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesNegadasNutrisupervisao = async (params) => {
  const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.NEGADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesComQuestionamentoNutrisupervisao = async (
  params,
) => {
  const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.QUESTIONAMENTOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesPendentesAutorizacaoNutrisupervisaoSemFiltro =
  async (params) => {
    const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.PENDENTES}/`;
    const response = await axios
      .get(url, { params })
      .catch(ErrorHandlerFunction);
    if (response) {
      const data = { data: response.data, status: response.status };
      return data;
    }
  };

export const getSolicitacoesAutorizadasNutrimanifestacao = async (params) => {
  const url = `${SOLICITACOES_NUTRIMANIFESTACAO_URL}/${SOLICITACOES.AUTORIZADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesCanceladasNutrimanifestacao = async (params) => {
  const url = `${SOLICITACOES_NUTRIMANIFESTACAO_URL}/${SOLICITACOES.CANCELADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesNegadasNutrimanifestacao = async (params) => {
  const url = `${SOLICITACOES_NUTRIMANIFESTACAO_URL}/${SOLICITACOES.NEGADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const buscaAnosComDietas = async () => {
  const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.ANOS_COM_DIETAS}/`;
  const response = await axios.get(url).catch(ErrorHandlerFunction);
  if (response) {
    return response.data;
  }
};

export const buscaTotaisRelatorioGerencialDietas = async (params) => {
  const url = `${TODAS_SOLICITACOES_NUTRISUPERVISAO_URL}/${SOLICITACOES.TOTAIS_GERENCIAL_DIETAS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    return response.data;
  }
};
