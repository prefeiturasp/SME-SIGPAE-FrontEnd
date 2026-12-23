import React from "react";
import Breadcrumb from "src/components/Shareable/Breadcrumb";
import Page from "src/components/Shareable/Page/Page";
import CadastrarDocumentosPagamento from "src/components/screens/Recebimento/DocumentosPagamento/components/Cadastrar";
import {
  CADASTRO_DOCUMENTOS_PAGAMENTO,
  DOCUMENTOS_PAGAMENTO,
  RECEBIMENTO,
} from "src/configs/constants";
import { HOME } from "src/constants/config";

const atual = {
  href: `/${RECEBIMENTO}/${CADASTRO_DOCUMENTOS_PAGAMENTO}`,
  titulo: "Cadastrar Documentos de Pagamento",
};

const anteriores = [
  {
    href: `/`,
    titulo: "Recebimento",
  },
];

export const CadastroDocumentosPagamentoPage: React.FC = () => (
  <Page
    botaoVoltar
    voltarPara={`/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`}
    titulo={atual.titulo}
  >
    <Breadcrumb home={HOME} atual={atual} anteriores={anteriores} />
    <CadastrarDocumentosPagamento />
  </Page>
);

export default CadastroDocumentosPagamentoPage;
