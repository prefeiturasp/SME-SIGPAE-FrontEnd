import React, { Component } from "react";
import { Form, Field } from "react-final-form";
import { CardPendenteAcao } from "../../components/CardPendenteAcao";
import {
  getTerceirizadasSuspensoesDeAlimentacao,
  getSuspensaoDeAlimentacaoTomadaCiencia,
} from "../../../../services/suspensaoDeAlimentacao.service";
import CardHistorico from "../../components/CardHistorico";
import {
  filtraNoLimite,
  filtraPrioritarios,
  filtraRegular,
  formatarPedidos,
} from "../../../../helpers/painelPedidos";
import { dataAtualDDMMYYYY } from "../../../../helpers/utilities";
import { FiltroEnum } from "../../../../constants/shared";
import { TIPODECARD } from "../../../../constants/shared";
import Select from "../../../Shareable/Select";

export class PainelPedidos extends Component {
  constructor(props) {
    super(props);
    this.state = {
      pedidosPrioritarios: [],
      pedidosNoPrazoLimite: [],
      pedidosNoPrazoRegular: [],
      pedidosTomadaCiencia: [],
      pedidosCarregados: false,
    };
  }

  filtrar(filtro) {
    getTerceirizadasSuspensoesDeAlimentacao(filtro).then((response) => {
      let pedidosPrioritarios = filtraPrioritarios(response.results);
      let pedidosNoPrazoLimite = filtraNoLimite(response.results);
      let pedidosNoPrazoRegular = filtraRegular(response.results);
      this.setState({
        pedidosPrioritarios,
        pedidosNoPrazoLimite,
        pedidosNoPrazoRegular,
        pedidosCarregados: true,
      });
    });
  }

  componentDidMount() {
    this.filtrar(FiltroEnum.SEM_FILTRO);

    getSuspensaoDeAlimentacaoTomadaCiencia().then((response) => {
      this.setState({
        pedidosTomadaCiencia: response.data.results,
      });
    });
  }

  onFiltroSelected(value) {
    switch (value) {
      case FiltroEnum.HOJE:
        this.filtrarHoje();
        break;
      default:
        this.filtrar(value);
        break;
    }
  }

  render() {
    const {
      pedidosPrioritarios,
      pedidosNoPrazoLimite,
      pedidosNoPrazoRegular,
      pedidosTomadaCiencia,
      pedidosCarregados,
    } = this.state;
    const { visaoPorCombo } = this.props;
    return (
      <div>
        {!pedidosCarregados ? (
          <div>Carregando...</div>
        ) : (
          <form onSubmit={this.props.handleSubmit}>
            <div className="card mt-3">
              <div className="card-body">
                <div className="row">
                  <div className="col-3 font-10 my-auto">
                    Data: {dataAtualDDMMYYYY()}
                  </div>
                  <div className="offset-6 col-3 text-end">
                    <Field name="visao_por">
                      {({ input, meta }) => (
                        <Select
                          input={{
                            ...input,
                            onChange: (event) => {
                              input.onChange(event);
                              this.onFiltroSelected(event.target.value);
                            },
                          }}
                          meta={meta}
                          naoDesabilitarPrimeiraOpcao
                          placeholder={"Filtro por"}
                          options={visaoPorCombo}
                        />
                      )}
                    </Field>
                  </div>
                </div>
                <div className="row pt-3">
                  <div className="col-12">
                    <CardPendenteAcao
                      titulo={
                        "Solicitações próximas ao prazo de vencimento (2 dias ou menos)"
                      }
                      tipoDeCard={TIPODECARD.PRIORIDADE}
                      pedidos={pedidosPrioritarios}
                      ultimaColunaLabel={"Data"}
                    />
                  </div>
                </div>

                <div className="row pt-3">
                  <div className="col-12">
                    <CardPendenteAcao
                      titulo={"Solicitações no prazo limite"}
                      tipoDeCard={TIPODECARD.NO_LIMITE}
                      pedidos={pedidosNoPrazoLimite}
                      ultimaColunaLabel={"Data"}
                    />
                  </div>
                </div>
                <div className="row pt-3">
                  <div className="col-12">
                    <CardPendenteAcao
                      titulo={"Solicitações no prazo regular"}
                      tipoDeCard={TIPODECARD.REGULAR}
                      pedidos={pedidosNoPrazoRegular}
                      ultimaColunaLabel={"Data"}
                    />
                  </div>
                </div>
                {pedidosTomadaCiencia.length > 0 && (
                  <div className="row pt-3">
                    <div className="col-12">
                      <CardHistorico
                        pedidos={formatarPedidos(pedidosTomadaCiencia)}
                        ultimaColunaLabel={"Data(s)"}
                        titulo={
                          "Histórico de Suspensão de Alimentações Tomadas Ciência"
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    );
  }
}

const PainelPedidosForm = (props) => (
  <Form
    onSubmit={() => {}}
    render={({ handleSubmit, values }) => (
      <PainelPedidos
        {...props}
        handleSubmit={handleSubmit}
        valorDoFiltro={values.visao_por}
      />
    )}
  />
);

export default PainelPedidosForm;
