// src/logistica/hooks/useJornadaLogistica.js
import { useState, useEffect, useCallback } from 'react';
import { Alert } from 'react-native';
import * as jornadaService from '../services/jornadaService';
import * as cargaService from '../services/cargaService';
import * as entregaService from '../services/entregaService';
import * as sqliteService from '../database/sqliteService';
import { STATUS_PEDIDO } from '../config/constants';

/**
 * Hook orquestrador do ciclo de vida da jornada de entregas e da carga local.
 */
export const useJornadaLogistica = () => {
  const [jornadaAtiva, setJornadaAtiva] = useState(null);
  const [rastreamentoAtivo, setRastreamentoAtivo] = useState(false);
  const [pedidos, setPedidos] = useState([]);
  const [resumoCarga, setResumoCarga] = useState({ total: 0, pendentes: 0, entregues: 0, valorTotal: 0 });
  const [filtroStatus, setFiltroStatus] = useState(null); // null = Todos
  const [carregando, setCarregando] = useState(true);
  const [processandoAcao, setProcessandoAcao] = useState(false);

  // Recarrega todos os dados locais do SQLite
  const recarregarDados = useCallback(async () => {
    try {
      // 1. Status da jornada
      const statusJ = await jornadaService.obterStatusJornada();
      setJornadaAtiva(statusJ.jornada);
      setRastreamentoAtivo(statusJ.rastreamentoAtivo);

      // 2. Pedidos locais da carga
      const lista = await cargaService.carregarPedidosLocais(filtroStatus);
      setPedidos(lista || []);

      // 3. Resumo numérico
      const resumo = await cargaService.obterEstatisticasCarga();
      setResumoCarga(resumo);
    } catch (err) {
      console.warn('[useJornadaLogistica] Erro ao recarregar dados locais:', err);
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus]);

  useEffect(() => {
    // Inicializa banco de dados e carrega dados
    sqliteService.inicializarBanco().then(() => {
      recarregarDados();
    });
  }, [recarregarDados]);

  // Baixar carga do dia da API Principal
  const baixarCarga = useCallback(async () => {
    setProcessandoAcao(true);
    try {
      const resultado = await cargaService.baixarCargaDoDia();
      await recarregarDados();
      return resultado;
    } catch (err) {
      Alert.alert('Erro ao Baixar Carga', err.message);
      throw err;
    } finally {
      setProcessandoAcao(false);
    }
  }, [recarregarDados]);

  // Iniciar Jornada
  const iniciarJornada = useCallback(async (veiculoId = 'ACCELO-915') => {
    setProcessandoAcao(true);
    try {
      const res = await jornadaService.iniciarJornada({ veiculoId });
      await recarregarDados();
      return res;
    } catch (err) {
      Alert.alert('Erro ao Iniciar Jornada', err.message);
      throw err;
    } finally {
      setProcessandoAcao(false);
    }
  }, [recarregarDados]);

  // Finalizar Jornada
  const finalizarJornada = useCallback(async () => {
    setProcessandoAcao(true);
    try {
      const res = await jornadaService.finalizarJornada({ distanciaTotalKm: 0 });
      await recarregarDados();
      return res;
    } catch (err) {
      Alert.alert('Erro ao Finalizar Jornada', err.message);
      throw err;
    } finally {
      setProcessandoAcao(false);
    }
  }, [recarregarDados]);

  // Confirmar Entrega do Pedido
  const confirmarEntrega = useCallback(async (pedidoId) => {
    setProcessandoAcao(true);
    try {
      const resultado = await entregaService.registrarBaixaEntrega(pedidoId);
      await recarregarDados();
      return resultado;
    } catch (err) {
      Alert.alert('Erro na Baixa', err.message);
      throw err;
    } finally {
      setProcessandoAcao(false);
    }
  }, [recarregarDados]);

  return {
    jornadaAtiva,
    emAndamento: Boolean(jornadaAtiva),
    rastreamentoAtivo,
    pedidos,
    resumoCarga,
    filtroStatus,
    setFiltroStatus,
    carregando,
    processandoAcao,
    recarregarDados,
    baixarCarga,
    iniciarJornada,
    finalizarJornada,
    confirmarEntrega
  };
};
