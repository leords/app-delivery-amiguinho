// src/logistica/services/cargaService.js
import { getApiPrincipalUrl, montarHeadersAutenticados } from '../config/apiConfig';
import * as sqliteService from '../database/sqliteService';

/**
 * Baixa a carga de pedidos do dia a partir da API Principal e popula a tabela local carga_pedidos.
 * Endpoint principal: GET ${API_PRINCIPAL_URL}/cargas/minha-carga
 * Endpoint fallback: GET ${API_PRINCIPAL_URL}/buscar-pedidos?setor=delivery
 */
export const baixarCargaDoDia = async () => {
  const baseUrl = getApiPrincipalUrl();
  const headers = await montarHeadersAutenticados();

  try {
    let pedidosRecebidos = [];

    // 1. Tenta o endpoint dedicado de carga do motorista
    try {
      const resposta = await fetch(`${baseUrl}/cargas/minha-carga`, {
        method: 'GET',
        headers
      });

      if (resposta.ok) {
        const json = await resposta.json();
        pedidosRecebidos = Array.isArray(json) ? json : (json.pedidos || json.dados || []);
      }
    } catch (e1) {
      console.warn('[cargaService] Falha na rota /cargas/minha-carga, tentando rota alternativa:', e1.message);
    }

    // 2. Se a rota principal não retornou pedidos ou falhou, tenta a rota legada /buscar-pedidos
    if (!pedidosRecebidos || pedidosRecebidos.length === 0) {
      const hoje = new Date().toISOString().split('T')[0];
      const urlAlternativa = `${baseUrl}/buscar-pedidos?setor=delivery&dataInicio=${hoje}&dataFim=${hoje}`;
      const resAlt = await fetch(urlAlternativa, { method: 'GET', headers });

      if (resAlt.ok) {
        const jsonAlt = await resAlt.json();
        pedidosRecebidos = Array.isArray(jsonAlt) ? jsonAlt : (jsonAlt.pedidos || jsonAlt.dados || []);
      }
    }

    // 3. Normaliza a lista de pedidos recebida
    if (!pedidosRecebidos || pedidosRecebidos.length === 0) {
      return {
        sucesso: true,
        total: 0,
        mensagem: 'Nenhum pedido encontrado para a carga de hoje.'
      };
    }

    // 4. Grava os pedidos no banco SQLite local (garante operação 100% offline durante o dia)
    const inseridos = await sqliteService.salvarCargaPedidos(pedidosRecebidos);

    console.log(`[cargaService] Carga do dia baixada: ${inseridos} pedidos persistidos no SQLite.`);
    return {
      sucesso: true,
      total: inseridos,
      mensagem: `${inseridos} pedidos carregados com sucesso no dispositivo.`
    };
  } catch (error) {
    console.error('[cargaService] Erro ao baixar carga do dia:', error);
    throw new Error(`Falha ao carregar pedidos do servidor: ${error.message}`);
  }
};

/**
 * Consulta os pedidos da carga direto do SQLite local (0% dependência de rede).
 */
export const carregarPedidosLocais = async (filtroStatus = null) => {
  return await sqliteService.listarPedidosLocais(filtroStatus);
};

/**
 * Retorna os totais da carga para o cabeçalho e estatísticas da tela.
 */
export const obterEstatisticasCarga = async () => {
  return await sqliteService.obterResumoCarga();
};
