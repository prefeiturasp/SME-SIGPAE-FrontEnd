import React, { Component } from "react";

export class Rascunhos extends Component {
  render() {
    const {
      unifiedSolicitationList,
      OnDeleteButtonClicked,
      OnEditButtonClicked,
      form,
    } = this.props;
    const allDaysInfo = unifiedSolicitationList.map(
      (solicitacaoUnificada, index) => {
        const { id_externo, uuid } = solicitacaoUnificada;
        let backgroundColor = "#DADADA";
        const obterDescricaoEscolas = () => {
          if (solicitacaoUnificada.lista_kit_lanche_igual)
            return "Pedido Múltiplo - ";
          if (solicitacaoUnificada.escolas_quantidades.length > 1)
            return (
              solicitacaoUnificada.escolas_quantidades.length + " escolas - "
            );
          return solicitacaoUnificada.escolas_quantidades.length + " escola - ";
        };
        return (
          <div key={id_externo} className="draft bg-white border rounded mt-3">
            <div className="mt-2">
              <label className="bold ms-3">
                Solicitação Unificada {`# ${id_externo}`}
              </label>
              <span
                className="ms-3 p-1 border rounded"
                style={{ background: backgroundColor }}
              >
                RASCUNHO
              </span>
            </div>
            <div className="icon-draft-card float-end">
              Criado em: {solicitacaoUnificada.solicitacao_kit_lanche.criado_em}
              <span
                data-testid={`botao-excluir-rascunho-${index}`}
                onClick={() => OnDeleteButtonClicked(id_externo, uuid)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    OnDeleteButtonClicked(id_externo, uuid);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Excluir rascunho"
              >
                <i className="fas fa-trash" />
              </span>
              <span
                disabled={!this.props.schoolsLoaded}
                data-testid={`botao-editar-rascunho-${index}`}
                onClick={() => OnEditButtonClicked(solicitacaoUnificada, form)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    OnEditButtonClicked(solicitacaoUnificada, form);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Editar rascunho"
              >
                <i className="fas fa-edit" />
              </span>
            </div>
            <div className="ms-3">
              <p>
                {obterDescricaoEscolas()}
                {solicitacaoUnificada.solicitacao_kit_lanche.data}
              </p>
            </div>
          </div>
        );
      },
    );
    return <div>{allDaysInfo}</div>;
  }
}
