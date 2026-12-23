import React, { useCallback, useState } from "react";

import { ENVIRONMENT } from "src/constants/config";
import {
  ehUsuarioRelatorios,
  exibirGA,
  exibirMemorandoOcorrencias,
  exibirModuloMedicaoInicial,
  usuarioComAcessoTelaEntregasDilog,
  usuarioEhAdministradorCONTRATOS,
  usuarioEhAdministradorGpCODAE,
  usuarioEhAdministradorNutriSupervisao,
  usuarioEhAdministradorRepresentanteCodae,
  usuarioEhCODAEDietaEspecial,
  usuarioEhCodaeDilog,
  usuarioEhCODAEGabinete,
  usuarioEhCODAEGestaoAlimentacao,
  usuarioEhCODAEGestaoProduto,
  usuarioEhCODAENutriManifestacao,
  usuarioEhCoordenadorGpCODAE,
  usuarioEhDilog,
  usuarioEhDilogDiretoria,
  usuarioEhDilogQualidadeOuCronograma,
  usuarioEhDinutreDiretoria,
  usuarioEhDRE,
  usuarioEhEmpresaDistribuidora,
  usuarioEhEmpresaFornecedor,
  usuarioEhEmpresaTerceirizada,
  usuarioEhEscolaAbastecimento,
  usuarioEhEscolaAbastecimentoDiretor,
  usuarioEhEscolaTerceirizada,
  usuarioEhEscolaTerceirizadaDiretor,
  usuarioEhGticCODAE,
  usuarioEhLogistica,
  usuarioEhMedicao,
  usuarioEhNutricionistaSupervisao,
  usuarioEhOrgaoFiscalizador,
  usuarioEhOutrosDilog,
  usuarioEhPreRecebimento,
  usuarioEhPreRecebimentoSemLogistica,
  usuarioEhQualquerUsuarioEmpresa,
  usuarioEhRecebimento,
  usuarioEscolaEhGestaoDireta,
  usuarioEscolaEhGestaoParceira,
  usuarioEhCronograma,
  usuarioEhCronogramaOuCodae,
  usuarioEhDilogAbastecimento,
} from "src/helpers/utilities";

import {
  MenuCadastros,
  MenuConfiguracoes,
  MenuDietaEspecial,
  MenuGestaoDeAlimentacao,
  MenuGestaoDeProduto,
  MenuLancamentoInicial,
  MenuLogistica,
  MenuPosRecebimento,
  MenuPreRecebimento,
  MenuRecebimento,
  MenuRelatorios,
} from "./menus";
import { MenuSupervisao } from "./menus/MenuSupervisao";
import { ListItem } from "./menus/shared";
import { usuarioEhDilogVisualizacao } from "../../../helpers/utilities";

const podeExibirPainelInicial = (usuarioEscolaEhGestaoDiretaParceira) =>
  (!usuarioEhEscolaAbastecimento() || usuarioEscolaEhGestaoDiretaParceira) &&
  !usuarioEhEscolaAbastecimentoDiretor() &&
  (!usuarioComAcessoTelaEntregasDilog() || usuarioEhCODAEGabinete()) &&
  !usuarioEhLogistica() &&
  !usuarioEhEmpresaDistribuidora() &&
  !ehUsuarioRelatorios();

const podeExibirGestaoAlimentacao = (exibeMenuValidandoAmbiente) =>
  exibeMenuValidandoAmbiente &&
  (usuarioEhCODAEGestaoAlimentacao() ||
    usuarioEhCODAENutriManifestacao() ||
    usuarioEhDRE() ||
    usuarioEhMedicao() ||
    usuarioEhEscolaTerceirizadaDiretor() ||
    usuarioEhEscolaTerceirizada() ||
    usuarioEhEmpresaTerceirizada() ||
    usuarioEhNutricionistaSupervisao() ||
    usuarioEhCODAEGabinete() ||
    ehUsuarioRelatorios() ||
    usuarioEhGticCODAE() ||
    usuarioEhDinutreDiretoria());

const podeExibirDietaEspecial = (usuarioEscolaEhGestaoDiretaParceira) =>
  usuarioEhCODAEGestaoAlimentacao() ||
  usuarioEhCODAENutriManifestacao() ||
  usuarioEhCODAEDietaEspecial() ||
  usuarioEhNutricionistaSupervisao() ||
  usuarioEhEscolaTerceirizadaDiretor() ||
  usuarioEhEscolaTerceirizada() ||
  usuarioEhDRE() ||
  usuarioEhEmpresaTerceirizada() ||
  usuarioEhMedicao() ||
  usuarioEhCODAEGabinete() ||
  usuarioEscolaEhGestaoDiretaParceira ||
  ehUsuarioRelatorios() ||
  usuarioEhGticCODAE() ||
  usuarioEhDinutreDiretoria();

const podeExibirGestaoProduto = () =>
  usuarioEhCODAEGestaoAlimentacao() ||
  usuarioEhCODAENutriManifestacao() ||
  usuarioEhCODAEGestaoProduto() ||
  usuarioEhCODAEDietaEspecial() ||
  usuarioEhNutricionistaSupervisao() ||
  usuarioEhEscolaTerceirizadaDiretor() ||
  usuarioEhEscolaTerceirizada() ||
  usuarioEhDRE() ||
  usuarioEhEmpresaTerceirizada() ||
  usuarioEhOrgaoFiscalizador() ||
  usuarioEhCODAEGabinete() ||
  usuarioEhDinutreDiretoria();

const podeExibirCadastros = (exibeMenuValidandoAmbiente) =>
  usuarioEhCodaeDilog() ||
  usuarioEhMedicao() ||
  usuarioEhAdministradorCONTRATOS() ||
  usuarioEhDilogQualidadeOuCronograma() ||
  usuarioEhDilogVisualizacao() ||
  usuarioEhEmpresaFornecedor() ||
  usuarioEhCODAEGestaoProduto() ||
  (!exibeMenuValidandoAmbiente && usuarioEhCODAEGestaoAlimentacao()) ||
  (exibeMenuValidandoAmbiente &&
    (usuarioEhCODAEGestaoAlimentacao() ||
      usuarioEhEscolaTerceirizadaDiretor() ||
      usuarioEhEscolaTerceirizada()));

const podeExibirRelatorios = () =>
  (!usuarioEhEscolaAbastecimento() &&
    !usuarioEhEscolaAbastecimentoDiretor() &&
    !(usuarioComAcessoTelaEntregasDilog() && !usuarioEhCODAEGabinete()) &&
    !usuarioEhLogistica() &&
    !usuarioEhEmpresaDistribuidora() &&
    !usuarioEhEmpresaFornecedor() &&
    !usuarioEscolaEhGestaoDireta() &&
    !usuarioEhMedicao() &&
    !usuarioEhPreRecebimento() &&
    !usuarioEhAdministradorRepresentanteCodae() &&
    !usuarioEhAdministradorCONTRATOS()) ||
  usuarioEhDinutreDiretoria();

const podeExibirConfiguracoes = () =>
  !usuarioEhEscolaTerceirizada() &&
  !usuarioEhAdministradorNutriSupervisao() &&
  !usuarioEhEscolaAbastecimento() &&
  !usuarioEhOutrosDilog() &&
  !usuarioEhPreRecebimentoSemLogistica() &&
  !usuarioEhQualquerUsuarioEmpresa() &&
  !usuarioEhDilog() &&
  !usuarioEhOrgaoFiscalizador() &&
  !usuarioEhDinutreDiretoria() &&
  !ehUsuarioRelatorios() &&
  !usuarioEhDilogVisualizacao();

const podeExibirMenuLogistica = () =>
  usuarioEhLogistica() ||
  usuarioEhEmpresaDistribuidora() ||
  usuarioEhDRE() ||
  usuarioEhEscolaAbastecimento() ||
  usuarioEhEscolaAbastecimentoDiretor() ||
  usuarioComAcessoTelaEntregasDilog() ||
  usuarioEhCODAEGabinete() ||
  usuarioEhDilogDiretoria();

const podeExibirMenuPreRecebimento = () =>
  usuarioEhPreRecebimento() ||
  usuarioEhEmpresaFornecedor() ||
  usuarioEhCoordenadorGpCODAE() ||
  usuarioEhAdministradorGpCODAE() ||
  usuarioEhCODAEGabinete() ||
  usuarioEhGticCODAE();

const podeExibirMenuRecebimento = () =>
  usuarioEhRecebimento() ||
  usuarioEhCronograma() ||
  usuarioEhDilogAbastecimento() ||
  usuarioEhCodaeDilog() ||
  usuarioEhDilogDiretoria() ||
  usuarioEhEmpresaFornecedor();

const podeExibirMenuPosRecebimento = () =>
  usuarioEhCronogramaOuCodae() ||
  usuarioEhDilogDiretoria() ||
  usuarioEhRecebimento() ||
  exibirMemorandoOcorrencias();

const podeExibirMenuSupervisao = () =>
  (usuarioEhNutricionistaSupervisao() ||
    usuarioEhCODAEGestaoAlimentacao() ||
    usuarioEhMedicao() ||
    usuarioEhCODAENutriManifestacao() ||
    usuarioEhCODAEGabinete() ||
    usuarioEhDinutreDiretoria() ||
    usuarioEhEmpresaTerceirizada()) &&
  !ENVIRONMENT.includes("production");

const obterPermissoesSidebar = () => {
  // NOTE: essas condicoes consideram apenas codae e terceirizada.
  // Para utilizar esse componente com outros perfis precisa atualizar os
  // criterios de exibicao abaixo
  const exibeMenuValidandoAmbiente = exibirGA();
  const usuarioEscolaEhGestaoDiretaParceira =
    (usuarioEscolaEhGestaoDireta() || usuarioEscolaEhGestaoParceira()) &&
    !["production"].includes(ENVIRONMENT);

  return {
    exibirPainelInicial: podeExibirPainelInicial(
      usuarioEscolaEhGestaoDiretaParceira,
    ),
    exibirGestaoAlimentacao: podeExibirGestaoAlimentacao(
      exibeMenuValidandoAmbiente,
    ),
    exibirDietaEspecial: podeExibirDietaEspecial(
      usuarioEscolaEhGestaoDiretaParceira,
    ),
    exibirGestaoProduto: podeExibirGestaoProduto(),
    exibirCadastros: podeExibirCadastros(exibeMenuValidandoAmbiente),
    exibirRelatorios: podeExibirRelatorios(),
    exibirConfiguracoes: podeExibirConfiguracoes(),
    exibirMenuLogistica: podeExibirMenuLogistica(),
    exibirMenuPreRecebimento: podeExibirMenuPreRecebimento(),
    exibirMenuRecebimento: podeExibirMenuRecebimento(),
    exibirMenuPosRecebimento: podeExibirMenuPosRecebimento(),
    exibirMenuSupervisao: podeExibirMenuSupervisao(),
  };
};

export const SidebarContent = () => {
  const [activeMenu, setActiveMenu] = useState("");
  const [activeMenuCadastros, setActiveMenuCadastros] = useState("");
  const [activeSubmenu, setActiveSubMenu] = useState("");

  const onSubmenuClick = useCallback(
    (clickedMenu) => {
      setActiveMenu(clickedMenu === activeMenu ? "" : clickedMenu);
    },
    [activeMenu],
  );

  const onSubmenuCadastroClick = useCallback(
    (clickedMenu) => {
      setActiveMenuCadastros(
        clickedMenu === activeMenuCadastros ? "" : clickedMenu,
      );
    },
    [activeMenuCadastros],
  );

  const onSubmenuLancamentoClick = useCallback(
    (clickedMenu) => {
      setActiveSubMenu(clickedMenu === activeSubmenu ? "" : clickedMenu);
    },
    [activeSubmenu],
  );

  const {
    exibirPainelInicial,
    exibirGestaoAlimentacao,
    exibirDietaEspecial,
    exibirGestaoProduto,
    exibirCadastros,
    exibirRelatorios,
    exibirConfiguracoes,
    exibirMenuLogistica,
    exibirMenuPreRecebimento,
    exibirMenuRecebimento,
    exibirMenuPosRecebimento,
    exibirMenuSupervisao,
  } = obterPermissoesSidebar();

  const _props = {
    activeMenu,
    onSubmenuClick: onSubmenuClick,
    activeMenuCadastros,
    onSubmenuCadastroClick: onSubmenuCadastroClick,
    activeSubmenu,
    onSubmenuLancamentoClick: onSubmenuLancamentoClick,
  };

  return [
    exibirPainelInicial && (
      <ListItem key={0} icon="fa-home" to={"/"}>
        Painel Inicial
      </ListItem>
    ),
    exibirGestaoAlimentacao && <MenuGestaoDeAlimentacao key={1} {..._props} />,
    exibirDietaEspecial && <MenuDietaEspecial key={2} {..._props} />,
    exibirGestaoProduto && <MenuGestaoDeProduto key={3} {..._props} />,
    exibirCadastros && <MenuCadastros key={4} />,
    exibirModuloMedicaoInicial() && (
      <MenuLancamentoInicial key={5} {..._props} />
    ),
    exibirMenuSupervisao && <MenuSupervisao key={6} {..._props} />,
    exibirRelatorios && <MenuRelatorios key={7} />,
    exibirMenuLogistica && <MenuLogistica key={8} {..._props} />,
    exibirMenuPreRecebimento && <MenuPreRecebimento key={9} {..._props} />,
    exibirMenuRecebimento && <MenuRecebimento key={10} {..._props} />,
    exibirMenuPosRecebimento && <MenuPosRecebimento key={12} {..._props} />,
    exibirConfiguracoes && <MenuConfiguracoes key={11} {..._props} />,
  ];
};
