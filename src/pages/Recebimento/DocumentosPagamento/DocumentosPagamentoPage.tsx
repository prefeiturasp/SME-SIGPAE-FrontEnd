import React from "react";
import Breadcrumb from "src/components/Shareable/Breadcrumb";
import Page from "src/components/Shareable/Page/Page";
import DocumentosPagamento from "src/components/screens/Recebimento/DocumentosPagamento";
import { DOCUMENTOS_PAGAMENTO, RECEBIMENTO } from "src/configs/constants";
import { HOME } from "src/constants/config";

const atual = {
  href: `/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`,
  titulo: "Documentos de Pagamento",
};

const anteriores = [
  {
    href: `/`,
    titulo: "Recebimento",
  },
];

export const DocumentosPagamentoPage: React.FC = () => (
  <Page botaoVoltar voltarPara="/" titulo={atual.titulo}>
    <Breadcrumb home={HOME} atual={atual} anteriores={anteriores} />
    <DocumentosPagamento />
  </Page>
);

export default DocumentosPagamentoPage;
