import { desabilitarField } from "src/components/screens/LancamentoInicial/PeriodoLancamentoMedicaoInicialCEI/helper.jsx";

describe("desabilitarField CEI/CEMEI", () => {
  const baseArgs = () => ({
    dia: 1,
    rowName: "frequencia",
    categoria: 1,
    nomeCategoria: "ALIMENTAÇÃO",
    values: {
      frequencia__dia_1__categoria_1: "10",
      frequencia__faixa_1__dia_1__categoria_1: "10",
      matriculados__faixa_1__dia_1__categoria_1: "10",
      dietas_autorizadas__faixa_1__dia_1__categoria_1: "5",
      matriculados__dia_1__categoria_1: "10",
      dietas_autorizadas__dia_1__categoria_1: "5",
    },
    mesAnoConsiderado: new Date("2023-10-01"),
    mesAnoDefault: new Date("2023-10-01"),
    inclusoesAutorizadas: [{ dia: 1, alimentacoes: "lanche, refeicao" }],
    validacaoDiaLetivo: jest.fn(() => true),
    validacaoSemana: jest.fn(() => false),
    location: {
      state: { status_periodo: "MEDICAO_EM_ABERTO_PARA_PREENCHIMENTO_UE" },
    },
    valoresPeriodosLancamentos: [],
    feriadosNoMes: [],
    uuidFaixaEtaria: 1,
    diasParaCorrecao: [],
    ehEmeiDaCemeiLocation: false,
    ehSolicitacoesAlimentacaoLocation: false,
    permissoesLancamentosEspeciaisPorDia: [],
    alimentacoesLancamentosEspeciais: [],
    ehProgramasEProjetosLocation: false,
    dadosValoresInclusoesAutorizadasState: {},
    kitLanchesAutorizadas: [],
    alteracoesAlimentacaoAutorizadas: [],
    ehUltimoDiaLetivoDoAno: jest.fn(() => false),
    calendarioMesConsiderado: [{ dia: 1 }],
    ehRecreioNasFerias: false,
    categoriasDeMedicao: [{ id: 1, nome: "ALIMENTAÇÃO" }],
    ehFaixaMenorDeUmAno: false,
  });

  const call = (a) =>
    desabilitarField(
      a.dia,
      a.rowName,
      a.categoria,
      a.nomeCategoria,
      a.values,
      a.mesAnoConsiderado,
      a.mesAnoDefault,
      a.inclusoesAutorizadas,
      a.validacaoDiaLetivo,
      a.validacaoSemana,
      a.location,
      a.valoresPeriodosLancamentos,
      a.feriadosNoMes,
      a.uuidFaixaEtaria,
      a.diasParaCorrecao,
      a.ehEmeiDaCemeiLocation,
      a.ehSolicitacoesAlimentacaoLocation,
      a.permissoesLancamentosEspeciaisPorDia,
      a.alimentacoesLancamentosEspeciais,
      a.ehProgramasEProjetosLocation,
      a.dadosValoresInclusoesAutorizadasState,
      a.kitLanchesAutorizadas,
      a.alteracoesAlimentacaoAutorizadas,
      a.ehUltimoDiaLetivoDoAno,
      a.calendarioMesConsiderado,
      a.ehRecreioNasFerias,
      a.categoriasDeMedicao,
      a.ehFaixaMenorDeUmAno,
    );
  describe("Regras gerais", () => {
    it("deve desabilitar quando valor é mês anterior", () => {
      // cenário: bloqueio direto por mês anterior
      const a = baseArgs();
      a.values["frequencia__dia_1__categoria_1"] = "Mês anterior";
      expect(call(a)).toBe(true);
    });

    it("deve desabilitar por status aprovado", () => {
      // cenário: status bloqueado
      const a = baseArgs();
      a.location.state.status_periodo = "MEDICAO_APROVADA_PELA_DRE";
      expect(call(a)).toBe(true);
    });

    it("deve permitir quando inclusão válida alimentação", () => {
      // cenário: inclusão autorizada válida
      const a = baseArgs();
      expect(call(a)).toBe(false);
    });

    it("não deve bloquear dezembro de outro ano por ser o mesmo mês do calendário", () => {
      const a = baseArgs();
      a.mesAnoConsiderado = new Date(2025, 11, 1);
      a.mesAnoDefault = new Date(2026, 11, 15);
      a.dia = 15;
      a.values = {
        frequencia__faixa_1__dia_15__categoria_1: "10",
        matriculados__faixa_1__dia_15__categoria_1: "10",
        dietas_autorizadas__faixa_1__dia_15__categoria_1: "5",
      };
      expect(call(a)).toBe(false);
    });

    it("deve desabilitar quando recreio e fim de semana sem inclusão", () => {
      // cenário: recreio + fim de semana
      const a = baseArgs();
      a.ehRecreioNasFerias = true;
      a.inclusoesAutorizadas = [];
      a.feriadosNoMes = [1];
      expect(call(a)).toBe(true);
    });

    it("deve desabilitar dieta quando não há valor", () => {
      // cenário: dieta sem valor
      const a = baseArgs();
      a.nomeCategoria = "DIETA ESPECIAL";
      a.values["dietas_autorizadas__faixa_1__dia_1__categoria_1"] = 0;
      expect(call(a)).toBe(true);
    });

    it("deve bloquear quando não há inclusão em programas", () => {
      // cenário: programas sem inclusão
      const a = baseArgs();
      a.ehProgramasEProjetosLocation = true;
      a.inclusoesAutorizadas = [];
      expect(call(a)).toBe(true);
    });

    it("deve permitir alimentação especial válida", () => {
      // cenário: alimentação especial permitida
      const a = baseArgs();
      a.permissoesLancamentosEspeciaisPorDia = [
        { dia: 1, alimentacoes: ["frequencia"] },
      ];
      a.alimentacoesLancamentosEspeciais = ["frequencia"];
      expect(call(a)).toBe(false);
    });

    it("deve bloquear alimentação especial fora do dia", () => {
      // cenário: alimentação especial não permitida
      const a = baseArgs();

      a.nomeCategoria = "ALIMENTAÇÃO";
      a.rowName = "frequencia";

      a.ehProgramasEProjetosLocation = true;

      a.permissoesLancamentosEspeciaisPorDia = [{ dia: 1, alimentacoes: [] }];

      a.alimentacoesLancamentosEspeciais = ["frequencia"];

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar solicitações sem autorização", () => {
      // cenário: kit_lanche não autorizado
      const a = baseArgs();
      a.nomeCategoria = "SOLICITAÇÕES";
      a.rowName = "kit_lanche";
      expect(call(a)).toBe(true);
    });

    it("deve permitir solicitações quando autorizado", () => {
      // cenário: kit autorizado
      const a = baseArgs();
      a.nomeCategoria = "SOLICITAÇÕES";
      a.rowName = "kit_lanche";
      a.kitLanchesAutorizadas = [{ dia: 1 }];
      expect(call(a)).toBe(false);
    });

    it("deve desabilitar quando não é dia letivo", () => {
      // cenário: dia inválido
      const a = baseArgs();

      a.validacaoDiaLetivo = jest.fn(() => false);
      a.inclusoesAutorizadas = [];
      a.permissoesLancamentosEspeciaisPorDia = null;
      a.alimentacoesLancamentosEspeciais = [];

      expect(call(a)).toBe(true);
    });

    it("deve permitir frequência no fluxo final", () => {
      // cenário: fluxo final válido
      const a = baseArgs();
      expect(call(a)).toBe(false);
    });

    it("deve bloquear o dia atual ou futuro em dezembro", () => {
      const a = baseArgs();

      a.mesAnoConsiderado = new Date(2026, 11, 1);
      a.mesAnoDefault = new Date(2026, 11, 15);
      a.dia = 15;

      expect(call(a)).toBe(true);
    });

    it("deve bloquear dezembro usando o mês da solicitação mesmo com mês considerado diferente", () => {
      const a = baseArgs();

      a.mesAnoConsiderado = new Date(2026, 10, 1);
      a.mesAnoDefault = new Date(2026, 10, 18);
      a.location.state.solicitacaoMedicaoInicial = {
        mes: "12",
        ano: "2026",
      };
      a.dia = 1;

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar quando está em correção e dia não pode corrigir", () => {
      // cenário: correção ativa mas dia inválido
      const a = baseArgs();

      a.location.state.status_periodo = "MEDICAO_CORRECAO_SOLICITADA";
      a.diasParaCorrecao = []; // força false

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar em escola CEMEI sem valores obrigatórios", () => {
      // cenário: escola tipo CEMEI sem matriculados
      const a = baseArgs();

      a.location.state = {
        ...a.location.state,
        escola: "CEMEI TESTE",
        periodo: "INTEGRAL",
      };

      a.values["matriculados__faixa_1__dia_1__categoria_1"] = null;

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar quando rowName é numero_de_alunos no bloco final", () => {
      // cenário: campo explicitamente bloqueado
      const a = baseArgs();

      a.rowName = "numero_de_alunos";

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar lanche emergencial quando não autorizado", () => {
      // cenário: lanche emergencial não autorizado
      const a = baseArgs();

      a.nomeCategoria = "SOLICITAÇÕES";
      a.rowName = "lanche_emergencial";

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar dieta em programas quando valor é nulo", () => {
      // cenário: dieta sem valor
      const a = baseArgs();

      a.ehProgramasEProjetosLocation = true;
      a.nomeCategoria = "DIETA ESPECIAL";

      a.values["dietas_autorizadas__dia_1__categoria_1"] = null;

      expect(call(a)).toBe(true);
    });

    it("deve permitir quando está em correção e dia pode corrigir", () => {
      // cenário: correção ativa com dia válido
      const a = baseArgs();

      a.location.state.status_periodo = "MEDICAO_CORRECAO_SOLICITADA";

      a.diasParaCorrecao = [
        { dia: 1, categoria_medicao: 1, habilitado_correcao: true },
      ];

      expect(call(a)).toBe(false);
    });

    it("deve desabilitar solicitações quando dia é futuro no mês atual", () => {
      const a = baseArgs();

      a.nomeCategoria = "SOLICITAÇÕES";
      a.rowName = "kit_lanche";
      a.dia = 2;
      a.kitLanchesAutorizadas = [{ dia: 2 }];
      a.mesAnoConsiderado = new Date(2026, 9, 1);
      a.mesAnoDefault = new Date(2026, 9, 1);

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar em programas quando resultado é falso mesmo com dados no state", () => {
      // cenário real do código: resultado falso bloqueia antes
      const a = baseArgs();

      a.ehProgramasEProjetosLocation = true;

      a.dadosValoresInclusoesAutorizadasState = {
        frequencia__dia_1__categoria_1: true,
      };

      a.inclusoesAutorizadas = [];

      expect(call(a)).toBe(true);
    });

    it("deve usar valor da faixa etária quando valor padrão não existe", () => {
      // cenário: fallback para faixa etária
      const a = baseArgs();

      delete a.values["frequencia__dia_1__categoria_1"];

      a.values["frequencia__faixa_1__dia_1__categoria_1"] = "Mês anterior";

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar repeticao_refeicao em programas quando não há dados no state", () => {
      // cenário: repetição não influencia sem dados autorizados
      const a = baseArgs();

      a.ehProgramasEProjetosLocation = true;
      a.rowName = "repeticao_refeicao";

      a.dadosValoresInclusoesAutorizadasState = {};

      expect(call(a)).toBe(true);
    });
  });

  describe("Regras dietas especias bloquedas quando não existe log de matriculados", () => {
    it("deve desabilitar DIETA quando NÃO existe nenhum log de ALIMENTAÇÃO para o dia (qualquer faixa)", () => {
      // Logs de dieta chegam antes de alimentação; sem log em alimentação, bloquear dieta
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      // Remove a única chave de log de ALIMENTAÇÃO para o dia
      delete a.values["matriculados__faixa_1__dia_1__categoria_1"];

      expect(call(a)).toBe(true);
    });

    it("não deve desabilitar DIETA quando log de ALIMENTAÇÃO existe com valor zero (todos alunos em dieta)", () => {
      // Regra: se existe algum log de ALIMENTAÇÃO para o dia (mesmo que valor = 0),
      // libera o lançamento de DIETA.
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      // Usa mês diferente para evitar bloqueio por "dia passado no mês atual"
      a.mesAnoConsiderado = new Date(2023, 8, 1); // setembro 2023
      a.mesAnoDefault = new Date(2023, 10, 1); // novembro 2023
      // Log existe mas com valor zero (ex.: 1 aluno − 1 dieta = 0)
      a.values["matriculados__faixa_1__dia_1__categoria_1"] = "0";
      a.values["dietas_autorizadas__faixa_1__dia_1__categoria_1"] = "5";

      expect(call(a)).toBe(false);
    });

    it("deve desabilitar DIETA quando valorAlimentacao é null", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.values["matriculados__faixa_1__dia_1__categoria_1"] = null;

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar DIETA quando valorAlimentacao é string vazia", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.values["matriculados__faixa_1__dia_1__categoria_1"] = "";

      expect(call(a)).toBe(true);
    });

    it("deve desabilitar DIETA quando valorAlimentacao é 0", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.values["matriculados__faixa_1__dia_1__categoria_1"] = 0;

      expect(call(a)).toBe(true);
    });

    it("não deve desabilitar DIETA quando valorAlimentacao > 0", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.values["matriculados__faixa_1__dia_1__categoria_1"] = 10;

      expect(call(a)).toBe(false);
    });

    it("deve usar prefixo 'participantes' quando ehRecreioNasFerias = true", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.ehRecreioNasFerias = true;

      delete a.values["participantes__faixa_1__dia_1__categoria_1"];

      expect(call(a)).toBe(true);
    });

    it("deve usar prefixo 'numero_de_alunos' quando ehProgramasEProjetosLocation = true", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.ehProgramasEProjetosLocation = true;

      a.values["numero_de_alunos__dia_1__categoria_1"] = 0;

      expect(call(a)).toBe(true);
    });

    it("deve ignorar bloco DIETA e seguir fluxo normal quando rowName = dietas_autorizadas", () => {
      const a = baseArgs();

      a.nomeCategoria = "DIETA ESPECIAL";
      a.rowName = "dietas_autorizadas";

      // força cenário que bloquearia no bloco DIETA
      a.values["matriculados__faixa_1__dia_1__categoria_1"] = 0;

      // mas aqui ele NÃO entra no if → cai no fluxo geral → que bloqueia
      expect(call(a)).toBe(true);
    });

    it("deve bloquear DIETA em recreio quando NÃO existe nenhum log de ALIMENTAÇÃO para o dia", () => {
      // Sem chave participantes__faixa_* para o dia → sem log de alimentação → bloqueia dieta
      const a = baseArgs();

      a.dia = 1;
      a.nomeCategoria = "DIETA ESPECIAL";
      a.ehRecreioNasFerias = true;

      // Remove a chave de matriculados (prefixo 'participantes' p/ recreio)
      // e garante que não há nenhuma chave participantes__faixa_* para o dia
      delete a.values["matriculados__faixa_1__dia_1__categoria_1"];

      expect(call(a)).toBe(true);
    });

    it("deve usar faixa_null quando ehRecreioNasFerias = true e permitir DIETA quando valorAlimentacao válido", () => {
      const a = baseArgs();

      a.dia = 2;
      a.nomeCategoria = "DIETA ESPECIAL - TIPO B";
      a.categoria = 4;
      a.ehRecreioNasFerias = true;
      a.mesAnoConsiderado = new Date(2025, 9, 1);
      a.mesAnoDefault = new Date(2026, 9, 2);
      a.uuidFaixaEtaria = "1b77202d-fd0b-46b7-b4ec-04eb262efece";

      delete a.values["matriculados__faixa_1__dia_1__categoria_1"];

      a.values["participantes__faixa_null__dia_2__categoria_1"] = "100";
      a.values[
        "dietas_autorizadas__faixa_1b77202d-fd0b-46b7-b4ec-04eb262efece__dia_2__categoria_4"
      ] = "2";

      expect(call(a)).toBe(false);
    });

    it("deve desabilitar dia futuro do recreio apenas no mês e ano correntes", () => {
      const a = baseArgs();

      a.dia = 2;
      a.nomeCategoria = "DIETA ESPECIAL - TIPO B";
      a.categoria = 4;
      a.ehRecreioNasFerias = true;
      a.mesAnoConsiderado = new Date(2026, 9, 1);
      a.mesAnoDefault = new Date(2026, 9, 2);
      a.values["participantes__faixa_null__dia_2__categoria_1"] = "100";
      a.values["dietas_autorizadas__faixa_1__dia_2__categoria_4"] = "2";

      expect(call(a)).toBe(true);
    });
  });

  describe("Inclusão em sábado letivo no SGP - Integral EMEI da CEMEI", () => {
    const ALIMENTACOES_ESPECIAIS = [
      "2_refeicao_1_oferta",
      "repeticao_2_refeicao",
      "2_sobremesa_1_oferta",
      "repeticao_2_sobremesa",
    ];

    const argsSabadoIntegral = ({
      alimentacoesInclusao,
      comPermissionamento = true,
    }) => {
      const a = baseArgs();
      a.dia = "29";
      a.ehEmeiDaCemeiLocation = true;
      a.mesAnoConsiderado = new Date(2026, 7, 1);
      a.mesAnoDefault = new Date(2026, 8, 4);
      a.validacaoDiaLetivo = jest.fn(() => true);
      a.validacaoSemana = jest.fn(() => false);
      a.inclusoesAutorizadas = [
        { dia: "29", alimentacoes: alimentacoesInclusao },
      ];
      a.alimentacoesLancamentosEspeciais = ALIMENTACOES_ESPECIAIS;
      a.permissoesLancamentosEspeciaisPorDia = comPermissionamento
        ? [{ dia: "29", alimentacoes: ALIMENTACOES_ESPECIAIS }]
        : [{ dia: "29", alimentacoes: [] }];
      a.values = {
        matriculados__dia_29__categoria_1: "20",
        lanche__dia_29__categoria_1: "",
        refeicao__dia_29__categoria_1: "",
        sobremesa__dia_29__categoria_1: "",
        "2_refeicao_1_oferta__dia_29__categoria_1": "",
        repeticao_2_refeicao__dia_29__categoria_1: "",
        "2_sobremesa_1_oferta__dia_29__categoria_1": "",
        repeticao_2_sobremesa__dia_29__categoria_1: "",
      };
      return a;
    };

    const expectCampo = (a, rowName, habilitado) => {
      a.rowName = rowName;
      expect(call(a)).toBe(!habilitado);
    };

    it("inclusão somente com Lanche não libera refeição, sobremesa nem permissionamentos especiais", () => {
      const a = argsSabadoIntegral({ alimentacoesInclusao: "lanche" });

      expectCampo(a, "lanche", true);
      expectCampo(a, "refeicao", false);
      expectCampo(a, "sobremesa", false);
      expectCampo(a, "2_refeicao_1_oferta", false);
      expectCampo(a, "repeticao_2_refeicao", false);
      expectCampo(a, "2_sobremesa_1_oferta", false);
      expectCampo(a, "repeticao_2_sobremesa", false);
    });

    it("inclusão com Refeição e Sobremesa libera esses tipos e os permissionamentos especiais correspondentes", () => {
      const a = argsSabadoIntegral({
        alimentacoesInclusao: "refeicao, sobremesa",
      });

      expectCampo(a, "refeicao", true);
      expectCampo(a, "sobremesa", true);
      expectCampo(a, "2_refeicao_1_oferta", true);
      expectCampo(a, "repeticao_2_refeicao", true);
      expectCampo(a, "2_sobremesa_1_oferta", true);
      expectCampo(a, "repeticao_2_sobremesa", true);
      expectCampo(a, "lanche", false);
    });

    it("inclusão com Refeição e Sobremesa sem permissionamento especial não libera os campos adicionais", () => {
      const a = argsSabadoIntegral({
        alimentacoesInclusao: "refeicao, sobremesa",
        comPermissionamento: false,
      });

      expectCampo(a, "refeicao", true);
      expectCampo(a, "sobremesa", true);
      expectCampo(a, "2_refeicao_1_oferta", false);
      expectCampo(a, "repeticao_2_refeicao", false);
      expectCampo(a, "2_sobremesa_1_oferta", false);
      expectCampo(a, "repeticao_2_sobremesa", false);
    });
  });

  describe("Kit Lanche Passeio em dia sem atendimento regular na CEI Integral", () => {
    const argsKitLanche = ({ ehFaixaMenorDeUmAno = false } = {}) => {
      const a = baseArgs();
      a.dia = "18";
      a.values = {
        matriculados__faixa_1__dia_18__categoria_1: "0",
        frequencia__faixa_1__dia_18__categoria_1: "",
      };
      a.inclusoesAutorizadas = [];
      a.validacaoDiaLetivo = jest.fn(() => false);
      a.kitLanchesAutorizadas = [
        { dia: "18", numero_alunos: 20, kit_lanche_id_externo: "ABC12" },
      ];
      a.ehFaixaMenorDeUmAno = ehFaixaMenorDeUmAno;
      return a;
    };

    const argsKitLancheDieta = ({
      ehFaixaMenorDeUmAno = false,
      dietaAutorizada = "2",
    } = {}) => {
      const a = argsKitLanche({ ehFaixaMenorDeUmAno });
      a.nomeCategoria = "DIETA ESPECIAL - TIPO A";
      a.categoria = 4;
      a.values = {
        dietas_autorizadas__faixa_1__dia_18__categoria_4: dietaAutorizada,
        frequencia__faixa_1__dia_18__categoria_4: "",
      };
      return a;
    };

    it("libera a frequência em dia sem atendimento regular quando há kit lanche autorizado", () => {
      const a = argsKitLanche();

      expect(call(a)).toBe(false);
    });

    it("mantém a frequência de menores de 1 ano bloqueada quando liberada por kit lanche", () => {
      const a = argsKitLanche({ ehFaixaMenorDeUmAno: true });

      expect(call(a)).toBe(true);
    });

    it("mantém o dia bloqueado quando não há kit lanche autorizado", () => {
      const a = argsKitLanche();
      a.kitLanchesAutorizadas = [];

      expect(call(a)).toBe(true);
    });

    it("não libera por kit lanche quando existe inclusão de alimentação na data", () => {
      const a = argsKitLanche();
      a.inclusoesAutorizadas = [{ dia: "18" }];

      expect(call(a)).toBe(true);
    });

    it("libera a frequência de dieta especial autorizada para faixa maior de 1 ano", () => {
      const a = argsKitLancheDieta();

      expect(call(a)).toBe(false);
    });

    it("mantém a frequência de dieta especial bloqueada para menor de 1 ano", () => {
      const a = argsKitLancheDieta({ ehFaixaMenorDeUmAno: true });

      expect(call(a)).toBe(true);
    });

    it("não libera frequência de dieta sem autorização para a faixa", () => {
      const a = argsKitLancheDieta({ dietaAutorizada: "0" });

      expect(call(a)).toBe(true);
    });
  });
});
