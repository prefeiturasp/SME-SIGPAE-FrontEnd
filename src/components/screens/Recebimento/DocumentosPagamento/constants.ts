import { OpcaoTipoDocumentoPagamento } from "./interfaces";

export const OUTROS_DOCUMENTOS_PAGAMENTO_OPTIONS: OpcaoTipoDocumentoPagamento[] =
  [
    {
      value: "DECLARACAO_ISENCAO_IMPOSTO_RENDA",
      label: "Declaração de Isenção de Imposto de Renda",
    },
    {
      value: "SOLICITACAO_PAGAMENTO",
      label: "Solicitação de Pagamento",
    },
    {
      value: "TERMO_RESPONSABILIDADE",
      label: "Termo de Responsabilidade",
    },
    {
      value: "CARTA_CREDITO",
      label: "Carta de Crédito",
    },
    {
      value: "CARTA_JUSTIFICATIVA_NF_APOS_ENTREGA",
      label: "Carta de Justificativa da Emissão da Nota Fiscal Após Entrega",
    },
    {
      value: "OUTROS",
      label: "Outros",
    },
  ];

export const MENSAGEM_DUPLICIDADE_NF = "Nº da Nota Fiscal já informado.";
export const MENSAGEM_ANEXO_SUCESSO = "Documento incluído com sucesso!";
export const MENSAGEM_CADASTRO_SUCESSO =
  "Documento de Pagamento salvo e enviado com sucesso.";
