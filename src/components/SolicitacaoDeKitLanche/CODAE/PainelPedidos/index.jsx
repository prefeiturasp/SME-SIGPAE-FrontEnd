import React, { Component } from "react";
import { Form, Field } from "react-final-form";
import { FiltroEnum, TIPODECARD } from "../../../../constants/shared";
import { dataAtualDDMMYYYY } from "../../../../helpers/utilities";
import { getCodaePedidosDeKitLanche } from "src/services/kitLanche";
import Select from "../../../Shareable/Select";
import {
  formatarOpcoesLote,
  formatarOpcoesDRE,
  usuarioEhCODAEGestaoAlimentacao,
} from "src/helpers/utilities";
import { getDiretoriaregionalSimplissima } from "src/services/diretoriaRegional.service";
import { getLotesSimples } from "src/services/lote.service";
import HTTP_STATUS from "http-status-codes";
import { CardPendenteAcao } from "../../components/CardPendenteAcao";
import { ASelect } from "src/components/Shareable/MakeField";
import { Select as SelectAntd, Spin } from "antd";

const TEMPO_DEBOUNCE_BUSCA = 1500;

const CARDS = [
  {
    chave: "prioritario",
    prazo: "PRIORITARIO",
    titulo: "Solicitações próximas ao prazo de vencimento (2 dias ou menos)",
    tipoDeCard: TIPODECARD.PRIORIDADE,
  },
  {
    chave: "limite",
    prazo: "LIMITE",
    titulo: "Solicitações no prazo limite",
    tipoDeCard: TIPODECARD.NO_LIMITE,
  },
  {
    chave: "regular",
    prazo: "REGULAR",
    titulo: "Solicitações no prazo regular",
    tipoDeCard: TIPODECARD.REGULAR,
  },
];

const novoCardData = () => ({
  pedidos: [],
  count: 0,
  page: 1,
  escolasSolicitantes: 0,
  buscando: true,
  busca: "",
});

class PainelPedidos extends Component {
  constructor(props) {
    super(props);
    this.state = {
      filtros: this.props.filtros || {
        lote: undefined,
        diretoria_regional: undefined,
      },
      lotes: [],
      diretoriasRegionais: [],
      filtro: FiltroEnum.SEM_FILTRO,
      prioritario: novoCardData(),
      limite: novoCardData(),
      regular: novoCardData(),
    };
    this.buscaTimeouts = {};
    this.onBusca = this.onBusca.bind(this);
    this.onPageChange = this.onPageChange.bind(this);
    this.onFiltroSelected = this.onFiltroSelected.bind(this);
  }

  componentDidMount() {
    this.getLotesAsync();
    this.getDiretoriasRegionaisAsync();
    const paramsFromPrevPage = this.props.filtros || {
      lote: [],
      diretoria_regional: [],
    };
    CARDS.forEach(({ chave }) =>
      this.filtrarPrazo(chave, {
        filtro: this.state.filtro,
        filtros: paramsFromPrevPage,
        busca: "",
        page: 1,
      }),
    );
    if (this.props.filtros) {
      this.props.change(
        "diretoria_regional",
        this.props.filtros.diretoria_regional,
      );
      this.props.change("lote", this.props.filtros.lote);
    }
  }

  filtrarPrazo(chave, { filtro, filtros, busca, page }) {
    const prazo = CARDS.find((card) => card.chave === chave).prazo;
    const params = { ...filtros, page, prazo };
    if (busca) {
      params.busca = busca;
    }
    this.setState((prevState) => ({
      [chave]: { ...prevState[chave], buscando: true, busca },
    }));
    getCodaePedidosDeKitLanche(filtro, params).then((data) => {
      this.setState({
        [chave]: {
          pedidos: data.results || [],
          count: data.count || 0,
          escolasSolicitantes: data.escolas_solicitantes || 0,
          page,
          buscando: false,
          busca,
        },
      });
    });
  }

  async getLotesAsync() {
    const response = await getLotesSimples();
    if (response.status === HTTP_STATUS.OK) {
      const { Option } = SelectAntd;
      const lotes_ = formatarOpcoesLote(response.data.results).map((lote) => {
        return <Option key={lote.value}>{lote.label}</Option>;
      });
      this.setState({
        lotes: [
          <Option value="" key={0}>
            Filtrar por Lote
          </Option>,
        ].concat(lotes_),
      });
    }
  }

  async getDiretoriasRegionaisAsync() {
    const response = await getDiretoriaregionalSimplissima();
    if (response.status === HTTP_STATUS.OK) {
      const { Option } = SelectAntd;
      const dres = formatarOpcoesDRE(response.data.results).map((dre) => {
        return <Option key={dre.value}>{dre.label}</Option>;
      });
      this.setState({
        diretoriasRegionais: [
          <Option value="" key={0}>
            Filtrar por DRE
          </Option>,
        ].concat(dres),
      });
    }
  }

  onBusca(chave, termo) {
    this.setState((prevState) => ({
      [chave]: { ...prevState[chave], busca: termo },
    }));
    clearTimeout(this.buscaTimeouts[chave]);
    this.buscaTimeouts[chave] = setTimeout(() => {
      if (termo.length === 0 || termo.length > 2) {
        this.filtrarPrazo(chave, {
          filtro: this.state.filtro,
          filtros: this.state.filtros,
          busca: termo,
          page: 1,
        });
      }
    }, TEMPO_DEBOUNCE_BUSCA);
  }

  onPageChange(chave, page) {
    this.filtrarPrazo(chave, {
      filtro: this.state.filtro,
      filtros: this.state.filtros,
      busca: this.state[chave].busca,
      page,
    });
  }

  onFiltroSelected(value) {
    this.setState({ filtro: value });
    CARDS.forEach(({ chave }) =>
      this.filtrarPrazo(chave, {
        filtro: value,
        filtros: this.state.filtros,
        busca: this.state[chave].busca,
        page: 1,
      }),
    );
  }

  componentWillUnmount() {
    Object.values(this.buscaTimeouts).forEach((timeout) =>
      clearTimeout(timeout),
    );
  }

  render() {
    const { lotes, diretoriasRegionais, filtros } = this.state;
    const { visaoPorCombo } = this.props;
    return (
      <div>
        <form onSubmit={this.props.handleSubmit}>
          <div className="card mt-3">
            <div className="card-body">
              <div className="row">
                <div className="col-3 font-10 my-auto">
                  Data: {dataAtualDDMMYYYY()}
                </div>
                {usuarioEhCODAEGestaoAlimentacao() ? (
                  <>
                    <div className="offset-3 col-3">
                      <Field name="diretoria_regional">
                        {({ input, meta }) => (
                          <ASelect
                            input={{
                              ...input,
                              onChange: (value) => {
                                input.onChange(value);
                                const filtros_ = {
                                  diretoria_regional: value || undefined,
                                  lote: filtros.lote,
                                };
                                this.setState({ filtros: filtros_ });
                                CARDS.forEach(({ chave }) =>
                                  this.filtrarPrazo(chave, {
                                    filtro: this.state.filtro,
                                    filtros: filtros_,
                                    busca: this.state[chave].busca,
                                    page: 1,
                                  }),
                                );
                              },
                              onBlur: (e) => {
                                e.preventDefault();
                              },
                            }}
                            meta={meta}
                            showSearch
                            filterOption={(inputValue, option) =>
                              option.props.children
                                .toString()
                                .toLowerCase()
                                .includes(inputValue.toLowerCase())
                            }
                          >
                            {diretoriasRegionais}
                          </ASelect>
                        )}
                      </Field>
                    </div>
                    <div className="col-3">
                      <Field name="lote">
                        {({ input, meta }) => (
                          <ASelect
                            input={{
                              ...input,
                              onChange: (value) => {
                                input.onChange(value);
                                const filtros_ = {
                                  diretoria_regional:
                                    filtros.diretoria_regional,
                                  lote: value || undefined,
                                };
                                this.setState({ filtros: filtros_ });
                                CARDS.forEach(({ chave }) =>
                                  this.filtrarPrazo(chave, {
                                    filtro: this.state.filtro,
                                    filtros: filtros_,
                                    busca: this.state[chave].busca,
                                    page: 1,
                                  }),
                                );
                              },
                              onBlur: (e) => {
                                e.preventDefault();
                              },
                            }}
                            meta={meta}
                            showSearch
                            filterOption={(inputValue, option) =>
                              option.props.children
                                .toString()
                                .toLowerCase()
                                .includes(inputValue.toLowerCase())
                            }
                          >
                            {lotes}
                          </ASelect>
                        )}
                      </Field>
                    </div>
                  </>
                ) : (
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
                )}
              </div>
              {CARDS.map(({ chave, titulo, tipoDeCard }) => {
                const card = this.state[chave];
                return (
                  <div className="row pt-3" key={chave}>
                    <div className="col-12">
                      <Spin spinning={card.buscando}>
                        <CardPendenteAcao
                          titulo={titulo}
                          tipoDeCard={tipoDeCard}
                          pedidos={card.pedidos}
                          totalSolicitacoes={card.count}
                          escolasSolicitantes={card.escolasSolicitantes}
                          page={card.page}
                          onPageChange={(page) =>
                            this.onPageChange(chave, page)
                          }
                          busca={card.busca}
                          onBusca={(termo) => this.onBusca(chave, termo)}
                        />
                      </Spin>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </form>
      </div>
    );
  }
}

const PainelPedidosForm = (props) => (
  <Form
    onSubmit={() => {}}
    render={({ handleSubmit, form, values }) => (
      <PainelPedidos
        {...props}
        handleSubmit={handleSubmit}
        change={form.change}
        valorDoFiltro={values.visao_por}
      />
    )}
  />
);

export default PainelPedidosForm;
