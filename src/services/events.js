import { socket } from "./socket";
import * as Location from "expo-location";

export function registrarEventosSocket() {
    socket.off("solicitar_localizacao");
   
    socket.on("solicitar_localizacao", async ({ painelId }) => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            console.log("PERMISSÃO:", status);

            const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.High,
            });

            console.log("📡 ENVIANDO RESPOSTA:", location.coords);

            socket.emit("resposta_localizacao", {
            painelId,
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            });

            console.log("✅ RESPOSTA ENVIADA");
        } catch (err) {
            console.log("❌ ERRO LOCALIZAÇÃO:", err);
        }
    });
}