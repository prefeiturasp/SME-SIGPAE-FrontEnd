import HTTP_STATUS from "http-status-codes";
import React, { useState } from "react";
import { Field, Form } from "react-final-form";
import { Botao } from "../components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { HeaderLogo } from "src/components/Shareable/HeaderLogo";
import { InfoSenhaServidorMunicipal } from "src/components/Shareable/InfoSenhaServidorMunicipal";
import {
  toastError,
  toastSuccess,
} from "src/components/Shareable/Toast/dialogs";
import { required } from "src/helpers/fieldValidators";
import { atualizarSenha } from "src/services/perfil.service";
import "./style.scss";
import RequisitosSenha from "src/components/Shareable/RequisitosSenha";
import InputPassword from "src/components/Shareable/Input/InputPassword";

const RecuperarSenhaPage = () => {
  const [requisitos, setRequisitos] = useState({
    numero: false,
    tamanho: false,
    letra: false,
  });

  const onSenhaChanged = (value = "") => {
    const numbers = /[0-9]/g;
    const letters = /[a-zA-Z]/g;
    setRequisitos({
      numero: value.match(numbers),
      tamanho: value.length >= 8,
      letra: value.match(letters),
    });
  };

  const handleSubmitForm = (payload, form) => {
    const urlParams = new URLSearchParams(window.location.search);
    const uuid = urlParams.get("uuid");
    const confirmationKey = urlParams.get("confirmationKey");
    atualizarSenha(uuid, confirmationKey, payload).then((response) => {
      if (response.status === HTTP_STATUS.OK) {
        form.reset();
        toastSuccess("Senha atualizada com sucesso!");
        setTimeout(function () {
          window.location.href = "/";
        }, 1000);
      } else {
        toastError(response.detail);
      }
    });
  };

  const { letra, numero, tamanho } = requisitos;
  const urlParams = new URLSearchParams(window.location.search);
  const visao_perfil = urlParams.get("visao");

  return (
    <Form
      onSubmit={handleSubmitForm}
      render={({ handleSubmit, pristine, values }) => (
        <form onSubmit={handleSubmit}>
          <HeaderLogo />
          <div className="container pt-3">
            <div className="card">
              <div className="card-body alinha-centro">
                <div className="">
                  <div className="card-title fw-bold">Alterar Senha</div>
                  <Field name="senha1" validate={required}>
                    {({ input, meta }) => (
                      <InputPassword
                        input={{
                          ...input,
                          onChange: (event) => {
                            input.onChange(event);
                            onSenhaChanged(event.target.value);
                          },
                        }}
                        meta={meta}
                        className="input-login"
                        esconderAsterisco
                        label="Senha"
                        name="senha1"
                        placeholder={"Digite sua Senha"}
                        maxlength={20}
                        pattern="(?=.*\d)(?=.*[a-z]).{8,}"
                        title="Pelo menos 8 caracteres, uma letra e um número. A nova senha não pode ser igual as últimas 5 anteriores."
                        helpText={
                          <>
                            Pelo menos 8 caracteres, uma letra e um número
                            <br />A nova senha não pode ser igual as últimas 5
                            anteriores.
                          </>
                        }
                        required
                      />
                    )}
                  </Field>
                  <Field name="senha2" validate={required}>
                    {({ input, meta }) => (
                      <InputPassword
                        input={{
                          ...input,
                          onChange: (event) => {
                            input.onChange(event);
                            onSenhaChanged(event.target.value);
                          },
                        }}
                        meta={meta}
                        className="input-login"
                        esconderAsterisco
                        label="Repetir Senha"
                        name="senha2"
                        placeholder={"Digite sua Senha"}
                        maxlength={20}
                        pattern="(?=.*\d)(?=.*[a-z]).{8,}"
                        title="Pelo menos 8 caracteres, uma letra e um número. A nova senha não pode ser igual as últimas 5 anteriores."
                        helpText={
                          <>
                            Pelo menos 8 caracteres, uma letra e um número
                            <br />A nova senha não pode ser igual as últimas 5
                            anteriores.
                          </>
                        }
                        required
                      />
                    )}
                  </Field>
                  {visao_perfil && visao_perfil !== "EMPRESA" && (
                    <InfoSenhaServidorMunicipal />
                  )}
                  <RequisitosSenha
                    letra={letra}
                    numero={numero}
                    tamanho={tamanho}
                  />
                  <div className="pt-3 text-center">
                    <Botao
                      texto="Confirmar senha"
                      type={BUTTON_TYPE.SUBMIT}
                      style={BUTTON_STYLE.GREEN}
                      disabled={values.senha1 !== values.senha2 || pristine}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    />
  );
};

export default RecuperarSenhaPage;
