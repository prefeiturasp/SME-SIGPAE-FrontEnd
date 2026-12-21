import React, { useEffect, useMemo, useRef, useState } from "react";
import { ConsolidadoTotal } from "../ConsolidadoTotal";
import { TabelaDescontos } from "./TabelaDescontos";
import { ResumoDescontos } from "../../types";
import { TabelaAlimentacaoHandle, TabelaDietasHandle } from "../../types";
import { TabelaAlimentacao } from "./TabelaAlimentacao";
import { TipoAlimentacao } from "src/services/medicaoInicial/parametrizacao_financeira.interface";
import { RelatorioFinanceiroConsolidado } from "src/interfaces/relatorio_financeiro.interface";
import { TabelaDietas } from "./TabelaDietas";

type Props = {
  relatorioConsolidado: RelatorioFinanceiroConsolidado;
  tiposAlimentacao: Array<TipoAlimentacao>;
  totaisConsumo: any;
  descontos?: ResumoDescontos;
};

export default ({
  relatorioConsolidado,
  tiposAlimentacao,
  totaisConsumo,
  descontos,
}: Props) => {
  const [consolidadoInfantil, setConsolidadoInfantil] = useState({
    quantidade: 0,
    valor: 0,
  });

  const [consolidadoFundamental, setConsolidadoFundamental] = useState({
    quantidade: 0,
    valor: 0,
  });

  const refAlimentacaoInfantil = useRef<TabelaAlimentacaoHandle>(null);
  const refDietaAFundamental = useRef<TabelaDietasHandle>(null);
  const refDietaBFundamental = useRef<TabelaDietasHandle>(null);

  const refAlimentacaoFundamental = useRef<TabelaAlimentacaoHandle>(null);
  const refDietaAInfantil = useRef<TabelaDietasHandle>(null);
  const refDietaBInfantil = useRef<TabelaDietasHandle>(null);

  const _TIPOS_ALIMENTACAO = [
    ...tiposAlimentacao,
    { uuid: "Kit Lanche", nome: "Kit Lanche" },
  ];

  const _TABELAS_INFANTIL = relatorioConsolidado.tabelas.filter((t) =>
    t.nome.toUpperCase().includes("INFANTIL"),
  );

  const _TABELAS_FUNDAMENTAL = relatorioConsolidado.tabelas.filter((t) =>
    t.nome.toUpperCase().includes("FUNDAMENTAL"),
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
    const infantil = calcularConsolidado(
      refAlimentacaoInfantil,
      refDietaAInfantil,
      refDietaBInfantil,
    );

    const fundamental = calcularConsolidado(
      refAlimentacaoFundamental,
      refDietaAFundamental,
      refDietaBFundamental,
    );

    setConsolidadoInfantil(infantil);
    setConsolidadoFundamental(fundamental);
  }, []);

  const cards = useMemo(() => {
    return [
      {
        titulo: "CONSOLIDADO INFANTIL (INF. A + INF. B + INF. C)",
        quantidade: consolidadoInfantil.quantidade,
        tituloQuantidade: "QUANTIDADE SERVIDA (INF. A + INF. B + INF. C):",
        valor: consolidadoInfantil.valor,
        tituloValor: "VALOR DO FATURAMENTO TOTAL (INF. A + INF. B + INF. C):",
      },
      {
        titulo: "CONSOLIDADO FUNDAMENTAL (FUND. A + FUND. B + FUND. C)",
        quantidade: consolidadoFundamental.quantidade,
        tituloQuantidade: "QUANTIDADE SERVIDA (FUND. A + FUND. B + FUND. C):",
        valor: consolidadoFundamental.valor,
        tituloValor:
          "VALOR DO FATURAMENTO TOTAL (FUND. A + FUND. B + FUND. C):",
      },
      {
        titulo:
          "CONSOLIDADO TOTAL (INF. A + INF. B + INF. C + FUND. A + FUND. B + FUND. C)",
        quantidade:
          consolidadoFundamental.quantidade + consolidadoInfantil.quantidade,
        tituloQuantidade: "QUANTIDADE SERVIDA:",
        valor: consolidadoFundamental.valor + consolidadoInfantil.valor,
        tituloValor: "VALOR DO FATURAMENTO TOTAL:",
      },
    ];
  }, [consolidadoInfantil, consolidadoFundamental]);

  return (
    <div>
      <h2 className="titulo-relatorio-financeiro">
        Alimentações TURMA INFANTIL da EMEBS
      </h2>
      <div className="d-flex flex-column gap-4">
        <TabelaAlimentacao
          ref={refAlimentacaoInfantil}
          tabelas={_TABELAS_INFANTIL}
          tiposAlimentacao={_TIPOS_ALIMENTACAO}
          totaisConsumo={totaisConsumo["INFANTIL"]}
          ordem="INF. A"
          unidade="EMEBS Infantil"
          possuiReajuste={relatorioConsolidado.possui_reajuste}
        />
        <TabelaDietas
          ref={refDietaAInfantil}
          tabelas={_TABELAS_INFANTIL}
          tipoDieta="TIPO A"
          tiposAlimentacao={tiposAlimentacao}
          totaisConsumo={totaisConsumo["INFANTIL"]}
          ordem="INF. B"
        />
        <TabelaDietas
          ref={refDietaBInfantil}
          tabelas={_TABELAS_INFANTIL}
          tipoDieta="TIPO B"
          tiposAlimentacao={tiposAlimentacao}
          totaisConsumo={totaisConsumo["INFANTIL"]}
          ordem="INF. C"
        />
      </div>

      <h2 className="titulo-relatorio-financeiro">
        Alimentações TURMA FUNDAMENTAL da EMEBS
      </h2>
      <div className="d-flex flex-column gap-4">
        <TabelaAlimentacao
          ref={refAlimentacaoFundamental}
          tabelas={_TABELAS_FUNDAMENTAL}
          tiposAlimentacao={_TIPOS_ALIMENTACAO}
          totaisConsumo={totaisConsumo["FUNDAMENTAL"]}
          ordem="FUND. A"
          unidade="EMEBS Fundamental"
          possuiReajuste={relatorioConsolidado.possui_reajuste}
        />
        <TabelaDietas
          ref={refDietaAFundamental}
          tabelas={_TABELAS_FUNDAMENTAL}
          tipoDieta="TIPO A"
          tiposAlimentacao={tiposAlimentacao}
          totaisConsumo={totaisConsumo["FUNDAMENTAL"]}
          ordem="FUND. B"
        />
        <TabelaDietas
          ref={refDietaBFundamental}
          tabelas={_TABELAS_FUNDAMENTAL}
          tipoDieta="TIPO B"
          tiposAlimentacao={tiposAlimentacao}
          totaisConsumo={totaisConsumo["FUNDAMENTAL"]}
          ordem="FUND. C"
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
