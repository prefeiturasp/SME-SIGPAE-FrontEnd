import { API_URL } from "../constants/config";
import { SOLICITACOES } from "./constants";
import { ErrorHandlerFunction } from "./service-helpers";
import axios from "./_base";

// TODO: isso pode ser simplificado, igual aos demais painel*.service, mas faltam testes

const TODAS_SOLICITACOES_CODAE_URL = `${API_URL}/codae-solicitacoes`;

export const getSolicitacoesAutorizadasCodae = async (params) => {
  const url = `${TODAS_SOLICITACOES_CODAE_URL}/${SOLICITACOES.AUTORIZADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesCanceladasCodae = async (params) => {
  const url = `${TODAS_SOLICITACOES_CODAE_URL}/${SOLICITACOES.CANCELADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesPendentesAutorizacaoCodaeSemFiltro = async (
  params,
) => {
  const url = `${TODAS_SOLICITACOES_CODAE_URL}/${SOLICITACOES.PENDENTES}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};
export const getSolicitacoesComQuestionamentoCodae = async (params) => {
  const url = `${TODAS_SOLICITACOES_CODAE_URL}/${SOLICITACOES.QUESTIONAMENTOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesPendentesAutorizacaoCODAESecaoPendencias = async (
  filtroAplicado,
  tipoVisao,
  params,
) => {
  const url = `${TODAS_SOLICITACOES_CODAE_URL}/${SOLICITACOES.PENDENTES}/${filtroAplicado}/${tipoVisao}/`;

  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);

  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};

export const getSolicitacoesNegadasCodae = async (params) => {
  const url = `${TODAS_SOLICITACOES_CODAE_URL}/${SOLICITACOES.NEGADOS}/`;
  const response = await axios.get(url, { params }).catch(ErrorHandlerFunction);
  if (response) {
    const data = { data: response.data, status: response.status };
    return data;
  }
};
