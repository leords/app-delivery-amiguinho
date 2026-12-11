// src/logistica/screens/PainelJornadaScreen.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StyleSheet,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { useJornadaLogistica } from '../hooks/useJornadaLogistica';
import { BarraStatusSync } from '../components/BarraStatusSync';
import { CardPedidoLogistica } from '../components/CardPedidoLogistica';
import { STATUS_PEDIDO } from '../config/constants';

/**
 * Tela Operacional Principal de Logística Offline-First.
 * Permite ao motorista:
 * 1. Baixar a carga de pedidos do dia (sincronizando servidor para SQLite).
 * 2. Iniciar / Finalizar jornada com rastreamento GPS contínuo em segundo plano.
 * 3. Consultar pedidos 100% offline e registrar baixas instantâneas com blindagem GPS.
 */
export const PainelJornadaScreen = ({ navigation }) => {
  const {
    jornadaAtiva,
    emAndamento,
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
  } = useJornadaLogistica();

  const [atualizando, setAtualizando] = useState(false);

  // Ação: Baixar Carga do Dia
  const handleBaixarCarga = async () => {
    try {
      const res = await baixarCarga();
      Alert.alert('Carga Sincronizada', res.mensagem || 'Pedidos gravados com sucesso no SQLite.');
    } catch (err) {
      // O hook já gerencia e exibe alerta de erro
    }
  };

  // Ação: Alternar Jornada (Iniciar / Finalizar)
  const handleAlternarJornada = () => {
    if (emAndamento) {
      Alert.alert(
        'Finalizar Jornada',
        'Deseja realmente encerrar a jornada e parar o rastreamento GPS de telemetria?',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Sim, Finalizar',
            style: 'destructive',
            onPress: async () => {
              try {
                await finalizarJornada();
                Alert.alert('Jornada Finalizada', 'Serviço de GPS desligado e pendências salvas na fila.');
              } catch (err) {}
            }
          }
        ]
      );
    } else {
      Alert.alert(
        'Iniciar Jornada',
        'Deseja iniciar a jornada de entregas agora? O rastreamento de GPS em segundo plano será ativado.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Iniciar Agora',
            onPress: async () => {
              try {
                await iniciarJornada();
                Alert.alert('Jornada Iniciada', 'Rastreamento de rota ativo em segundo plano.');
              } catch (err) {}
            }
          }
        ]
      );
    }
  };

  // Ação: Confirmar Entrega com Feedback
  const handleConfirmarEntrega = async (pedidoId) => {
    try {
      const resultado = await confirmarEntrega(pedidoId);
      if (resultado.sucesso) {
        let msg = 'Baixa realizada instantaneamente e gravada no banco local.';
        if (resultado.deveAtualizarCliente) {
          msg += '\n\n✓ GPS do cliente validado com alta precisão e agendado para atualização no servidor!';
        }
        Alert.alert('Entrega Registrada', msg);
      }
    } catch (err) {
      // Erro tratado no hook
    }
  };

  const handleRefresh = async () => {
    setAtualizando(true);
    await recarregarDados();
    setAtualizando(false);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* Banner de Sincronização em Tempo Real */}
      <BarraStatusSync />

      {/* Cabeçalho da Tela com Controles de Jornada */}
      <View style={styles.header}>
        <View style={styles.headerTopo}>
          <View>
            <Text style={styles.titulo}>Painel Logística</Text>
            <Text style={styles.subtitulo}>
              {emAndamento
                ? `Jornada Ativa • GPS ${rastreamentoAtivo ? 'Transmitindo' : 'Pausado'}`
                : 'Jornada não iniciada'}
            </Text>
          </View>

          <View style={[styles.statusJornadaTag, emAndamento ? styles.tagAtiva : styles.tagInativa]}>
            <View style={[styles.statusDot, emAndamento ? styles.dotAtivo : styles.dotInativo]} />
            <Text style={[styles.statusTagTexto, emAndamento ? styles.textoAtivo : styles.textoInativo]}>
              {emAndamento ? 'EM ROTA' : 'PARADO'}
            </Text>
          </View>
        </View>

        {/* Botões Operacionais Primários */}
        <View style={styles.botoesLinha}>
          <TouchableOpacity
            style={[styles.botaoAcao, styles.botaoBaixarCarga]}
            onPress={handleBaixarCarga}
            disabled={processandoAcao}
            activeOpacity={0.8}
          >
            {processandoAcao ? (
              <ActivityIndicator size="small" color="#1E293B" />
            ) : (
              <Text style={styles.botaoBaixarTexto}>📥 Baixar Carga</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.botaoAcao,
              emAndamento ? styles.botaoFinalizar : styles.botaoIniciar
            ]}
            onPress={handleAlternarJornada}
            disabled={processandoAcao}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.botaoJornadaTexto,
                emAndamento ? styles.textoFinalizar : styles.textoIniciar
              ]}
            >
              {emAndamento ? '⏹ Finalizar Jornada' : '▶ Iniciar Jornada'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Fita de Resumo Analítico da Carga */}
        <View style={styles.resumoContainer}>
          <View style={styles.resumoItem}>
            <Text style={styles.resumoValor}>{resumoCarga.total}</Text>
            <Text style={styles.resumoRotulo}>Total</Text>
          </View>
          <View style={styles.divisorVertical} />
          <View style={styles.resumoItem}>
            <Text style={[styles.resumoValor, styles.corPendente]}>{resumoCarga.pendentes}</Text>
            <Text style={styles.resumoRotulo}>Pendentes</Text>
          </View>
          <View style={styles.divisorVertical} />
          <View style={styles.resumoItem}>
            <Text style={[styles.resumoValor, styles.corEntregue]}>{resumoCarga.entregues}</Text>
            <Text style={styles.resumoRotulo}>Entregues</Text>
          </View>
        </View>
      </View>

      {/* Abas de Filtro de Lista */}
      <View style={styles.abasFiltro}>
        <TouchableOpacity
          style={[styles.aba, filtroStatus === null && styles.abaAtiva]}
          onPress={() => setFiltroStatus(null)}
        >
          <Text style={[styles.abaTexto, filtroStatus === null && styles.abaTextoAtivo]}>
            Todos ({resumoCarga.total})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.aba, filtroStatus === STATUS_PEDIDO.PENDENTE && styles.abaAtiva]}
          onPress={() => setFiltroStatus(STATUS_PEDIDO.PENDENTE)}
        >
          <Text
            style={[
              styles.abaTexto,
              filtroStatus === STATUS_PEDIDO.PENDENTE && styles.abaTextoAtivo
            ]}
          >
            Pendentes ({resumoCarga.pendentes})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.aba, filtroStatus === STATUS_PEDIDO.ENTREGUE && styles.abaAtiva]}
          onPress={() => setFiltroStatus(STATUS_PEDIDO.ENTREGUE)}
        >
          <Text
            style={[
              styles.abaTexto,
              filtroStatus === STATUS_PEDIDO.ENTREGUE && styles.abaTextoAtivo
            ]}
          >
            Entregues ({resumoCarga.entregues})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Listagem de Pedidos Operada 100% pelo SQLite */}
      {carregando ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#FF8C00" />
          <Text style={styles.loadingTexto}>Consultando banco SQLite local...</Text>
        </View>
      ) : (
        <FlatList
          data={pedidos}
          keyExtractor={(item) => String(item.pedidoId)}
          renderItem={({ item }) => (
            <CardPedidoLogistica
              pedido={item}
              onConfirmarEntrega={handleConfirmarEntrega}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={atualizando}
              onRefresh={handleRefresh}
              colors={['#FF8C00']}
              tintColor="#FF8C00"
            />
          }
          ListEmptyComponent={
            <View style={styles.vazioContainer}>
              <Text style={styles.vazioIcone}>📦</Text>
              <Text style={styles.vazioTitulo}>Nenhum pedido na lista local</Text>
              <Text style={styles.vazioDescricao}>
                Toque no botão "Baixar Carga" acima para carregar as entregas designadas para o seu veículo.
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC'
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0'
  },
  headerTopo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  titulo: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A'
  },
  subtitulo: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2
  },
  statusJornadaTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14
  },
  tagAtiva: {
    backgroundColor: '#DCFCE7'
  },
  tagInativa: {
    backgroundColor: '#F1F5F9'
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6
  },
  dotAtivo: {
    backgroundColor: '#16A34A'
  },
  dotInativo: {
    backgroundColor: '#94A3B8'
  },
  statusTagTexto: {
    fontSize: 11,
    fontWeight: '700'
  },
  textoAtivo: {
    color: '#15803D'
  },
  textoInativo: {
    color: '#64748B'
  },
  botoesLinha: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12
  },
  botaoAcao: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  botaoBaixarCarga: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1'
  },
  botaoBaixarTexto: {
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '700'
  },
  botaoIniciar: {
    backgroundColor: '#16A34A'
  },
  textoIniciar: {
    color: '#FFFFFF'
  },
  botaoFinalizar: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#F87171'
  },
  textoFinalizar: {
    color: '#DC2626'
  },
  botaoJornadaTexto: {
    fontSize: 13,
    fontWeight: '700'
  },
  resumoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12
  },
  resumoItem: {
    flex: 1,
    alignItems: 'center'
  },
  resumoValor: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A'
  },
  resumoRotulo: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1
  },
  corPendente: {
    color: '#D97706'
  },
  corEntregue: {
    color: '#16A34A'
  },
  divisorVertical: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0'
  },
  abasFiltro: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0'
  },
  aba: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginRight: 8
  },
  abaAtiva: {
    backgroundColor: '#FF8C00'
  },
  abaTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B'
  },
  abaTextoAtivo: {
    color: '#FFFFFF'
  },
  listContent: {
    paddingVertical: 8,
    paddingBottom: 32
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingTexto: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B'
  },
  vazioContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 64
  },
  vazioIcone: {
    fontSize: 48,
    marginBottom: 12
  },
  vazioTitulo: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6
  },
  vazioDescricao: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18
  }
});
export default PainelJornadaScreen;
