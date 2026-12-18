import React from "react";
import { FluxoDeStatus } from "src/components/Shareable/FluxoDeStatus";
import {
  fluxoDietaEspecialPartindoEscola,
  formatarFluxoDietaEspecial,
} from "src/components/Shareable/FluxoDeStatus/helper";

const FluxoDeStatusDieta = ({
  logs,
  eh_importado = false,
  dieta_origem,
  nome_escola_dieta_origem,
}) => {
  return (
    <div className="row mb-3">
      <div className="col-12">
        <FluxoDeStatus
          listaDeStatus={logs}
          fluxo={
            logs.find(
              (log) =>
                log.status_evento_explicacao ===
                "Escola solicitou cancelamento",
            ) !== undefined
              ? formatarFluxoDietaEspecial()
              : fluxoDietaEspecialPartindoEscola
          }
          eh_importado={eh_importado}
          eh_dieta_especial={true}
          nome_escola_origem={dieta_origem ? nome_escola_dieta_origem : null}
        />
      </div>
    </div>
  );
};

export default FluxoDeStatusDieta;
