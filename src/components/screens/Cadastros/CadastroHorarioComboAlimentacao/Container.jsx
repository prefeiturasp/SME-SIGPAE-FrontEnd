import React, { Component } from "react";
import HTTP_STATUS from "http-status-codes";
import { meusDados } from "../../../../services/perfil.service";
import {
  getHorariosCombosPorEscola,
  getVinculosTipoAlimentacaoPorEscola,
} from "../../../../services/cadastroTipoAlimentacao.service";
import {
  montaVinculosDeHorariosInicial,
  montarVinculosDeHorariosPorPeriodo,
} from "./helpers/helper";

import CadastroHorarioComboAlimentacaoAntigo from ".";
import CadastroHorarioComboAlimentacaoNovo from "./index_development";
import { ENVIRONMENT } from "src/constants/config";
import { getQuantidaDeAlunosPorPeriodoEEscola } from "../../../../services/escola.service";
import { getPermissoesLancamentosEspeciaisMesAnoPorPeriodo } from "src/services/medicaoInicial/permissaoLancamentosEspeciais.service";
import { montarHorariosEspeciais } from "./helpers/alimentacoesEspeciais";
import { getAlimentacoesLancamentosEspeciais } from "src/services/medicaoInicial/periodoLancamentoMedicao.service";

class Container extends Component {
  usarNovoFluxo = !ENVIRONMENT.includes("production");

  constructor(props) {
    super(props);
    this.state = {
      meusDados: null,
      vinculosPeriodoEscolarUnidadeEscolar: null,
      horarioDosAlimentos: null,
      vinculosDeHorarios: null,
      uuidEscola: null,
      naoPermitido: false,
      periodosEQuantidadeAlunos: null,
      erroConsultaPermissoes: false,
    };
  }

  componentDidMount() {
    meusDados().then((response) => {
      this.setState({
        meusDados: response,
      });
    });
  }

  componentDidUpdate(prevProps, prevState) {
    const { meusDados } = this.state;
    let {
      vinculosPeriodoEscolarUnidadeEscolar,
      horarioDosAlimentos,
      uuidEscola,
      vinculosDeHorarios,
      periodosEQuantidadeAlunos,
    } = this.state;
    if (meusDados !== prevState.meusDados) {
      const TipoUnidadeEscolar =
        meusDados.vinculo_atual.instituicao.tipo_unidade_escolar;
      const uuidEscola = meusDados.vinculo_atual.instituicao.uuid;
      this.buscaHorariosDosCombos(meusDados.vinculo_atual.instituicao.uuid);
      if (TipoUnidadeEscolar !== null) {
        this.buscaQuantidadeDosAlunosPorPeriodoEscolar(uuidEscola);
        this.buscaVinculosTipoAlimentacaoPorUnidadeEscolar(uuidEscola);
      } else {
        this.setState({ naoPermitido: true });
      }

      this.setState({
        uuidEscola: meusDados.vinculo_atual.instituicao.uuid,
      });
    } else {
      if (
        !vinculosDeHorarios &&
        vinculosPeriodoEscolarUnidadeEscolar &&
        horarioDosAlimentos &&
        uuidEscola &&
        periodosEQuantidadeAlunos
      ) {
        const montarVinculos = this.usarNovoFluxo
          ? montarVinculosDeHorariosPorPeriodo
          : montaVinculosDeHorariosInicial;
        vinculosDeHorarios = montarVinculos(
          vinculosPeriodoEscolarUnidadeEscolar,
          horarioDosAlimentos,
          uuidEscola,
          periodosEQuantidadeAlunos,
        );
        this.setState({ vinculosDeHorarios });
      }
    }
  }

  buscaQuantidadeDosAlunosPorPeriodoEscolar = (uuidEscola) => {
    getQuantidaDeAlunosPorPeriodoEEscola(uuidEscola).then((response) => {
      let { periodosEQuantidadeAlunos } = this.state;
      if (!periodosEQuantidadeAlunos) {
        this.setState({ periodosEQuantidadeAlunos: response.data.results });
      }
    });
  };

  buscaVinculosTipoAlimentacaoPorUnidadeEscolar = (uuidEscola) => {
    let vinculosPeriodoEscolarUnidadeEscolar =
      this.state.vinculosPeriodoEscolarUnidadeEscolar;
    const parametros = this.usarNovoFluxo ? { pega_atualmente: true } : null;
    getVinculosTipoAlimentacaoPorEscola(uuidEscola, parametros).then(
      async (response) => {
        vinculosPeriodoEscolarUnidadeEscolar = response.data.results;
        const instituicao = this.state.meusDados.vinculo_atual.instituicao;
        if (
          !this.usarNovoFluxo ||
          instituicao.tipo_unidade_escolar_iniciais !== "EMEF"
        ) {
          this.setState({ vinculosPeriodoEscolarUnidadeEscolar });
          return;
        }

        try {
          const catalogo = await getAlimentacoesLancamentosEspeciais();
          if (
            catalogo?.status !== HTTP_STATUS.OK ||
            !Array.isArray(catalogo.data)
          ) {
            throw new Error("Erro ao consultar alimentações especiais.");
          }
          const hoje = new Date();
          const vinculosComPermissoes = await Promise.all(
            vinculosPeriodoEscolarUnidadeEscolar.map(async (vinculo) => {
              const resposta =
                await getPermissoesLancamentosEspeciaisMesAnoPorPeriodo({
                  escola_uuid: uuidEscola,
                  nome_periodo_escolar: vinculo.periodo_escolar.nome,
                  mes: hoje.getMonth() + 1,
                  ano: hoje.getFullYear(),
                });
              if (resposta?.status !== HTTP_STATUS.OK) {
                throw new Error("Erro ao consultar permissões de alimentação.");
              }

              return {
                ...vinculo,
                horarios_especiais: montarHorariosEspeciais(
                  resposta.data.results,
                  uuidEscola,
                  vinculo.periodo_escolar.uuid,
                  hoje,
                  catalogo.data,
                ),
              };
            }),
          );
          this.setState({
            vinculosPeriodoEscolarUnidadeEscolar: vinculosComPermissoes,
            erroConsultaPermissoes: false,
          });
        } catch {
          this.setState({ erroConsultaPermissoes: true });
        }
      },
    );
  };

  buscaHorariosDosCombos = (escolaUuid) => {
    getHorariosCombosPorEscola(escolaUuid, this.usarNovoFluxo).then(
      (resposta) => {
        this.setState({ horarioDosAlimentos: resposta.results });
      },
    );
  };

  SelecionaATela = () => {
    const Componente = this.usarNovoFluxo
      ? CadastroHorarioComboAlimentacaoNovo
      : CadastroHorarioComboAlimentacaoAntigo;

    return <Componente {...this.state} usarNovoFluxo={this.usarNovoFluxo} />;
  };

  render() {
    return this.SelecionaATela();
  }
}

export default Container;
