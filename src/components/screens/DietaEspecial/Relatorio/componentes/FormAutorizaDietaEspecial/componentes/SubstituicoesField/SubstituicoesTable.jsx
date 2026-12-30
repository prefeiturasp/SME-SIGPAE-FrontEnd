import React from "react";

const SubstituicoesTable = (substituicoes) => {
  return (
    <div className="row">
      <div className="col-md-12">
        <p className="mt-3 label">Lista de Substituições</p>
        <table className="table table-bordered table-alimentacao">
          <thead>
            <tr className="table-head-alimentacao">
              <th>Alimento</th>
              <th>Isenção/Substituição</th>
              <th>Alimento/Ingrediente</th>
            </tr>
          </thead>
          <tbody>
            {substituicoes.substituicoes.map((substituicao) => {
              return (
                <tr key={substituicao.id} className="table-body-alimentacao">
                  <td>{substituicao.alimento.nome}</td>
                  <td>{substituicao.tipo === "I" ? "Isento" : "Substituir"}</td>
                  <td>
                    <ul>
                      {substituicao.alimentos_substitutos.map((alimento) => {
                        return <li key={alimento.uuid}>{alimento.nome}</li>;
                      })}
                      {substituicao.substitutos.map((alimento, idxAlimento) => {
                        return <li key={idxAlimento}>{alimento.nome}</li>;
                      })}
                    </ul>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SubstituicoesTable;
