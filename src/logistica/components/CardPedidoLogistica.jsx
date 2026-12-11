// src/logistica/components/CardPedidoLogistica.jsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet
} from 'react-native';
import { STATUS_PEDIDO } from '../config/constants';

/**
 * Card representativo de cada entrega da carga.
 * Exibe dados operacionais, status de validação de GPS do cliente e botão de baixa instantânea.
 */
export const CardPedidoLogistica = ({ pedido, onConfirmarEntrega }) => {
  const [carregando, setCarregando] = useState(false);

  const isEntregue = pedido.status === STATUS_PEDIDO.ENTREGUE;
  const isPendente = pedido.status === STATUS_PEDIDO.PENDENTE;
  const gpsConfirmado = pedido.gpsConfirmado === 1 || pedido.gpsConfirmado === true;

  const handleConfirmar = async () => {
    if (carregando || isEntregue) return;
    setCarregando(true);
    try {
      await onConfirmarEntrega(pedido.pedidoId);
    } finally {
      setCarregando(false);
    }
  };

  const formatarMoeda = (valor) => {
    return Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  };

  return (
    <View style={[styles.card, isEntregue && styles.cardEntregue]}>
      {/* Cabeçalho do Card: Número do Pedido e Status */}
      <View style={styles.header}>
        <View style={styles.pedidoBadge}>
          <Text style={styles.pedidoNumero}>Pedido #{pedido.numero || pedido.pedidoId}</Text>
        </View>

        <View
          style={[
            styles.statusPill,
            isEntregue ? styles.statusPillEntregue : styles.statusPillPendente
          ]}
        >
          <Text
            style={[
              styles.statusTexto,
              isEntregue ? styles.statusTextoEntregue : styles.statusTextoPendente
            ]}
          >
            {pedido.status}
          </Text>
        </View>
      </View>

      {/* Dados do Cliente e Endereço */}
      <View style={styles.corpo}>
        <Text style={styles.clienteNome} numberOfLines={1}>
          {pedido.clienteNome || 'Cliente'}
        </Text>
        <Text style={styles.clienteEndereco} numberOfLines={2}>
          📍 {pedido.clienteEndereco || 'Endereço não informado'}
        </Text>
      </View>

      {/* Detalhes Comerciais e Tag de GPS */}
      <View style={styles.detalhes}>
        <View style={styles.valoresLinha}>
          <Text style={styles.rotuloValor}>Total:</Text>
          <Text style={styles.valorTotal}>{formatarMoeda(pedido.valorTotal)}</Text>
          <Text style={styles.formaPagamento}>({pedido.formaPagamento})</Text>
        </View>

        <View
          style={[
            styles.gpsBadge,
            gpsConfirmado ? styles.gpsConfirmado : styles.gpsPendente
          ]}
        >
          <Text
            style={[
              styles.gpsTexto,
              gpsConfirmado ? styles.gpsTextoConfirmado : styles.gpsTextoPendente
            ]}
          >
            {gpsConfirmado ? '✓ GPS Validado' : '⚡ GPS Pendente'}
          </Text>
        </View>
      </View>

      {/* Ação Operacional: Confirmar Entrega */}
      {isPendente && (
        <TouchableOpacity
          style={styles.botaoConfirmar}
          activeOpacity={0.85}
          onPress={handleConfirmar}
          disabled={carregando}
        >
          {carregando ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.botaoConfirmarTexto}>Confirmar Entrega</Text>
          )}
        </TouchableOpacity>
      )}

      {isEntregue && (
        <View style={styles.badgeConcluido}>
          <Text style={styles.badgeConcluidoTexto}>✓ Entrega Concluída com Sucesso</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 12,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2
  },
  cardEntregue: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8
  },
  pedidoBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6
  },
  pedidoNumero: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B'
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12
  },
  statusPillPendente: {
    backgroundColor: '#FEF3C7'
  },
  statusTextoPendente: {
    color: '#D97706',
    fontSize: 11,
    fontWeight: '700'
  },
  statusPillEntregue: {
    backgroundColor: '#DCFCE7'
  },
  statusTextoEntregue: {
    color: '#15803D',
    fontSize: 11,
    fontWeight: '700'
  },
  corpo: {
    marginBottom: 10
  },
  clienteNome: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 2
  },
  clienteEndereco: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18
  },
  detalhes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    marginBottom: 12
  },
  valoresLinha: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  rotuloValor: {
    fontSize: 12,
    color: '#64748B',
    marginRight: 4
  },
  valorTotal: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginRight: 4
  },
  formaPagamento: {
    fontSize: 12,
    color: '#64748B'
  },
  gpsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  gpsConfirmado: {
    backgroundColor: '#ECFDF5'
  },
  gpsTextoConfirmado: {
    color: '#059669',
    fontSize: 11,
    fontWeight: '600'
  },
  gpsPendente: {
    backgroundColor: '#FEF9C3'
  },
  gpsTextoPendente: {
    color: '#A16207',
    fontSize: 11,
    fontWeight: '600'
  },
  botaoConfirmar: {
    backgroundColor: '#FF8C00',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF8C00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3
  },
  botaoConfirmarTexto: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700'
  },
  badgeConcluido: {
    backgroundColor: '#F0FDF4',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center'
  },
  badgeConcluidoTexto: {
    color: '#16A34A',
    fontSize: 13,
    fontWeight: '600'
  }
});
export default CardPedidoLogistica;
