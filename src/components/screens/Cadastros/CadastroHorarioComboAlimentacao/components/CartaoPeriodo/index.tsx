import React, { Fragment } from "react";
import type { Moment } from "moment";
import { Field } from "redux-form";
import Botao from "src/components/Shareable/Botao";
import {
  BUTTON_STYLE,
  BUTTON_TYPE,
} from "src/components/Shareable/Botao/constants";
import { InputHorario } from "src/components/Shareable/Input/InputHorario";
import type { VinculoHorariosPeriodoInterface } from "src/interfaces/cardapio.interface";

interface Propriedades {
  vinculo: VinculoHorariosPeriodoInterface;
  indicePeriodo: number;
  salvando: boolean;
  usarNovoFluxo: boolean;
  aoEditar: (_uuidPeriodo: string) => void;
  aoAlterarHoraInicio: (
    _hora: Moment | null,
    _indicePeriodo: number,
    _indiceHorario: number,
  ) => void;
  aoAlterarHoraFim: (
    _hora: Moment | null,
    _indicePeriodo: number,
    _indiceHorario: number,
  ) => void;
}

export const CartaoPeriodo = ({
  vinculo,
  indicePeriodo,
  salvando,
  usarNovoFluxo,
  aoEditar,
  aoAlterarHoraInicio,
  aoAlterarHoraFim,
}: Propriedades) => (
  <article
    className="cartao-periodo"
    data-periodo={vinculo.periodo_escolar.nome.toUpperCase()}
  >
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
      <h2 className="titulo-periodo">{vinculo.periodo_escolar.nome}</h2>
      {vinculo.horarios_alimentacao.some((horario) => horario.uuid) && (
        <Botao
          texto="Editar"
          type={BUTTON_TYPE.BUTTON}
          style={BUTTON_STYLE.GREEN_OUTLINE}
          onClick={() => aoEditar(vinculo.periodo_escolar.uuid)}
          disabled={salvando || vinculo.em_edicao}
        />
      )}
    </div>
    <section className="conteudo-wizard">
      <article className="numero-alunos">
        <section className="form-qtd-alunos">
          <header className="mb-2">N° de estudantes</header>
          <article className="grid-form-alunos">
            <div className="quantidade-alunos-box">
              {vinculo.quantidade_alunos.quantidade_alunos_anterior ??
                vinculo.quantidade_alunos.quantidade_alunos_atual ??
                0}
            </div>
          </article>
        </section>
      </article>
      <article className="horarios-alimentacao">
        <nav className="mb-2">Tipo de alimentação</nav>
        <nav className="mb-2">Horário de Início</nav>
        <nav className="mb-2">Horário de Término </nav>
        {vinculo.horarios_alimentacao.map((horario, indiceHorario) => (
          <Fragment key={horario.identificador || horario.tipo_alimentacao}>
            <div className="combo-tipo-alimentacao combo-atual mb-3">
              <nav>{horario.label}</nav>
            </div>
            <Field
              name={`hora_inicial_${vinculo.periodo_escolar.uuid}_${horario.identificador || horario.tipo_alimentacao}`}
              className="combo-ativo"
              disabled={
                salvando || (Boolean(horario.uuid) && !vinculo.em_edicao)
              }
              placeholder="Hora Inicial"
              horaAtual={horario.hora_inicial}
              component={InputHorario}
              habilitarCorrecaoHorario={usarNovoFluxo}
              onChange={(hora) =>
                aoAlterarHoraInicio(hora, indicePeriodo, indiceHorario)
              }
            />
            <Field
              name={`hora_final_${vinculo.periodo_escolar.uuid}_${horario.identificador || horario.tipo_alimentacao}`}
              className="combo-ativo"
              disabled={
                salvando || (Boolean(horario.uuid) && !vinculo.em_edicao)
              }
              placeholder="Hora Término"
              horaAtual={horario.hora_final}
              component={InputHorario}
              habilitarCorrecaoHorario={usarNovoFluxo}
              onChange={(hora) =>
                aoAlterarHoraFim(hora, indicePeriodo, indiceHorario)
              }
            />
          </Fragment>
        ))}
      </article>
    </section>
  </article>
);
