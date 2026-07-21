import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import * as Location from "expo-location";

const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL; // troque pela sua URL

export function useEntregadorSocket(entregadorId) {
  const socketRef = useRef(null);

  console.log('tentando conectar')

  useEffect(() => {
    if (!entregadorId) return;

    const socket = io(SOCKET_URL, {
      transports: ["websocket"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("✅ Conectado ao servidor:", socket.id);

      // Registra o entregador no servidor
      socket.emit("registrar", {
        usuarioId: entregadorId,
        tipo: "entregador",
      });
    });

    // Servidor pede a localização atual
    socket.on("solicitar_localizacao", async () => {
      console.log("📍 Localização solicitada pelo painel");

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status !== "granted") {
          console.log("❌ Permissão de localização negada");
          socket.emit("resposta_localizacao", {
            entregadorId,
            erro: "permissao_negada",
          });
          return;
        }

        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

        socket.emit("resposta_localizacao", {
          entregadorId,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        });

        console.log("📤 Localização enviada:", location.coords);
      } catch (error) {
        console.log("❌ Erro ao obter localização:", error.message);
        socket.emit("resposta_localizacao", {
          entregadorId,
          erro: "falha_gps",
        });
      }
    });

    socket.on("disconnect", () => {
      console.log("🔌 Desconectado do servidor");
    });

    return () => {
      socket.disconnect();
    };
  }, [entregadorId]);

  return socketRef;
}
