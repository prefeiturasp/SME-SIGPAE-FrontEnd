import HTTP_STATUS from "http-status-codes";
import React, { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { ComentarioRelatorioFiscalizacaoInterface } from "src/interfaces/imr.interface";
import { createComentarioFormularioSupervisao } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import "./styles.scss";

const LIMITE_CARACTERES_COMENTARIO = 1000;

type ModalComentariosType = {
  show: boolean;
  handleClose: () => void;
  formularioUuid: string;
  tipoOcorrencia: string;
  grupo: number;
  comentarios: Array<ComentarioRelatorioFiscalizacaoInterface>;
  onComentarioSalvo: (
    _comentario: ComentarioRelatorioFiscalizacaoInterface,
  ) => void;
};

const obterIniciais = (nome: string): string => {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");
};

const obterNomeUsuarioLogado = (): string | null => {
  const nome = localStorage.getItem("nome");
  if (!nome) return null;

  try {
    return JSON.parse(nome);
  } catch {
    return nome;
  }
};

export const ModalComentarios = ({
  show,
  handleClose,
  formularioUuid,
  tipoOcorrencia,
  grupo,
  comentarios,
  onComentarioSalvo,
}: ModalComentariosType) => {
  const [comentario, setComentario] = useState("");
  const [comentarioSelecionado, setComentarioSelecionado] =
    useState<ComentarioRelatorioFiscalizacaoInterface | null>(null);
  const [salvando, setSalvando] = useState(false);
  const nomeUsuarioLogado = obterNomeUsuarioLogado();

  useEffect(() => {
    if (!show) {
      setComentario("");
      setComentarioSelecionado(null);
    }
  }, [show]);

  const salvarComentario = async () => {
    if (salvando) return;
    setSalvando(true);
    const response = await createComentarioFormularioSupervisao({
      uuid: formularioUuid,
      tipo_ocorrencia: tipoOcorrencia,
      grupo,
      comentario,
    });
    setSalvando(false);

    if (response?.status === HTTP_STATUS.CREATED) {
      toastSuccess("Comentário salvo com sucesso!");
      onComentarioSalvo(response.data);
      handleClose();
    } else {
      toastError("Erro ao salvar o comentário. Tente novamente mais tarde.");
    }
  };

  const comentarioPreenchido = comentario.trim().length > 0;

  return (
    <Modal
      show={show}
      onHide={handleClose}
      dialogClassName="modal-comentarios-relatorio"
    >
      <Modal.Header closeButton>
        <Modal.Title>Comentários do Relatório</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="comentarios-relatorio">
          <div className="coluna-usuarios">
            <h6>Usuários</h6>
            {nomeUsuarioLogado && (
              <div className="usuario-logado item-usuario">
                <span className="iniciais">
                  {obterIniciais(nomeUsuarioLogado)}
                </span>
                <span className="identificacao">
                  <span className="nome">{nomeUsuarioLogado}</span>
                  <span className="data">CODAE - Gestão de Alimentação</span>
                </span>
              </div>
            )}
            <div className="lista-usuarios">
              {comentarios.map((item) => (
                <button
                  key={item.uuid}
                  type="button"
                  className={`item-usuario ${
                    comentarioSelecionado?.uuid === item.uuid ? "ativo" : ""
                  }`}
                  onClick={() => setComentarioSelecionado(item)}
                >
                  <span className="iniciais">
                    {obterIniciais(item.usuario.nome)}
                  </span>
                  <span className="identificacao">
                    <span className="nome">{item.usuario.nome}</span>
                    <span className="data">{item.criado_em}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="coluna-comentarios">
            <h6>Correções Necessárias</h6>
            {comentarioSelecionado && (
              <div className="comentario-selecionado">
                <div className="cabecalho-comentario">
                  <span className="nome">
                    {comentarioSelecionado.usuario.nome}
                  </span>
                  <span className="data">
                    {comentarioSelecionado.criado_em}
                  </span>
                </div>
                <p>{comentarioSelecionado.comentario}</p>
              </div>
            )}
            <label htmlFor="comentario-relatorio">
              Informe as correções necessárias no item do relatório:
            </label>
            <textarea
              id="comentario-relatorio"
              className="form-control"
              maxLength={LIMITE_CARACTERES_COMENTARIO}
              value={comentario}
              onChange={(event) => setComentario(event.target.value)}
            />
            <div className="contador-caracteres">
              {comentario.length}/{LIMITE_CARACTERES_COMENTARIO}
            </div>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Botao
          texto="Fechar"
          type={BUTTON_TYPE.BUTTON}
          onClick={handleClose}
          style={BUTTON_STYLE.GREEN_OUTLINE}
          className="ms-3"
        />
        <Botao
          texto="Salvar Comentário"
          type={BUTTON_TYPE.BUTTON}
          onClick={salvarComentario}
          disabled={!comentarioPreenchido || salvando}
          style={BUTTON_STYLE.GREEN}
          className="ms-3"
        />
      </Modal.Footer>
    </Modal>
  );
};
