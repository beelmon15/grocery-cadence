import { Redirect } from "expo-router";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { useAuth } from "../src/lib/AuthContext";
import AuthScreen from "../src/screens/AuthScreen";

export default function Index() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#2d6a4f" />
      </View>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return <Redirect href="/(tabs)/cart" />;
}

const styles = StyleSheet.create({
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
});
