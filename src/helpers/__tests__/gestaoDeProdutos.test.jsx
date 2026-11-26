import { GESTAO_PRODUTO_CARDS as CARD_ID } from "src/configs/constants";
import { PERFIL, TIPO_PERFIL } from "src/constants/shared";
import { listarCardsPermitidos, TODOS_OS_CARDS } from "../gestaoDeProdutos";

describe("listarCardsPermitidos", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it("retorna os cards esperados para GESTAO_PRODUTO com cópia superficial (propriedades de 1º nível do card base não são mutadas)", () => {
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.GESTAO_PRODUTO);

    const cards = listarCardsPermitidos();
    const ids = cards.map((card) => card.id);

    expect(ids).toEqual([
      CARD_ID.PENDENTE_HOMOLOGACAO,
      CARD_ID.CORRECAO_DE_PRODUTO,
      CARD_ID.AGUARDANDO_ANALISE_SENSORIAL,
      CARD_ID.PRODUTOS_SUSPENSOS,
      CARD_ID.HOMOLOGADOS,
      CARD_ID.NAO_HOMOLOGADOS,
      CARD_ID.AGUARDANDO_ANALISE_RECLAMACAO,
    ]);

    const cardPendenteCopia = cards.find(
      (c) => c.id === CARD_ID.PENDENTE_HOMOLOGACAO,
    );
    const cardPendenteOriginal = TODOS_OS_CARDS.find(
      (c) => c.id === CARD_ID.PENDENTE_HOMOLOGACAO,
    );
    expect(cardPendenteCopia).not.toBe(cardPendenteOriginal);

    cardPendenteCopia.titulo = "Alterado em teste";
    expect(cardPendenteOriginal.titulo).toBe("Pendentes de homologação");
  });

  it("retorna os cards restritos de empresa quando perfil é USUARIO_EMPRESA", () => {
    localStorage.setItem("perfil", PERFIL.USUARIO_EMPRESA);

    const ids = listarCardsPermitidos().map((card) => card.id);

    expect(ids).toEqual([
      CARD_ID.PRODUTOS_SUSPENSOS,
      CARD_ID.AGUARDANDO_ANALISE_RECLAMACAO,
      CARD_ID.PENDENTE_HOMOLOGACAO,
      CARD_ID.HOMOLOGADOS,
      CARD_ID.NAO_HOMOLOGADOS,
    ]);
  });

  it("retorna todos os 8 cards para TERCEIRIZADA", () => {
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.TERCEIRIZADA);

    const ids = listarCardsPermitidos().map((card) => card.id);

    expect(ids).toEqual([
      CARD_ID.PRODUTOS_SUSPENSOS,
      CARD_ID.CORRECAO_DE_PRODUTO,
      CARD_ID.AGUARDANDO_ANALISE_RECLAMACAO,
      CARD_ID.AGUARDANDO_ANALISE_SENSORIAL,
      CARD_ID.PENDENTE_HOMOLOGACAO,
      CARD_ID.HOMOLOGADOS,
      CARD_ID.NAO_HOMOLOGADOS,
      CARD_ID.RESPONDER_QUESTIONAMENTOS_DA_CODAE,
    ]);
  });

  it("oculta Responder Questionamentos da CODAE apenas para ORGAO_FISCALIZADOR no grupo de consulta", () => {
    localStorage.setItem("tipo_perfil", TIPO_PERFIL.DIRETORIA_REGIONAL);
    const idsDre = listarCardsPermitidos().map((card) => card.id);
    expect(idsDre).toContain(CARD_ID.RESPONDER_QUESTIONAMENTOS_DA_CODAE);

    localStorage.setItem("tipo_perfil", TIPO_PERFIL.ORGAO_FISCALIZADOR);
    const idsOrgao = listarCardsPermitidos().map((card) => card.id);
    expect(idsOrgao).not.toContain(CARD_ID.RESPONDER_QUESTIONAMENTOS_DA_CODAE);
  });

  it("retorna o conjunto mínimo padrão quando nenhum perfil específico corresponde", () => {
    const ids = listarCardsPermitidos().map((card) => card.id);

    expect(ids).toEqual([
      CARD_ID.PRODUTOS_SUSPENSOS,
      CARD_ID.NAO_HOMOLOGADOS,
      CARD_ID.HOMOLOGADOS,
    ]);
  });
});
