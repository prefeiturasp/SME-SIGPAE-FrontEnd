import { saveAs } from "file-saver";
import axios from "./_base";
import { getMensagemDeErro } from "src/helpers/statusErrors";
import { toastError } from "src/components/Shareable/Toast/dialogs";

export interface EmpresaPosRecebimento {
  uuid: string;
  cnpj: string;
  nome_fantasia: string;
  razao_social?: string;
}

export interface ContratoPosRecebimento {
  uuid: string;
  numero: string;
  processo: string;
}

export interface CronogramaPosRecebimento {
  uuid: string;
  numero: string;
}

export interface CronogramaDetalhePosRecebimento {
  uuid: string;
  numero: string;
  produto: string | null;
  processo_sei: string | null;
  unidade_medida: string | null;
  unidade_medida_abreviacao: string | null;
}

export interface FiscalPosRecebimento {
  uuid: string;
  nome: string;
}

export interface TermoRecebimentoProvisorioPayload {
  empresa: string;
  contrato: string;
  cronogramas: string[];
  valor_contrato: string;
  quantidade_total_recebida: string;
  fiscal_1: string;
  fiscal_2: string;
  fiscal_3: string;
  texto_termo: string;
}

interface ResultadoLista<T> {
  results: T[];
}

export const getEmpresasPosRecebimento = async (): Promise<
  ResultadoLista<EmpresaPosRecebimento>
> => {
  try {
    return await axios.get("/terceirizadas/lista-empresas-pos-recebimento/");
  } catch (error) {
    toastError(getMensagemDeErro(error.response.status));
    throw error;
  }
};

export const getContratosPosRecebimento = async (
  empresaId: string,
): Promise<ResultadoLista<ContratoPosRecebimento>> => {
  try {
    return await axios.get("/contratos/lista-contratos-pos-recebimento/", {
      params: { empresa_id: empresaId },
    });
  } catch (error) {
    toastError(getMensagemDeErro(error.response.status));
    throw error;
  }
};

export const getCronogramasPosRecebimento = async (
  contratoId: string,
  empresaId: string,
): Promise<ResultadoLista<CronogramaPosRecebimento>> => {
  try {
    return await axios.get("/cronogramas/lista-cronogramas-pos-recebimento/", {
      params: { contrato_id: contratoId, empresa_id: empresaId },
    });
  } catch (error) {
    toastError(getMensagemDeErro(error.response.status));
    throw error;
  }
};

export const getCronogramaPosRecebimento = async (
  cronogramaId: string,
): Promise<CronogramaDetalhePosRecebimento> => {
  try {
    return await axios.get(
      `/cronogramas/${cronogramaId}/dados-cronograma-pos-recebimento/`,
    );
  } catch (error) {
    toastError(getMensagemDeErro(error.response.status));
    throw error;
  }
};

export const getFiscaisPosRecebimento = async (): Promise<
  ResultadoLista<FiscalPosRecebimento>
> => {
  try {
    return await axios.get("/usuarios/fiscais/");
  } catch (error) {
    toastError(getMensagemDeErro(error.response.status));
    throw error;
  }
};

export const cadastraTermoRecebimentoProvisorio = async (
  payload: TermoRecebimentoProvisorioPayload,
) => {
  try {
    return await axios.post("/pos-recebimento/termos/", payload);
  } catch (error) {
    toastError(getMensagemDeErro(error.response.status));
    throw error;
  }
};

export const listarTermosRecebimentoProvisorio = async (
  params: URLSearchParams,
) => {
  try {
    return await axios.get("/pos-recebimento/termos/", { params });
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};

export const getTermoRecebimentoProvisorio = async (uuid: string) => {
  try {
    return await axios.get(`/pos-recebimento/termos/${uuid}/`);
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
    throw error;
  }
};

export const getTermosPendentesAssinatura = async (
  params?: URLSearchParams,
) => {
  try {
    return await axios.get("/pos-recebimento/termos/pendentes-assinatura/", {
      params,
    });
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};

export const getTermosAssinados = async (params?: URLSearchParams) => {
  try {
    return await axios.get("/pos-recebimento/termos/assinados/", { params });
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};

export const fiscalAssinaTermo = async (uuid: string, password: string) => {
  return await axios.patch(
    `/pos-recebimento/termos/${uuid}/fiscal-assina-termo/`,
    {
      password: password,
    },
    { skipAuthRefresh: true },
  );
};

export const imprimirTermoRecebimentoProvisorio = async (uuid: string) => {
  try {
    const url = `/pos-recebimento/termos/${uuid}/gerar-pdf-termo/`;
    const { data } = await axios.get(url, { responseType: "blob" });
    saveAs(data, `termo_recebimento_provisorio_${uuid}.pdf`);
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};

export interface LoteOcorrenciaMemorandoPayload {
  lote?: string;
  marca?: string;
  data_fabricacao?: string;
  data_validade?: string;
  quantidade_problema_devolucao: string;
}

export interface AnexoOcorrenciaMemorandoPayload {
  nome: string;
  arquivo: string;
}

export interface OcorrenciaMemorandoPayload {
  categoria: string;
  produto: string;
  unidade_medida: string;
  tipo_ocorrencia: string;
  motivo: string;
  descricao_detalhada?: string;
  lotes: LoteOcorrenciaMemorandoPayload[];
  anexos: AnexoOcorrenciaMemorandoPayload[];
}

export interface MemorandoOcorrenciaPayload {
  ocorrencias: OcorrenciaMemorandoPayload[];
}

export const cadastraMemorandoOcorrencia = async (
  payload: MemorandoOcorrenciaPayload,
) => {
  try {
    return await axios.post("/pos-recebimento/memorandos-ocorrencia/", payload);
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
    throw error;
  }
};

export interface OpcaoMemorandoOcorrencia {
  valor: string;
  label: string;
}

export interface OpcoesMemorandoOcorrencia {
  categorias: OpcaoMemorandoOcorrencia[];
  tipos_ocorrencia: OpcaoMemorandoOcorrencia[];
  motivos: OpcaoMemorandoOcorrencia[];
  status?: OpcaoMemorandoOcorrencia[];
  tipos_por_categoria: Record<string, string[]>;
  motivos_por_categoria_e_tipo: Record<string, Record<string, string[]>>;
  motivos_que_exigem_descricao: string[];
  tipos_que_exigem_quantidade_minima: string[];
  quantidade_minima_retirada_kg: number;
  categorias_sem_lote?: string[];
}

export interface MemorandoOcorrenciaListagem {
  uuid: string;
  numero: string;
  categorias: string[];
  produtos: string[];
  tipos_ocorrencia: string[];
  data_registro: string;
  status: string;
  status_display: string;
}

export interface FiltrosMemorandoOcorrencia {
  categoria?: string[];
  produto?: string;
  tipo_ocorrencia?: string[];
  data_inicial?: string;
  data_final?: string;
  status?: string[];
}

export const getOpcoesMemorandoOcorrencia = async () => {
  return await axios.get<OpcoesMemorandoOcorrencia>(
    "/pos-recebimento/memorandos-ocorrencia/opcoes/",
  );
};

export const listarMemorandosOcorrencia = async (
  body: Record<string, any> = {},
) => {
  try {
    return await axios.post(
      "/pos-recebimento/memorandos-ocorrencia/listagem/",
      body,
    );
  } catch (error) {
    toastError(getMensagemDeErro(error.response?.status));
  }
};
