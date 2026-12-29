const formatarDatas = ({ data, data_inicial, data_final, alterar_dia }) => {
  if (data) return `Dia: ${data}`;
  if (data_inicial === data_final) return `Dia: ${data_inicial || alterar_dia}`;
  return `De ${data_inicial} a ${data_final}`;
};

export const Rascunhos = ({ ...props }) => {
  const { rascunhos, removerRascunho, carregarRascunho, form, values } = props;

  return rascunhos?.map((alteracaoDeCardapio, key) => {
    const { uuid, id_externo } = alteracaoDeCardapio;
    let backgroundColor =
      alteracaoDeCardapio.status === "SALVO" ? "#82B7E8" : "#DADADA";
    return (
      <div key={key} className="bg-white border rounded mt-3">
        <div className="mt-2">
          <label className="bold ms-3">
            {`Alteração do Tipo de Alimentação # ${id_externo}`}
          </label>
          <span
            className="ms-3 p-1 border rounded"
            style={{ background: backgroundColor }}
          >
            {alteracaoDeCardapio.status}
          </span>
        </div>
        <div className="icon-draft-card float-end">
          Salvo em: {alteracaoDeCardapio.criado_em}
          <button
            type="button"
            data-testid="botao-remover-rascunho"
            onClick={() => removerRascunho(id_externo, uuid, form)}
          >
            <i className="fas fa-trash" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-testid="botao-carregar-rascunho"
            onClick={() => carregarRascunho(alteracaoDeCardapio, form, values)}
          >
            <i className="fas fa-edit" aria-hidden="true" />
          </button>
        </div>
        <div className="ms-3">
          <p>{formatarDatas(alteracaoDeCardapio)}</p>
        </div>
      </div>
    );
  });
};
