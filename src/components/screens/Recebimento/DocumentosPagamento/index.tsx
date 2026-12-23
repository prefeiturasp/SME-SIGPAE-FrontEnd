import React from "react";
import { NavLink } from "react-router-dom";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import {
  CADASTRO_DOCUMENTOS_PAGAMENTO,
  RECEBIMENTO,
} from "src/configs/constants";
import "./styles.scss";

export const DocumentosPagamento: React.FC = () => {
  return (
    <div className="card mt-3 card-documentos-pagamento">
      <div className="card-body documentos-pagamento">
        <div className="pt-2 pb-2">
          <NavLink to={`/${RECEBIMENTO}/${CADASTRO_DOCUMENTOS_PAGAMENTO}`}>
            <Botao
              texto="Cadastrar Pagamentos"
              type={BUTTON_TYPE.BUTTON}
              style={BUTTON_STYLE.GREEN}
            />
          </NavLink>
        </div>
      </div>
    </div>
  );
};

export default DocumentosPagamento;
