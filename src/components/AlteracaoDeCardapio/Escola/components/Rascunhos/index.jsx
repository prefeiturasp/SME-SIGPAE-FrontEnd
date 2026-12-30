import { useEffect, useRef } from "react";

const formatarDatas = ({ data, data_inicial, data_final, alterar_dia }) => {
  if (data) return `Dia: ${data}`;
  if (data_inicial === data_final) return `Dia: ${data_inicial || alterar_dia}`;
  return `De ${data_inicial} a ${data_final}`;
};

export const Rascunhos = ({ ...props }) => {
  const { rascunhos, removerRascunho, carregarRascunho, form, values } = props;

  const botoesRemover = useRef([]);
  const remocao = useRef(null);

  // Mantém o foco na posição do rascunho excluído para quem navega pelo teclado.
  useEffect(() => {
    if (!remocao.current) return;
    const { uuid, indice } = remocao.current;
    remocao.current = null;
    const foiExcluido = !rascunhos?.some((rascunho) => rascunho.uuid === uuid);
    if (foiExcluido && document.activeElement === document.body) {
      botoesRemover.current[indice]?.focus({ preventScroll: true });
    }
  }, [rascunhos]);

  return rascunhos?.map((alteracaoDeCardapio, indice) => {
    const { uuid, id_externo } = alteracaoDeCardapio;
    let backgroundColor =
      alteracaoDeCardapio.status === "SALVO" ? "#82B7E8" : "#DADADA";
    return (
      <div key={uuid} className="bg-white border rounded mt-3">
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
            ref={(botao) => {
              botoesRemover.current[indice] = botao;
            }}
            onClick={() => {
              remocao.current = { uuid, indice };
              removerRascunho(id_externo, uuid, form);
            }}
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
