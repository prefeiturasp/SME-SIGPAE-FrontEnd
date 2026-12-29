import React, { useState } from "react";
import { Field, Form } from "react-final-form";
import { Collapse } from "react-collapse";
import "./style.scss";
import Botao from "../Botao";
import { BUTTON_TYPE, BUTTON_STYLE, BUTTON_ICON } from "../Botao/constants";
import { ToggleExpandir } from "../ToggleExpandir";

export const CardHistorico = ({
  titulo,
  ultimaColunaLabel,
  pedidos,
  onSubmit = () => {},
}) => {
  const [collapsed, setCollapsed] = useState(true);

  return (
    <div className="card card-history mt-3">
      <div className="card-header">
        <div className="row">
          <div className="col-11">
            <i className="fas fa-history me-2" />
            {titulo}
          </div>
          <div className="ps-5 col-1">
            <ToggleExpandir
              onClick={() => setCollapsed(!collapsed)}
              ativo={!collapsed}
            />
          </div>
        </div>
      </div>
      <Collapse isOpened={!collapsed}>
        <div className="card-body">
          <Form
            onSubmit={onSubmit}
            render={({ handleSubmit, form, values }) => {
              const selecionarTodos = () => {
                const novoValor = !values.selecionar_todos;
                if (pedidos) {
                  pedidos.forEach((pedido) => {
                    form.change(`check_${pedido.uuid}`, novoValor);
                  });
                }
                form.change("selecionar_todos", novoValor);
              };

              return (
                <form onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-12 select-all">
                      <label
                        htmlFor="selecionar_todos"
                        className="checkbox-label"
                      >
                        <Field
                          component="input"
                          type="checkbox"
                          name="selecionar_todos"
                        />
                        <span
                          onClick={selecionarTodos}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              selecionarTodos();
                            }
                          }}
                          tabIndex={0}
                          className="checkbox-custom"
                        />
                        {"Selecionar todos"}
                      </label>
                      <div className="float-end">
                        <Botao
                          type={BUTTON_TYPE.BUTTON}
                          style={BUTTON_STYLE.BLUE}
                          title="Imprimir solicitações selecionadas"
                          icon={BUTTON_ICON.PRINT}
                          className="float-end"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="pb-3" />
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Nº Solicitação</th>
                        <th>Escola</th>
                        <th>
                          {ultimaColunaLabel ||
                            "Quantidade de Alimentações Solicitadas"}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pedidos &&
                        pedidos.map((pedido, key) => {
                          return (
                            <tr key={key}>
                              <td className="td-check">
                                <label
                                  htmlFor={`check_${pedido.uuid}`}
                                  className="checkbox-label"
                                >
                                  <Field
                                    component="input"
                                    type="checkbox"
                                    name={`check_${pedido.uuid}`}
                                  />
                                  <span
                                    onClick={() =>
                                      form.change(`check_${pedido.uuid}`, true)
                                    }
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        form.change(
                                          `check_${pedido.uuid}`,
                                          true,
                                        );
                                      }
                                    }}
                                    tabIndex={0}
                                    className="checkbox-custom"
                                  />
                                </label>
                                {pedido.id_externo}
                              </td>
                              <td>{pedido.escola.nome}</td>
                              <td>{pedido.data_inicial}</td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </form>
              );
            }}
          />
        </div>
      </Collapse>
    </div>
  );
};

export default CardHistorico;
