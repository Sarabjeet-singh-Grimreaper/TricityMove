import React from "react";
import { View, Text, ActivityIndicator } from "react-native";
import { WifiOff, AlertCircle } from "lucide-react-native";

interface LoadingStateProps {
  message?: string;
  darkMode?: boolean;
}

export function LoadingState({ message = "Loading...", darkMode = true }: LoadingStateProps) {
  return (
    <View className="flex-1 items-center justify-center p-8">
      <ActivityIndicator size="large" color="#3b82f6" />
      <Text className={`mt-4 text-base ${darkMode ? "text-gray-400" : "text-gray-600"}`}>
        {message}
      </Text>
    </View>
  );
}

interface ErrorStateProps {
  message: string;
  darkMode?: boolean;
}

export function ErrorState({ message, darkMode = true }: ErrorStateProps) {
  return (
    <View className="flex-1 items-center justify-center p-8">
      <AlertCircle size={48} color="#ef4444" />
      <Text className={`mt-4 text-base text-center ${darkMode ? "text-gray-300" : "text-gray-700"}`}>
        {message}
      </Text>
    </View>
  );
}

interface OfflineBannerProps {
  visible: boolean;
}

export function OfflineBanner({ visible }: OfflineBannerProps) {
  if (!visible) return null;
  return (
    <View className="absolute top-12 left-4 right-4 z-50 flex-row items-center bg-amber-600/90 px-4 py-2 rounded-lg">
      <WifiOff size={16} color="#fff" />
      <Text className="text-white text-sm ml-2 font-medium">
        Offline — showing cached data
      </Text>
    </View>
  );
}
