import {
  converterValorParaDecimal,
  trocaAcentuadasPorSemAcento,
} from "src/helpers/utilities";

export const padronizarTextoMaiusculoSemAcento = (valor) => {
  if (valor === null || valor === undefined) return valor;
  return trocaAcentuadasPorSemAcento(String(valor))
    .toUpperCase()
    .replace(/-/g, " ")
    .replace(/[^A-Z0-9 ]/g, "");
};

export const CATEGORIA_FLV = "FLV";

export const ehCategoriaSemLote = (categoria, categoriasSemLote) => {
  if (!categoria) return false;
  if (Array.isArray(categoriasSemLote) && categoriasSemLote.length > 0) {
    return categoriasSemLote.includes(categoria);
  }
  return categoria === CATEGORIA_FLV;
};

export const PLACEHOLDER_CATEGORIA = {
  uuid: "",
  nome: "Selecione a Categoria",
};

export const PLACEHOLDER_TIPO_OCORRENCIA = {
  uuid: "",
  nome: "Selecione o Tipo de Ocorrência",
};

export const PLACEHOLDER_MOTIVO = {
  uuid: "",
  nome: "Selecione o Motivo / Justificativa",
};

export const mapearOpcoes = (opcoes = []) =>
  opcoes.map((opcao) => ({ uuid: opcao.valor, nome: opcao.label }));

const filtrarOpcoes = (opcoes = [], valoresPermitidos) => {
  if (!Array.isArray(valoresPermitidos)) return [];
  const permitidos = new Set(valoresPermitidos);
  return opcoes.filter((opcao) => permitidos.has(opcao.uuid));
};

export const opcoesTipoPorCategoria = (categoria, opcoes, mapa) => [
  PLACEHOLDER_TIPO_OCORRENCIA,
  ...filtrarOpcoes(opcoes, mapa?.[categoria]),
];

export const opcoesMotivoPorCategoriaETipo = (
  categoria,
  tipo,
  opcoes,
  mapa,
) => [PLACEHOLDER_MOTIVO, ...filtrarOpcoes(opcoes, mapa?.[categoria]?.[tipo])];

export const calcularQuantidadeTotal = (lotes = []) =>
  lotes.reduce((soma, lote) => {
    const numero = Number(
      converterValorParaDecimal(lote?.quantidade_problema_devolucao),
    );
    return soma + (Number.isNaN(numero) ? 0 : numero);
  }, 0);

export const MSG_LOTE_DUPLICADO =
  "Este lote já foi informado para o produto. Verifique os dados e tente novamente.";

export const indicesLotesDuplicados = (lotes = []) => {
  const primeirasOcorrencias = new Map();
  const duplicados = new Set();
  lotes.forEach((lote, index) => {
    const numeroLote = lote?.lote?.trim();
    const marca = lote?.marca?.trim();
    const dataFabricacao = lote?.data_fabricacao;
    const dataValidade = lote?.data_validade;
    if (!numeroLote || !marca || !dataFabricacao || !dataValidade) return;
    const chave = `${numeroLote}|${marca}|${dataFabricacao}|${dataValidade}`;
    if (primeirasOcorrencias.has(chave)) {
      duplicados.add(index);
    } else {
      primeirasOcorrencias.set(chave, index);
    }
  });
  return duplicados;
};

export const criarLote = () => ({
  lote: "",
  marca: "",
  data_fabricacao: "",
  data_validade: "",
  quantidade_problema_devolucao: "0",
});

export const loteEstaCompleto = (lote) =>
  Boolean(
    lote &&
      lote.lote?.trim() &&
      lote.marca?.trim() &&
      lote.data_fabricacao &&
      lote.data_validade &&
      lote.quantidade_problema_devolucao !== "" &&
      lote.quantidade_problema_devolucao !== null &&
      lote.quantidade_problema_devolucao !== undefined,
  );

const REGEX_QUANTIDADE = /^-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$/;

export const quantidadeValida = (valor) => {
  if (valor === null || valor === undefined || valor === "") {
    return "Campo obrigatório";
  }

  if (!REGEX_QUANTIDADE.test(String(valor).trim())) {
    return "Informe um número válido";
  }

  const numero = Number(converterValorParaDecimal(valor));

  if (Number.isNaN(numero)) {
    return "Informe um número válido";
  }

  if (numero < 0) {
    return "Informe um valor maior ou igual a zero";
  }

  return undefined;
};

export const montarPayload = (values, anexos = [], semLote = false) => {
  const categoriaSemLote = semLote || ehCategoriaSemLote(values.categoria);
  const lotes = categoriaSemLote
    ? [
        {
          quantidade_problema_devolucao: converterValorParaDecimal(
            values.lotes?.[0]?.quantidade_problema_devolucao,
          ),
        },
      ]
    : (values.lotes || []).map((lote) => ({
        lote: lote.lote?.trim(),
        marca: lote.marca?.trim(),
        data_fabricacao: lote.data_fabricacao,
        data_validade: lote.data_validade,
        quantidade_problema_devolucao: converterValorParaDecimal(
          lote.quantidade_problema_devolucao,
        ),
      }));

  return {
    categoria: values.categoria,
    produto: values.produto?.trim(),
    unidade_medida: values.unidade_medida,
    tipo_ocorrencia: values.tipo_ocorrencia,
    motivo: values.motivo,
    descricao_detalhada: values.descricao_detalhada?.trim(),
    lotes,
    anexos: anexos.map((anexo) => ({
      nome: anexo.nome,
      arquivo: anexo.arquivo,
    })),
  };
};
