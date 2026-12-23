import React from "react";

import Breadcrumb from "src/components/Shareable/Breadcrumb";
import Page from "src/components/Shareable/Page/Page";
import MemorandoOcorrencias from "src/components/screens/PosRecebimento/MemorandoOcorrencias";
import { HOME } from "src/constants/config";
import {
  ANALISE_MEMORANDO_OCORRENCIAS,
  POS_RECEBIMENTO,
} from "src/configs/constants";

const atual = {
  href: `/${POS_RECEBIMENTO}/${ANALISE_MEMORANDO_OCORRENCIAS}`,
  titulo: "Análise de Memorando de Ocorrências",
};

const anteriores = [
  {
    href: "/",
    titulo: "Pós-Recebimento",
  },
];

export default () => (
  <Page botaoVoltar voltarPara="/" titulo={atual.titulo}>
    <Breadcrumb home={HOME} atual={atual} anteriores={anteriores} />
    <MemorandoOcorrencias modo="analise" />
  </Page>
);
