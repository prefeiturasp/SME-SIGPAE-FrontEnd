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

export const criarOcorrencia = () => ({
  lotes: [criarLote()],
});

export const quantidadePreenchida = (valor) =>
  valor !== "" &&
  valor !== null &&
  valor !== undefined &&
  String(valor).trim() !== "";

export const loteEstaCompleto = (lote) =>
  Boolean(
    lote &&
      lote.lote?.trim() &&
      lote.marca?.trim() &&
      lote.data_fabricacao &&
      lote.data_validade &&
      quantidadePreenchida(lote.quantidade_problema_devolucao),
  );

export const ocorrenciaEstaCompleta = (
  ocorrencia,
  anexos = [],
  opcoesMemorando = {},
) => {
  if (!ocorrencia) return false;

  const camposBasicosPreenchidos = Boolean(
    ocorrencia.categoria &&
      ocorrencia.produto?.trim() &&
      ocorrencia.unidade_medida &&
      ocorrencia.tipo_ocorrencia &&
      ocorrencia.motivo,
  );
  if (!camposBasicosPreenchidos) return false;

  const exigeDescricao = opcoesMemorando.motivos_que_exigem_descricao?.includes(
    ocorrencia.motivo,
  );
  if (exigeDescricao && !ocorrencia.descricao_detalhada?.trim()) {
    return false;
  }

  const semLote = ehCategoriaSemLote(
    ocorrencia.categoria,
    opcoesMemorando.categorias_sem_lote,
  );
  const lotesPreenchidos = semLote
    ? quantidadePreenchida(ocorrencia.lotes?.[0]?.quantidade_problema_devolucao)
    : Array.isArray(ocorrencia.lotes) &&
      ocorrencia.lotes.length > 0 &&
      ocorrencia.lotes.every(loteEstaCompleto);

  if (!lotesPreenchidos) return false;

  return Array.isArray(anexos) && anexos.length > 0;
};

export const ocorrenciaAbaixoDoMinimo = (
  ocorrencia,
  opcoesUnidadeMedida = [],
  opcoesMemorando = {},
) => {
  if (!ocorrencia) return false;
  const semLote = ehCategoriaSemLote(
    ocorrencia.categoria,
    opcoesMemorando.categorias_sem_lote,
  );
  if (semLote) return false;

  const abreviacaoUnidade =
    opcoesUnidadeMedida.find(
      (opcao) => opcao.uuid === ocorrencia.unidade_medida,
    )?.nome || "";
  const exigeQuantidadeMinima =
    opcoesMemorando.tipos_que_exigem_quantidade_minima?.includes(
      ocorrencia.tipo_ocorrencia,
    ) && abreviacaoUnidade.toLowerCase() === "kg";

  if (!exigeQuantidadeMinima) return false;

  const quantidadeTotal = calcularQuantidadeTotal(ocorrencia.lotes);
  return quantidadeTotal < opcoesMemorando.quantidade_minima_retirada_kg;
};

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

export const montarPayloadOcorrencia = (
  ocorrencia,
  anexos = [],
  categoriasSemLote = [],
) => {
  const categoriaSemLote = ehCategoriaSemLote(
    ocorrencia.categoria,
    categoriasSemLote,
  );
  const lotes = categoriaSemLote
    ? [
        {
          quantidade_problema_devolucao: converterValorParaDecimal(
            ocorrencia.lotes?.[0]?.quantidade_problema_devolucao,
          ),
        },
      ]
    : (ocorrencia.lotes || []).map((lote) => ({
        lote: lote.lote?.trim(),
        marca: lote.marca?.trim(),
        data_fabricacao: lote.data_fabricacao,
        data_validade: lote.data_validade,
        quantidade_problema_devolucao: converterValorParaDecimal(
          lote.quantidade_problema_devolucao,
        ),
      }));

  return {
    categoria: ocorrencia.categoria,
    produto: ocorrencia.produto?.trim(),
    unidade_medida: ocorrencia.unidade_medida,
    tipo_ocorrencia: ocorrencia.tipo_ocorrencia,
    motivo: ocorrencia.motivo,
    descricao_detalhada: ocorrencia.descricao_detalhada?.trim(),
    lotes,
    anexos: anexos.map((anexo) => ({
      nome: anexo.nome,
      arquivo: anexo.arquivo,
    })),
  };
};

export const montarPayload = (
  values,
  anexosPorOcorrencia = [],
  categoriasSemLote = [],
) => ({
  ocorrencias: (values.ocorrencias || []).map((ocorrencia, index) =>
    montarPayloadOcorrencia(
      ocorrencia,
      anexosPorOcorrencia[index] || [],
      categoriasSemLote,
    ),
  ),
});
