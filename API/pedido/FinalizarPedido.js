// API/pedido/buscarPedidosCarregados.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import {api} from "../../src/utils/conexaoAxios";
import { parseISO } from 'date-fns'

export const finalizarPedido = async ({  
  uuid, 
  status, 
  lat, 
  long, 
  precisao, 
  formaPagamentoId
}) => {
  const token = await AsyncStorage.getItem("token");

  console.log("📤 Dados enviados para finalizarPedido:", {
    uuid,
    status,
    lat,
    long,
    precisao,
    formaPagamentoId,
  });

  try {
    const payload = {
      status,
      lat: typeof lat === "number" ? lat : parseFloat(lat),
      long: typeof long === "number" ? long : parseFloat(long),
      precisao: typeof precisao === "number" ? precisao : parseFloat(precisao),
      formaPagamentoId: formaPagamentoId ? Number(formaPagamentoId) : undefined,
    };

    const resposta = await api.patch(
      `/finalizar-pedido-delivery/${uuid}`,
      payload,
      { headers: { Authorization: `Bearer ${token}` } }
    );

    return resposta.data;
  } catch (error) {
    console.log("❌ Erro detalhado na API finalizarPedido:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
    });

    if (error.response) {
      const data = error.response.data;
      const mensagemServidor =
        (typeof data === "object" && data !== null
          ? data.mensagem || data.message || data.error || data.msg
          : typeof data === "string"
          ? data
          : null) || `Erro no servidor (Status ${error.response.status})`;

      throw new Error(mensagemServidor);
    }

    if (error.request) {
      throw new Error("Servidor não respondeu, tente novamente");
    }

    throw new Error(error.message || "Erro desconhecido ao finalizar");
  }
};