import { SafeAreaView, StatusBar } from 'react-native-safe-area-context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { AuthProvider, usarAuth } from './src/context/AuthContext'
import { ProdutosProvider } from './src/context/ProdutosContext';
import { SocketProvider } from './src/context/SocketContext';


export default function App() {

  return (
    <AuthProvider>
      <SocketProvider>
        <SafeAreaView style={{ flex: 1 }}>
            <AppNavigator />
        </SafeAreaView>
      </SocketProvider>
    </AuthProvider>
  );
}
