import React, { useCallback, useEffect, useRef, useState } from "react";
import { Spin } from "antd";

import { Paginacao } from "src/components/Shareable/Paginacao";
import { gerarParametrosConsulta } from "src/helpers/utilities";
import {
  getOpcoesMemorandoOcorrencia,
  listarMemorandosOcorrencia,
} from "src/services/posRecebimento.service";

import Filtros from "./components/Filtros";
import Listagem from "./components/Listagem";

import "./styles.scss";

const OPCOES_INICIAIS = {
  categorias: [],
  tipos_ocorrencia: [],
  tipos_por_categoria: {},
  status: [],
};

const MENSAGEM_SEM_OCORRENCIAS =
  "Ainda não existe nenhum memorando de ocorrência registrado.";
const MENSAGEM_SEM_RESULTADO_FILTRO =
  "Nenhum memorando de ocorrência encontrado para os filtros informados.";

const MemorandoOcorrencias = () => {
  const [opcoesMemorando, setOpcoesMemorando] = useState(OPCOES_INICIAIS);
  const [filtros, setFiltros] = useState({});
  const [memorandos, setMemorandos] = useState([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [page, setPage] = useState(1);
  const [carregando, setCarregando] = useState(false);
  const [consultaRealizada, setConsultaRealizada] = useState(false);
  const [escolaPossuiRegistros, setEscolaPossuiRegistros] = useState(false);
  const requisicaoAtualRef = useRef(0);

  const buscarResultados = useCallback(async (pageNumber, filtrosConsulta) => {
    const idRequisicao = requisicaoAtualRef.current + 1;
    requisicaoAtualRef.current = idRequisicao;
    setCarregando(true);
    const params = gerarParametrosConsulta({
      page: pageNumber,
      ...filtrosConsulta,
    });
    const response = await listarMemorandosOcorrencia(params);

    if (idRequisicao !== requisicaoAtualRef.current) {
      return;
    }

    if (response) {
      const resultados = response.data?.results || [];
      const total = response.data?.count ?? resultados.length;
      setMemorandos(resultados);
      setTotalResultados(total);
      setConsultaRealizada(true);
      if (Object.keys(filtrosConsulta).length === 0) {
        setEscolaPossuiRegistros(total > 0);
      } else if (total > 0) {
        setEscolaPossuiRegistros(true);
      }
    }

    setCarregando(false);
  }, []);

  useEffect(() => {
    let ativo = true;

    const carregarOpcoes = async () => {
      try {
        const response = await getOpcoesMemorandoOcorrencia();
        if (ativo && response?.data) {
          setOpcoesMemorando({
            ...OPCOES_INICIAIS,
            ...response.data,
          });
        }
      } catch {
        // Em caso de falha, mantém listas vazias sem quebrar a tela.
      }
    };

    carregarOpcoes();
    buscarResultados(1, {});

    return () => {
      ativo = false;
      requisicaoAtualRef.current += 1;
    };
  }, [buscarResultados]);

  const handleFiltrar = useCallback(
    (novosFiltros) => {
      setFiltros(novosFiltros);
      setPage(1);
      buscarResultados(1, novosFiltros);
    },
    [buscarResultados],
  );

  const handleLimparFiltros = useCallback(() => {
    setFiltros({});
    setPage(1);
    buscarResultados(1, {});
  }, [buscarResultados]);

  const nextPage = useCallback(
    (novaPagina) => {
      setPage(novaPagina);
      buscarResultados(novaPagina, filtros);
    },
    [buscarResultados, filtros],
  );

  const temFiltrosAtivos = Object.keys(filtros).length > 0;
  const mensagemVazia =
    temFiltrosAtivos && escolaPossuiRegistros
      ? MENSAGEM_SEM_RESULTADO_FILTRO
      : MENSAGEM_SEM_OCORRENCIAS;

  return (
    <Spin spinning={carregando}>
      <div className="card mt-3 card-memorando-ocorrencias">
        <div className="card-body">
          <Filtros
            opcoesMemorando={opcoesMemorando}
            onFiltrar={handleFiltrar}
            onLimpar={handleLimparFiltros}
          />
          {consultaRealizada && (
            <>
              <Listagem objetos={memorandos} mensagemVazia={mensagemVazia} />
              {memorandos.length > 0 && (
                <div className="row">
                  <div className="col">
                    <Paginacao
                      current={page}
                      total={totalResultados}
                      onChange={nextPage}
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </Spin>
  );
};

export default MemorandoOcorrencias;
