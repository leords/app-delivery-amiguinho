import { View, ActivityIndicator } from "react-native";
import { AuthStack } from "./AuthStack";
import { PrivateStack } from "./PrivateStack";
import { NavigationContainer } from "@react-navigation/native";
import { usarAuth } from "../context/AuthContext";

export const AppNavigator = () => {
  const { usuario, carregandoSessao } = usarAuth();

  if (carregandoSessao) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#f8f9fa",
        }}
      >
        <ActivityIndicator size="large" color="#ff8c00" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {usuario ? <PrivateStack /> : <AuthStack />}
    </NavigationContainer>
  );
};
