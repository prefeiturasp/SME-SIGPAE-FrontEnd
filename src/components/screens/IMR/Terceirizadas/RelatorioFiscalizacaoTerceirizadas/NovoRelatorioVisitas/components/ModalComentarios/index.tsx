import HTTP_STATUS from "http-status-codes";
import React, { useEffect, useState } from "react";
import { Modal } from "react-bootstrap";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { TextArea } from "src/components/Shareable/TextArea/TextArea";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { ComentarioRelatorioFiscalizacaoInterface } from "src/interfaces/imr.interface";
import { createComentarioFormularioSupervisao } from "src/services/imr/relatorioFiscalizacaoTerceirizadas";
import "./styles.scss";

const LIMITE_CARACTERES_COMENTARIO = 1000;
const IDENTIFICACAO_CODAE_GESTAO_ALIMENTACAO = "CODAE - Gestão de Alimentação";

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

const obterNomeInstituicaoLogada = (): string => {
  const nome = localStorage.getItem("nome_instituicao");
  if (!nome) return IDENTIFICACAO_CODAE_GESTAO_ALIMENTACAO;

  try {
    return JSON.parse(nome) || IDENTIFICACAO_CODAE_GESTAO_ALIMENTACAO;
  } catch {
    return nome;
  }
};

const separarDataHora = (criadoEm: string): [string, string] => {
  const [data, hora] = criadoEm.split(" ");
  return [data ?? "", hora ?? ""];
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
  const nomeInstituicaoLogada = obterNomeInstituicaoLogada();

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
  const usuarioEscrevendoSelecionado = comentarioSelecionado === null;

  const selecionarComentario = (
    item: ComentarioRelatorioFiscalizacaoInterface,
  ) => {
    setComentarioSelecionado((selecionado) =>
      selecionado?.uuid === item.uuid ? null : item,
    );
  };

  return (
    <Modal dialogClassName="modal-60w" show={show} onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>
          <div className="cor-titulo-modal">Comentários do Relatório</div>
        </Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="row">
          <div className="col-5">
            <h5 className="cor-titulo-modal mb-3">Usuário</h5>
            {nomeUsuarioLogado && (
              <div
                className={`col-12 mb-2 cards-usuario pt-2 pb-2 usuario-logado ${
                  usuarioEscrevendoSelecionado ? "historico-ativo" : ""
                }`}
                role="button"
                tabIndex={0}
                aria-pressed={usuarioEscrevendoSelecionado}
                onClick={() => setComentarioSelecionado(null)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setComentarioSelecionado(null);
                  }
                }}
              >
                <div className="row">
                  <div className="col-2">
                    <p className="align-middle text-center iniciais-usuario mb-0">
                      {obterIniciais(nomeUsuarioLogado)}
                    </p>
                  </div>
                  <div className="col-7 mb-1">
                    <span className="mb-0">
                      <b>{nomeUsuarioLogado}</b>
                      <br />
                    </span>
                    <span className="mb-0">{nomeInstituicaoLogada}</span>
                  </div>
                </div>
              </div>
            )}
            {comentarios.map((item) => {
              const [data, hora] = separarDataHora(item.criado_em);

              return (
                <div
                  key={item.uuid}
                  className={`col-12 mb-2 cards-usuario pt-2 pb-2 ${
                    comentarioSelecionado?.uuid === item.uuid
                      ? "historico-ativo"
                      : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={comentarioSelecionado?.uuid === item.uuid}
                  onClick={() => selecionarComentario(item)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      selecionarComentario(item);
                    }
                  }}
                >
                  <div className="row">
                    <div className="col-2">
                      <p className="align-middle text-center iniciais-usuario mb-0">
                        {obterIniciais(item.usuario.nome)}
                      </p>
                    </div>
                    <div className="col-7 mb-1">
                      <span className="mb-0">
                        <b>{item.usuario.nome}</b>
                        <br />
                      </span>
                      <span className="mb-0">
                        {item.usuario.instituicao ??
                          IDENTIFICACAO_CODAE_GESTAO_ALIMENTACAO}
                      </span>
                    </div>
                    <div className="col-3 mb-1">
                      <span className="mb-0 float-end">
                        {data}
                        <br />
                      </span>
                      <span className="mb-0 float-end">{hora}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="col-7">
            <h5 className="mb-3 cor-titulo-modal">Correções Necessárias</h5>
            <div className="col-12 detalhes-historico d-flex flex-column">
              {comentarioSelecionado && (
                <>
                  <div className="row mt-3">
                    <div className="col-8">
                      <label className="iniciais-usuario align-middle text-center me-3">
                        {obterIniciais(comentarioSelecionado.usuario.nome)}
                      </label>
                      <label className="cor-texo-detalhes">
                        {comentarioSelecionado.usuario.nome}
                      </label>
                    </div>
                    <div className="col-4">
                      <label className="text-end float-end cor-texo-detalhes">
                        {separarDataHora(comentarioSelecionado.criado_em)[0]}
                        <br />
                        {separarDataHora(comentarioSelecionado.criado_em)[1]}
                      </label>
                    </div>
                  </div>
                  <hr />
                  <div className="comentario-visualizacao">
                    <label className="cor-texo-detalhes mb-3">
                      <b>Correções Necessárias</b>
                    </label>
                    <TextArea
                      name="comentario-visualizacao"
                      input={{
                        id: "comentario-visualizacao",
                        value: comentarioSelecionado.comentario,
                        onChange: () => undefined,
                      }}
                      disabled
                    />
                  </div>
                </>
              )}
              {!comentarioSelecionado && (
                <div className="comentario-form">
                  {nomeUsuarioLogado && (
                    <>
                      <div className="usuario-escrevendo">
                        <label className="iniciais-usuario align-middle text-center me-3">
                          {obterIniciais(nomeUsuarioLogado)}
                        </label>
                        <label className="cor-texo-detalhes">
                          {nomeUsuarioLogado}
                        </label>
                      </div>
                      <hr />
                    </>
                  )}
                  <TextArea
                    label="Informe as correções necessárias no item do relatório:"
                    name="comentario-relatorio"
                    input={{
                      id: "comentario-relatorio",
                      value: comentario,
                      onChange: (event) => setComentario(event.target.value),
                    }}
                    maxLength={LIMITE_CARACTERES_COMENTARIO}
                    contador={LIMITE_CARACTERES_COMENTARIO}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </Modal.Body>
      <Modal.Footer>
        <Botao
          className="float-end"
          texto="Fechar"
          type={BUTTON_TYPE.BUTTON}
          style={BUTTON_STYLE.GREEN}
          onClick={handleClose}
        />
        {!comentarioSelecionado && (
          <Botao
            className="float-end"
            texto="Salvar Comentário"
            type={BUTTON_TYPE.BUTTON}
            onClick={salvarComentario}
            disabled={!comentarioPreenchido || salvando}
            style={BUTTON_STYLE.GREEN}
          />
        )}
      </Modal.Footer>
    </Modal>
  );
};
