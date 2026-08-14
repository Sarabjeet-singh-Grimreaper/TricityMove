import React from "react";
import { View, Text, Pressable } from "react-native";
import { MapPin, Clock } from "lucide-react-native";
import type { BusStop } from "@/lib/api";

interface StopCardProps {
  stop: BusStop;
  etaMinutes?: number;
  onPress?: () => void;
  selected?: boolean;
  darkMode?: boolean;
}

export function StopCard({
  stop,
  etaMinutes,
  onPress,
  selected = false,
  darkMode = true,
}: StopCardProps) {
  const bg = darkMode
    ? selected
      ? "bg-brand-700"
      : "bg-surface-card"
    : selected
      ? "bg-brand-100"
      : "bg-white";
  const textColor = darkMode ? "text-white" : "text-gray-900";
  const subColor = darkMode ? "text-gray-400" : "text-gray-500";

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center p-3 rounded-xl mb-2 border ${bg} ${
        selected ? "border-brand-500" : "border-surface-border"
      }`}
    >
      <View className="w-10 h-10 rounded-full bg-brand-600/20 items-center justify-center mr-3">
        <MapPin size={20} color="#3b82f6" />
      </View>
      <View className="flex-1">
        <Text className={`font-semibold text-base ${textColor}`}>
          {stop.stop_name}
        </Text>
        <Text className={`text-sm ${subColor}`}>{stop.sector_code}</Text>
        {stop.distance_meters !== undefined && (
          <Text className={`text-xs ${subColor} mt-0.5`}>
            {stop.distance_meters}m away
          </Text>
        )}
      </View>
      {etaMinutes !== undefined && (
        <View className="flex-row items-center bg-green-600/20 px-2 py-1 rounded-lg">
          <Clock size={14} color="#22c55e" />
          <Text className="text-green-400 font-bold ml-1 text-sm">
            {etaMinutes} min
          </Text>
        </View>
      )}
    </Pressable>
  );
}
