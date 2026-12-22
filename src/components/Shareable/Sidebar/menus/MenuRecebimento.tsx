import React from "react";
import { Menu, LeafItem, SubMenu } from "./shared";
import {
  AJUSTE_SALDO_LAUDO,
  DOCUMENTOS_PAGAMENTO,
  RECEBIMENTO,
  QUESTOES_POR_PRODUTO,
  FICHA_RECEBIMENTO,
  RELATORIO_DOCUMENTOS_RECEBIMENTO,
} from "src/configs/constants";
import {
  usuarioEhCodaeDilog,
  usuarioEhEmpresaFornecedor,
  usuarioEhRecebimento,
} from "src/helpers/utilities";

const MenuRecebimento = ({ activeMenu, onSubmenuClick }) => {
  return (
    <Menu id="Recebimento" icon="fa-clipboard-list" title={"Recebimento"}>
      {usuarioEhRecebimento() && (
        <>
          <LeafItem to={`/${RECEBIMENTO}/${QUESTOES_POR_PRODUTO}`}>
            Questões por Produto
          </LeafItem>
          <LeafItem to={`/${RECEBIMENTO}/${AJUSTE_SALDO_LAUDO}`}>
            Ajuste de Saldo do Laudo
          </LeafItem>
        </>
      )}
      {!usuarioEhEmpresaFornecedor() && (
        <LeafItem to={`/${RECEBIMENTO}/${FICHA_RECEBIMENTO}`}>
          Ficha de Recebimento
        </LeafItem>
      )}
      {usuarioEhEmpresaFornecedor() && (
        <LeafItem to={`/${RECEBIMENTO}/${DOCUMENTOS_PAGAMENTO}`}>
          Documentos de Pagamento
        </LeafItem>
      )}
      {(usuarioEhRecebimento() || usuarioEhCodaeDilog()) && (
        <SubMenu
          icon="fa-chevron-down"
          onClick={onSubmenuClick}
          title="Relatórios"
          activeMenu={activeMenu}
          dataTestId="relatorios-recebimento"
        >
          <LeafItem to={`/${RECEBIMENTO}/${RELATORIO_DOCUMENTOS_RECEBIMENTO}/`}>
            Documentos de Recebimento
          </LeafItem>
        </SubMenu>
      )}
    </Menu>
  );
};

export default MenuRecebimento;
