import React, { useEffect, useMemo, useRef, useState } from "react";
import { TabelaAlimentacaoCEI } from "./TabelaAlimentacaoCEI";
import {
  FaixaEtaria,
  TipoAlimentacao,
} from "src/services/medicaoInicial/parametrizacao_financeira.interface";
import { RelatorioFinanceiroConsolidado } from "src/interfaces/relatorio_financeiro.interface";
import { TabelaAlimentacao } from "./TabelaAlimentacao";
import { TabelaDietasCEI } from "./TabelaDietasCEI";
import { TabelaDietas } from "./TabelaDietas";
import { ConsolidadoTotal } from "../ConsolidadoTotal";
import { TabelaDescontos } from "./TabelaDescontos";
import { ResumoDescontos } from "../../types";
import { TabelaAlimentacaoHandle, TabelaDietasHandle } from "../../types";

type Props = {
  relatorioConsolidado: RelatorioFinanceiroConsolidado;
  faixasEtarias: Array<FaixaEtaria>;
  tiposAlimentacao: Array<TipoAlimentacao>;
  totaisConsumo: any;
  descontos?: ResumoDescontos;
};

export default ({
  relatorioConsolidado,
  faixasEtarias,
  tiposAlimentacao,
  totaisConsumo,
  descontos,
}: Props) => {
  const [consolidadoCEI, setConsolidadoCEI] = useState({
    quantidade: 0,
    valor: 0,
  });

  const [consolidadoEMEI, setConsolidadoEMEI] = useState({
    quantidade: 0,
    valor: 0,
  });

  const refAlimentacaoEMEI = useRef<TabelaAlimentacaoHandle>(null);
  const refDietaAEMEI = useRef<TabelaDietasHandle>(null);
  const refDietaBEMEI = useRef<TabelaDietasHandle>(null);

  const refAlimentacaoCEI = useRef<TabelaAlimentacaoHandle>(null);
  const refDietaACEI = useRef<TabelaDietasHandle>(null);
  const refDietaBCEI = useRef<TabelaDietasHandle>(null);

  const _TIPOS_ALIMENTACAO = useMemo(() => {
    return [...tiposAlimentacao, { uuid: "Kit Lanche", nome: "Kit Lanche" }];
  }, [tiposAlimentacao]);

  const _TOTAIS_CONSUMO_POR_FAIXA_ETARIA = useMemo(() => {
    return totaisConsumo?.["FAIXA"] || {};
  }, [totaisConsumo]);

  const _TOTAIS_CONSUMO_POR_ALIMENTACAO = useMemo(() => {
    return totaisConsumo?.["TIPO"] || {};
  }, [totaisConsumo]);

  const _TABELAS_EMEI = relatorioConsolidado.tabelas.filter((t) =>
    t.nome.toUpperCase().includes("EMEI"),
  );

  const _TABELAS_CEI = relatorioConsolidado.tabelas.filter(
    (t) => !t.nome.toUpperCase().includes("EMEI"),
  );

  const calcularConsolidado = (
    refAlimentacao: React.RefObject<TabelaAlimentacaoHandle | null>,
    refDietaA: React.RefObject<TabelaDietasHandle | null>,
    refDietaB: React.RefObject<TabelaDietasHandle | null>,
  ) => {
    const alimentacao = refAlimentacao.current?.getTotais();
    const dietaA = refDietaA.current?.getTotais();
    const dietaB = refDietaB.current?.getTotais();

    return {
      quantidade:
        (alimentacao?.totalAtendimentosGeral ?? 0) +
        (dietaA?.totalConsumoGeral ?? 0) +
        (dietaB?.totalConsumoGeral ?? 0),

      valor:
        (alimentacao?.valorTotalGeral ?? 0) +
        (dietaA?.valorTotalGeral ?? 0) +
        (dietaB?.valorTotalGeral ?? 0),
    };
  };

  useEffect(() => {
    const cei = calcularConsolidado(
      refAlimentacaoCEI,
      refDietaACEI,
      refDietaBCEI,
    );

    const emei = calcularConsolidado(
      refAlimentacaoEMEI,
      refDietaAEMEI,
      refDietaBEMEI,
    );

    setConsolidadoCEI(cei);
    setConsolidadoEMEI(emei);
  }, [relatorioConsolidado, faixasEtarias, tiposAlimentacao, totaisConsumo]);

  const cards = useMemo(() => {
    return [
      {
        titulo: "CONSOLIDADO CEI (A + B + C)",
        quantidade: consolidadoCEI.quantidade,
        valor: consolidadoCEI.valor,
      },
      {
        titulo: "CONSOLIDADO INFANTIL - EMEI (INF. A + INF. B + INF. C)",
        quantidade: consolidadoEMEI.quantidade,
        tituloQuantidade: "QUANTIDADE SERVIDA (INF. A + INF. B + INF. C):",
        valor: consolidadoEMEI.valor,
        tituloValor: "VALOR DO FATURAMENTO TOTAL (INF. A + INF. B + INF. C):",
      },
      {
        titulo: "CONSOLIDADO TOTAL (A + B + C + INF. A + INF. B + INF. C)",
        quantidade: consolidadoEMEI.quantidade + consolidadoCEI.quantidade,
        tituloQuantidade: "QUANTIDADE SERVIDA:",
        valor: consolidadoEMEI.valor + consolidadoCEI.valor,
        tituloValor: "VALOR DO FATURAMENTO TOTAL:",
      },
    ];
  }, [consolidadoCEI, consolidadoEMEI]);

  return (
    <div>
      <div className="d-flex flex-column gap-4">
        <TabelaAlimentacaoCEI
          ref={refAlimentacaoCEI}
          tabelas={_TABELAS_CEI}
          faixasEtarias={faixasEtarias}
          totaisConsumo={_TOTAIS_CONSUMO_POR_FAIXA_ETARIA}
          ordem="A"
          possuiReajuste={relatorioConsolidado.possui_reajuste}
        />
        <TabelaDietasCEI
          ref={refDietaACEI}
          tabelas={_TABELAS_CEI}
          tipoDieta="TIPO A"
          faixasEtarias={faixasEtarias}
          totaisConsumo={_TOTAIS_CONSUMO_POR_FAIXA_ETARIA}
          ordem="B"
        />
        <TabelaDietasCEI
          ref={refDietaBCEI}
          tabelas={_TABELAS_CEI}
          tipoDieta="TIPO B"
          faixasEtarias={faixasEtarias}
          totaisConsumo={_TOTAIS_CONSUMO_POR_FAIXA_ETARIA}
          ordem="C"
        />
      </div>

      <h2 className="titulo-relatorio-financeiro">
        Alimentações TURMA INFANTIL da CEMEI
      </h2>

      <div className="d-flex flex-column gap-4">
        <TabelaAlimentacao
          ref={refAlimentacaoEMEI}
          tabelas={_TABELAS_EMEI}
          tiposAlimentacao={_TIPOS_ALIMENTACAO}
          totaisConsumo={_TOTAIS_CONSUMO_POR_ALIMENTACAO}
          ordem="INF. A"
          unidade="CEMEI"
          possuiReajuste={relatorioConsolidado.possui_reajuste}
        />
        <TabelaDietas
          ref={refDietaAEMEI}
          tabelas={_TABELAS_EMEI}
          tipoDieta="TIPO A"
          tiposAlimentacao={tiposAlimentacao}
          totaisConsumo={_TOTAIS_CONSUMO_POR_ALIMENTACAO}
          ordem="INF. B"
          unidade="CEMEI"
        />
        <TabelaDietas
          ref={refDietaBEMEI}
          tabelas={_TABELAS_EMEI}
          tipoDieta="TIPO B"
          tiposAlimentacao={tiposAlimentacao}
          totaisConsumo={_TOTAIS_CONSUMO_POR_ALIMENTACAO}
          ordem="INF. C"
          unidade="CEMEI"
        />
        <TabelaDescontos descontos={descontos} />
      </div>

      {cards.map((card, index) => (
        <div className="mt-4" key={index}>
          <ConsolidadoTotal
            titulo={card.titulo}
            quantidade={card.quantidade}
            tituloQuantidade={card.tituloQuantidade}
            valor={card.valor}
            tituloValor={card.tituloValor}
            descontos={index === cards.length - 1 ? descontos : undefined}
          />
        </div>
      ))}
    </div>
  );
};
