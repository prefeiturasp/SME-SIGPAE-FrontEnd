import React from "react";
import { Menu, LeafItem } from "./shared";
import {
  ANALISE_MEMORANDO_OCORRENCIAS,
  MEMORANDO_OCORRENCIAS,
  POS_RECEBIMENTO,
  TERMO_RECEBIMENTO_PROVISORIO,
  PAINEL_ASSINATURA_TERMOS_RECEBIMENTO,
} from "src/configs/constants";
import {
  exibirAnaliseMemorandoOcorrencias,
  usuarioEhDilogQualidade,
  usuarioEhEscola,
} from "src/helpers/utilities";

const MenuPosRecebimento = () => {
  return (
    <Menu
      id="PosRecebimento"
      icon="fa-clipboard-check"
      title="Pós-Recebimento"
      dataTestId="pos-recebimento"
    >
      {usuarioEhEscola() ? (
        <LeafItem
          to={`/${POS_RECEBIMENTO}/${MEMORANDO_OCORRENCIAS}`}
          dataTestId="memorando-ocorrencias"
        >
          Memorando de Ocorrências
        </LeafItem>
      ) : (
        <>
          {usuarioEhDilogQualidade() && (
            <LeafItem
              to={`/${POS_RECEBIMENTO}/${PAINEL_ASSINATURA_TERMOS_RECEBIMENTO}`}
              dataTestId="painel-assinatura-termos-recebimento"
            >
              Painel de Assinaturas
            </LeafItem>
          )}
          <LeafItem
            to={`/${POS_RECEBIMENTO}/${TERMO_RECEBIMENTO_PROVISORIO}`}
            dataTestId="termo-recebimento-provisorio"
          >
            Termo de Recebimento Provisório
          </LeafItem>
          {exibirAnaliseMemorandoOcorrencias() && (
            <LeafItem
              to={`/${POS_RECEBIMENTO}/${ANALISE_MEMORANDO_OCORRENCIAS}`}
              dataTestId="analise-memorando-ocorrencias"
            >
              Análise de Memorando de Ocorrências
            </LeafItem>
          )}
        </>
      )}
    </Menu>
  );
};

export default MenuPosRecebimento;
