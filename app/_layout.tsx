import { useEffect } from "react";
import { Stack, router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../src/lib/AuthContext";
import { addNotificationResponseListener } from "../src/lib/notifications";

export default function RootLayout() {
  useEffect(() => {
    const subscription = addNotificationResponseListener((action) => {
      // Both "approve" and "edit" (and default tap) navigate to the This Week tab
      router.push("/(tabs)/cart");
    });

    return () => subscription.remove();
  }, []);

  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="import-history" />
        <Stack.Screen name="index" />
      </Stack>
    </AuthProvider>
  );
}
