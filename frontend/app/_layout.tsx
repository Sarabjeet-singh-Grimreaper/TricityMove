import "../global.css";
import React, { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { useTransitStore } from "@/store/useTransitStore";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 2,
    },
  },
});

function NavigationGuard() {
  const router = useRouter();
  const segments = useSegments();
  const hasCompletedOnboarding = useTransitStore((s) => s.hasCompletedOnboarding);

  useEffect(() => {
    const timer = setTimeout(() => {
      const inOnboarding = segments[0] === "onboarding";
      if (!hasCompletedOnboarding && !inOnboarding) {
        // Redirect to onboarding screen on first launch
        router.replace("/onboarding");
      } else if (hasCompletedOnboarding && inOnboarding) {
        // Redirect back to home if they somehow open onboarding again
        router.replace("/");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [hasCompletedOnboarding, segments]);

  return null;
}

export default function RootLayout() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style={isDarkMode ? "light" : "dark"} />
          <NavigationGuard />
          <Stack
            screenOptions={{
              headerStyle: {
                backgroundColor: isDarkMode ? "#0f172a" : "#ffffff",
              },
              headerTintColor: isDarkMode ? "#ffffff" : "#0f172a",
              headerTitleStyle: { fontWeight: "700" },
              contentStyle: {
                backgroundColor: isDarkMode ? "#0f172a" : "#f8fafc",
              },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="onboarding"
              options={{ headerShown: false, gestureEnabled: false }}
            />
            <Stack.Screen
              name="stop-details"
              options={{ title: "Stop Details", presentation: "card" }}
            />
            <Stack.Screen
              name="route-details"
              options={{ title: "Route Details", presentation: "card" }}
            />
            <Stack.Screen
              name="trip-planner"
              options={{ title: "Trip Planner", presentation: "card" }}
            />
            <Stack.Screen
              name="passes"
              options={{ title: "Digital Pass", presentation: "card" }}
            />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

