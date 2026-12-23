import { Arquivo } from "src/interfaces/pre_recebimento.interface";

export type TipoDocumentoPagamentoChoice =
  | "DECLARACAO_ISENCAO_IMPOSTO_RENDA"
  | "SOLICITACAO_PAGAMENTO"
  | "TERMO_RESPONSABILIDADE"
  | "CARTA_CREDITO"
  | "CARTA_JUSTIFICATIVA_NF_APOS_ENTREGA"
  | "OUTROS";

export interface OpcaoTipoDocumentoPagamento {
  value: TipoDocumentoPagamentoChoice;
  label: string;
}

export interface CronogramaDocumentoPagamento {
  uuid: string;
  numero: string;
  nome_produto: string | null;
  programa_leve_leite: boolean;
  ponto_a_ponto?: boolean;
}

export interface OpcaoEtapaCronograma {
  uuid: string;
  etapa: number | null;
  parte: number | null;
  nome: string;
}

export interface OpcaoCronogramaSemanal {
  uuid: string;
  numero: string;
  nome: string;
}

export interface OpcoesCronogramaPagamentoResponse {
  tipo: "A" | "P";
  nome_produto: string | null;
  programa_leve_leite: boolean;
  etapas: OpcaoEtapaCronograma[];
  cronogramas_semanais: OpcaoCronogramaSemanal[];
}

export interface NotaFiscalBlocoState {
  id: number;
  numero: string;
  arquivo: Arquivo | null;
  resetKey: number;
}

export interface DocumentosPagamentoState {
  [key: string]: Arquivo[];
}

export interface NotaFiscalPayload {
  numero: string;
  arquivo: string;
  nome_arquivo: string;
}

export interface TipoDocumentoPagamentoPayload {
  tipo_documento: TipoDocumentoPagamentoChoice;
  descricao_documento?: string;
  arquivos_do_tipo_de_documento: Arquivo[];
}

export interface DocumentoPagamentoPayload {
  cronograma: string;
  etapa_cronograma?: string;
  cronograma_semanal?: string;
  notas_fiscais: NotaFiscalPayload[];
  tipos_de_documentos: TipoDocumentoPagamentoPayload[];
}
