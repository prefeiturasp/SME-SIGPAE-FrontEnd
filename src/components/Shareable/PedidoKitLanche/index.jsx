import React, { Component } from "react";
import { TempoPasseio } from "./TempoPasseio";
import { OpcoesKits } from "./OpcoesKits";

/**
 * @typedef {Object} PedidoKitLancheProps
 * @property {Function} [onPasseioChanged]
 */

/**
 * @extends {React.Component<PedidoKitLancheProps>}
 */
export class PedidoKitLanche extends Component {
  constructor(props) {
    super(props);
    this.state = {
      tempoPasseio: "",
    };
    this.onTempoPasseioChanged = this.onTempoPasseioChanged.bind(this);
  }

  onTempoPasseioChanged(event) {
    this.setState({
      tempoPasseio: event.target.value,
      meta: { touched: true },
    });
    this.props.onPasseioChanged && this.props.onPasseioChanged(event);
  }

  render() {
    return (
      <div className="kit-lanche-order">
        <TempoPasseio
          onTempoPasseioChanged={this.onTempoPasseioChanged}
          {...this.props}
        />
        <OpcoesKits {...this.state} {...this.props} />
      </div>
    );
  }
}

PedidoKitLanche.defaultProps = {
  onPasseioChanged: null,
};

export default PedidoKitLanche;
