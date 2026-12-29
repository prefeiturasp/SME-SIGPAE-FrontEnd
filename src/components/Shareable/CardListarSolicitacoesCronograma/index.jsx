import React from "react";
import { NavLink } from "react-router-dom";
import "./style.scss";
import { Tooltip } from "antd";
import { ehFLV } from "src/helpers/preRecebimento";

export default ({
  tipo,
  icone,
  titulo,
  solicitacoes,
  exibirTooltip = false,
}) => {
  return (
    <>
      <div className={`card card-list-panel card-colored ${tipo} mb-4 me-4`}>
        <div className="card-title-status">
          <i className={"fas " + icone} />
          {titulo}
          <span className="float-end pe-4">Data/Hora</span>
        </div>
        <hr />
        <div className="card-body card-body-sme">
          <div className="card-listagem-solicitacoes">
            {solicitacoes &&
              solicitacoes.map((value, key) => {
                const ehPontoAPontoOuFlv =
                  Boolean(value.ponto_a_ponto) ||
                  value.tipo_entrega === "PONTO_A_PONTO" ||
                  Boolean(value.eh_ficha_tecnica_flv) ||
                  ehFLV(value.categoria);

                let classeDestaque;
                if (ehPontoAPontoOuFlv) {
                  classeDestaque = "categoria-na-cor-verde";
                } else if (value.programa_leve_leite) {
                  classeDestaque = "programa-leve-leite";
                } else {
                  classeDestaque = "";
                }

                return (
                  <div key={key} className="row">
                    <div className="col-9">
                      {exibirTooltip ? (
                        <Tooltip
                          placement="topLeft"
                          title={value.textoCompleto}
                        >
                          <NavLink to={value.link}>
                            <p className={`data ms-4 ${classeDestaque}`}>
                              {value.texto}
                            </p>
                          </NavLink>
                        </Tooltip>
                      ) : (
                        <NavLink to={value.link}>
                          <p className={`data ms-4 ${classeDestaque}`}>
                            {value.texto}
                          </p>
                        </NavLink>
                      )}
                    </div>
                    <span
                      className={`date-time col-3 text-end ${classeDestaque}`}
                    >
                      {value.data}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
        <div className="pb-3" />
      </div>
    </>
  );
};
