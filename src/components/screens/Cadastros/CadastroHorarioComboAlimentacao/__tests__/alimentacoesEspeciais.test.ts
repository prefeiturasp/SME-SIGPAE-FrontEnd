import { montarHorariosEspeciais } from "../helpers/alimentacoesEspeciais";

const UUID_ESCOLA = "2b6d919f-976d-47e3-a269-a0eafbb89224";
const UUID_PERIODO = "709b828e-5f65-4e34-ad88-6ebdfe060d88";
const DATA_REFERENCIA = new Date(2026, 10, 5, 12);

const criarPermissoes = (
  alimentacoesHabilitadas: string[] = [
    "2_refeicao_1_oferta",
    "2_sobremesa_1_oferta",
  ],
) => ({
  alimentacoes_lancamentos_especiais: [
    {
      nome: "2ª Refeição 1ª oferta",
      name: "2_refeicao_1_oferta",
      uuid: null,
    },
    {
      nome: "Repetição 2ª Refeição",
      name: "repeticao_2_refeicao",
      uuid: null,
    },
    {
      nome: "2ª Sobremesa 1ª oferta",
      name: "2_sobremesa_1_oferta",
      uuid: null,
    },
    {
      nome: "Repetição 2ª Sobremesa",
      name: "repeticao_2_sobremesa",
      uuid: null,
    },
    { nome: "2º Lanche 4h", name: "2_lanche_4h", uuid: null },
    { nome: "2º Lanche 5h", name: "2_lanche_5h", uuid: null },
    { nome: "Lanche Extra", name: "lanche_extra", uuid: null },
  ],
  permissoes_por_dia: [
    {
      dia: "05",
      periodo: "MANHA",
      alimentacoes: alimentacoesHabilitadas,
      permissao_id_externo: "A12BC",
    },
  ],
});

describe("montarHorariosEspeciais", () => {
  it("monta as duas alimentações autorizadas com os dados da escola e do período", () => {
    const horarios = montarHorariosEspeciais(
      criarPermissoes(),
      UUID_ESCOLA,
      UUID_PERIODO,
      DATA_REFERENCIA,
    );

    expect(horarios).toEqual([
      expect.objectContaining({
        label: "2ª Refeição",
        escola: UUID_ESCOLA,
        periodo_escolar: UUID_PERIODO,
      }),
      expect.objectContaining({
        label: "2ª Sobremesa",
        escola: UUID_ESCOLA,
        periodo_escolar: UUID_PERIODO,
      }),
    ]);
  });

  it.each([
    ["2ª Refeição", "2_refeicao_1_oferta"],
    ["2ª Sobremesa", "2_sobremesa_1_oferta"],
  ])(
    "exibe apenas %s quando somente ela está autorizada no dia",
    (rotulo, identificador) => {
      const horarios = montarHorariosEspeciais(
        criarPermissoes([identificador]),
        UUID_ESCOLA,
        UUID_PERIODO,
        DATA_REFERENCIA,
      );

      expect(horarios.map((horario) => horario.label)).toEqual([rotulo]);
    },
  );

  it("não exibe alimentações permitidas somente antes ou depois da data de referência", () => {
    const permissoes = criarPermissoes();
    const permissao = permissoes.permissoes_por_dia[0];
    permissoes.permissoes_por_dia = [
      { ...permissao, dia: "04" },
      { ...permissao, dia: "06" },
    ];

    expect(
      montarHorariosEspeciais(
        permissoes,
        UUID_ESCOLA,
        UUID_PERIODO,
        DATA_REFERENCIA,
      ),
    ).toEqual([]);
  });

  it("não inclui repetições, segundos lanches ou lanche extra", () => {
    const permissoes = criarPermissoes([
      "repeticao_2_refeicao",
      "repeticao_2_sobremesa",
      "2_lanche_4h",
      "2_lanche_5h",
      "lanche_extra",
    ]);

    expect(
      montarHorariosEspeciais(
        permissoes,
        UUID_ESCOLA,
        UUID_PERIODO,
        DATA_REFERENCIA,
      ),
    ).toEqual([]);
  });

  it("não exibe alimentações sem permissão por dia, mesmo quando constam na lista recebida", () => {
    const permissoes = criarPermissoes();
    permissoes.permissoes_por_dia = [];

    expect(
      montarHorariosEspeciais(
        permissoes,
        UUID_ESCOLA,
        UUID_PERIODO,
        DATA_REFERENCIA,
      ),
    ).toEqual([]);
  });

  it("retorna uma lista vazia quando a API não informa permissões", () => {
    const permissoes = {
      alimentacoes_lancamentos_especiais: [],
      permissoes_por_dia: [],
    };

    expect(
      montarHorariosEspeciais(
        permissoes,
        UUID_ESCOLA,
        UUID_PERIODO,
        DATA_REFERENCIA,
      ),
    ).toEqual([]);
  });

  it("não duplica alimentações quando existem permissões sobrepostas no mesmo dia", () => {
    const permissoes = criarPermissoes();
    permissoes.permissoes_por_dia.push({
      ...permissoes.permissoes_por_dia[0],
      permissao_id_externo: "D34EF",
    });

    const horarios = montarHorariosEspeciais(
      permissoes,
      UUID_ESCOLA,
      UUID_PERIODO,
      DATA_REFERENCIA,
    );

    expect(horarios.map((horario) => horario.label)).toEqual([
      "2ª Refeição",
      "2ª Sobremesa",
    ]);
  });

  it("preserva os dados recebidos da API", () => {
    const permissoes = criarPermissoes();
    const dadosOriginais = JSON.parse(JSON.stringify(permissoes));

    montarHorariosEspeciais(
      permissoes,
      UUID_ESCOLA,
      UUID_PERIODO,
      DATA_REFERENCIA,
    );

    expect(permissoes).toEqual(dadosOriginais);
  });
});
