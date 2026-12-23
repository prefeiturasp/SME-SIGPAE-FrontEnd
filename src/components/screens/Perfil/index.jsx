import React, { useEffect, useState } from "react";
import HTTP_STATUS from "http-status-codes";
import { Field, Form } from "react-final-form";
import {
  meusDados as buscarMeusDados,
  atualizarSenhaLogado,
} from "../../../services/perfil.service";
import { TIPO_PERFIL, ENTER } from "../../../constants/shared";
import {
  acionaComEnterOuEspaco,
  formataCPFCensurado,
} from "../../../helpers/utilities";
import InputText from "../../Shareable/Input/InputText";
import "./style.scss";
import ModalAlterarSenha from "./components/ModalAlterarSenha";
import { toastSuccess, toastError } from "../../Shareable/Toast/dialogs";
import retornaAvatar from "src/helpers/retornaAvatar";

const Perfil = () => {
  const [dadosUsuario, setDadosUsuario] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    buscarMeusDados().then((dados) => {
      setDadosUsuario(dados);
    });
  }, []);

  const abrirModal = () => setShowModal(true);
  const fecharModal = () => setShowModal(false);

  const onKeyPress = (event) => {
    if (event.which === ENTER) {
      event.preventDefault();
    }
  };

  const tipo_perfil = localStorage.getItem("tipo_perfil");

  return (
    <div className="profile">
      {!dadosUsuario ? (
        <div>Carregando...</div>
      ) : (
        <Form
          onSubmit={() => {}}
          initialValues={{
            email: dadosUsuario.email,
            tipo_email: dadosUsuario.tipo_email,
          }}
          keepDirtyOnReinitialize
          render={({ form, handleSubmit, values }) => {
            const handleConfirmarSenha = (validado) => {
              if (!validado) {
                toastError("Preencha os requisitos de segurança da senha");
                return;
              }
              const payload = {
                senha_atual: values.senha_atual,
                senha: values.senha,
                confirmar_senha: values.confirmar_senha,
              };
              atualizarSenhaLogado(payload).then((response) => {
                if (response.status === HTTP_STATUS.OK) {
                  toastSuccess("Senha atualizada com sucesso!");
                  form.change("senha_atual", "");
                  form.change("senha", "");
                  form.change("confirmar_senha", "");
                  fecharModal();
                } else {
                  toastError(response.data.detail);
                }
              });
            };

            return (
              <div className="card">
                <div className="card-body">
                  <div className="row">
                    <div className="col-5 information text-center">
                      <div className="row">
                        <div className="col-12">
                          <div className="avatar">{retornaAvatar()}</div>
                        </div>
                      </div>
                      <div className="row">
                        <div className="col-12">
                          <div className="name">{dadosUsuario.nome}</div>
                        </div>
                      </div>
                      <div className="row">
                        <div className="col-12">
                          <div className="data">
                            <div>RF: {dadosUsuario.registro_funcional}</div>
                            <div>
                              {dadosUsuario.vinculo_atual.instituicao.nome}
                            </div>
                            {tipo_perfil === TIPO_PERFIL.TERCEIRIZADA && (
                              <div>
                                CPF:{" "}
                                {dadosUsuario.cpf
                                  ? formataCPFCensurado(dadosUsuario.cpf)
                                  : "Sem CPF"}
                              </div>
                            )}
                            <div>{dadosUsuario.cargo}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="col-7">
                      <div className="form">
                        <form onSubmit={handleSubmit} onKeyPress={onKeyPress}>
                          <div className="row">
                            <div className="col-11">
                              <Field
                                component={InputText}
                                esconderAsterisco
                                label="E-mail"
                                name="email"
                                disabled={true}
                                type="email"
                              />
                            </div>
                          </div>
                          <div className="row">
                            <div
                              role="button"
                              tabIndex={0}
                              onClick={abrirModal}
                              onKeyDown={(e) =>
                                acionaComEnterOuEspaco(e, abrirModal)
                              }
                              className="col-12 password"
                            >
                              Alterar senha
                            </div>
                          </div>
                        </form>
                      </div>
                    </div>
                  </div>
                </div>
                <ModalAlterarSenha
                  showModal={showModal}
                  closeModal={fecharModal}
                  onSubmit={handleConfirmarSenha}
                  senha={values.senha}
                />
              </div>
            );
          }}
        />
      )}
    </div>
  );
};

export default Perfil;
