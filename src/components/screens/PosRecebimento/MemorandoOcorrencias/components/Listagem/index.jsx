import React from "react";

import "./styles.scss";

const Listagem = ({ objetos, mensagemVazia, modo }) => {
  const ehAnalise = modo === "analise";

  const renderizarAcoes = () => (
    <div className="d-flex align-items-center acoes-memorando">
      <button
        type="button"
        className="btn-acao-memorando"
        disabled
        title="Visualizar"
        aria-label="Visualizar"
        data-testid="btn-visualizar-memorando"
      >
        <i className="fas fa-eye" />
      </button>
      <button
        type="button"
        className="btn-acao-memorando"
        disabled
        title="Imprimir"
        aria-label="Imprimir"
        data-testid="btn-imprimir-memorando"
      >
        <i className="fas fa-print" />
      </button>
    </div>
  );

  return (
    <div
      className={`listagem-memorando-ocorrencias${ehAnalise ? " modo-analise" : ""}`}
    >
      <header>
        <div className="row mt-2">
          <div className="col-12 px-0">
            <div className="titulo-verde">Ocorrências Registradas</div>
          </div>
        </div>
      </header>

      <article>
        <div className="grid-table header-table">
          {ehAnalise ? (
            <>
              <div>Nº do Memorando</div>
              <div>DRE</div>
              <div>UE</div>
              <div>Categoria</div>
              <div>Produto</div>
              <div>Tipo de Ocorrência</div>
              <div>Status</div>
              <div>Ações</div>
            </>
          ) : (
            <>
              <div>Nº da Ocorrência</div>
              <div>Categoria</div>
              <div>Produto</div>
              <div>Tipo de Ocorrência</div>
              <div>Data do Registro</div>
              <div>Status</div>
              <div>Ações</div>
            </>
          )}
        </div>

        {objetos.length === 0 ? (
          <div className="mensagem-vazia-table" data-testid="mensagem-vazia">
            {mensagemVazia}
          </div>
        ) : (
          objetos.map((objeto) => (
            <div
              key={objeto.uuid}
              className="grid-table body-table"
              data-testid={`linha-memorando-${objeto.uuid}`}
            >
              {ehAnalise ? (
                <>
                  <div>{objeto.numero}</div>
                  <div>{objeto.dre}</div>
                  <div>{objeto.ue}</div>
                  <div>{(objeto.categorias || []).join("; ")}</div>
                  <div>{(objeto.produtos || []).join("; ")}</div>
                  <div>{(objeto.tipos_ocorrencia || []).join("; ")}</div>
                  <div>{objeto.status_display}</div>
                  <div className="p-0 justify-content-center" />
                </>
              ) : (
                <>
                  <div>{objeto.numero}</div>
                  <div>{(objeto.categorias || []).join("; ")}</div>
                  <div>{(objeto.produtos || []).join("; ")}</div>
                  <div>{(objeto.tipos_ocorrencia || []).join("; ")}</div>
                  <div>{objeto.data_registro}</div>
                  <div>{objeto.status_display}</div>
                  <div className="p-0 justify-content-center">
                    {renderizarAcoes()}
                  </div>
                </>
              )}
            </div>
          ))
        )}
      </article>
    </div>
  );
};

export default Listagem;
