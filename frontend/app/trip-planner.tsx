import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowRight, Bus, Clock, Repeat, MapPin } from "lucide-react-native";
import { StopCard } from "@/components/StopCard";
import { ErrorState } from "@/components/StatusViews";
import { api, type TripPlanOption, type BusStop } from "@/lib/api";
import { useTransitStore } from "@/store/useTransitStore";

export default function TripPlannerScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const [originSearch, setOriginSearch] = useState("");
  const [destSearch, setDestSearch] = useState("");
  const [origin, setOrigin] = useState<BusStop | null>(null);
  const [destination, setDestination] = useState<BusStop | null>(null);
  const [planResults, setPlanResults] = useState<TripPlanOption[]>([]);

  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const inputBg = isDarkMode ? "bg-surface-card" : "bg-white";

  const originStopsQuery = useQuery({
    queryKey: ["stops-origin", originSearch],
    queryFn: () => api.searchStops(originSearch),
    enabled: originSearch.length >= 2 && !origin,
  });

  const destStopsQuery = useQuery({
    queryKey: ["stops-dest", destSearch],
    queryFn: () => api.searchStops(destSearch),
    enabled: destSearch.length >= 2 && !destination,
  });

  const planMutation = useMutation({
    mutationFn: () =>
      api.planTrip(origin!.id, destination!.id),
    onSuccess: (data) => setPlanResults(data.options),
  });

  const handlePlan = () => {
    if (origin && destination) {
      planMutation.mutate();
    }
  };

  return (
    <View className={`flex-1 px-4 pt-4 ${isDarkMode ? "bg-surface-dark" : "bg-gray-50"}`}>
      <Text className={`text-lg font-bold mb-4 ${textColor}`}>
        Plan Your Journey
      </Text>

      <View className={`p-4 rounded-xl mb-4 ${inputBg} border border-surface-border`}>
        <View className="flex-row items-center mb-3">
          <View className="w-3 h-3 rounded-full bg-green-500 mr-3" />
          <TextInput
            className={`flex-1 text-base ${textColor}`}
            placeholder="From (e.g. ISBT Sector 17)"
            placeholderTextColor="#64748b"
            value={origin ? origin.stop_name : originSearch}
            onChangeText={(t) => {
              setOrigin(null);
              setOriginSearch(t);
            }}
          />
        </View>
        {originStopsQuery.data?.stops && !origin && originSearch.length >= 2 && (
          <View className="ml-6 mb-2">
            {originStopsQuery.data.stops.slice(0, 3).map((stop) => (
              <Pressable
                key={stop.id}
                onPress={() => {
                  setOrigin(stop);
                  setOriginSearch("");
                }}
                className="py-2"
              >
                <Text className={textColor}>{stop.stop_name}</Text>
                <Text className="text-gray-400 text-xs">{stop.sector_code}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <View className="h-px bg-surface-border my-1" />

        <View className="flex-row items-center mt-2">
          <View className="w-3 h-3 rounded-full bg-red-500 mr-3" />
          <TextInput
            className={`flex-1 text-base ${textColor}`}
            placeholder="To (e.g. Panchkula Sec 5)"
            placeholderTextColor="#64748b"
            value={destination ? destination.stop_name : destSearch}
            onChangeText={(t) => {
              setDestination(null);
              setDestSearch(t);
            }}
          />
        </View>
        {destStopsQuery.data?.stops && !destination && destSearch.length >= 2 && (
          <View className="ml-6 mt-2">
            {destStopsQuery.data.stops.slice(0, 3).map((stop) => (
              <Pressable
                key={stop.id}
                onPress={() => {
                  setDestination(stop);
                  setDestSearch("");
                }}
                className="py-2"
              >
                <Text className={textColor}>{stop.stop_name}</Text>
                <Text className="text-gray-400 text-xs">{stop.sector_code}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <Pressable
        onPress={handlePlan}
        disabled={!origin || !destination || planMutation.isPending}
        className={`flex-row items-center justify-center py-4 rounded-xl mb-4 ${
          origin && destination ? "bg-brand-600" : "bg-gray-600"
        }`}
      >
        {planMutation.isPending ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <ArrowRight size={20} color="#fff" />
            <Text className="text-white font-bold ml-2 text-base">Find Routes</Text>
          </>
        )}
      </Pressable>

      {planMutation.isError && (
        <ErrorState
          message="Failed to plan trip. Please try again."
          darkMode={isDarkMode}
        />
      )}

      {planResults.length === 0 && planMutation.isSuccess && (
        <Text className={`text-center py-8 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
          No routes found between these stops.
        </Text>
      )}

      <FlatList
        data={planResults}
        keyExtractor={(_, i) => `plan-${i}`}
        renderItem={({ item, index }) => (
          <PlanOptionCard option={item} index={index} darkMode={isDarkMode} />
        )}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

function PlanOptionCard({
  option,
  index,
  darkMode,
}: {
  option: TripPlanOption;
  index: number;
  darkMode: boolean;
}) {
  const textColor = darkMode ? "text-white" : "text-gray-900";
  const bg = darkMode ? "bg-surface-card" : "bg-white";

  return (
    <View className={`p-4 rounded-xl mb-3 border border-surface-border ${bg}`}>
      <View className="flex-row items-center justify-between mb-3">
        <Text className={`font-bold text-base ${textColor}`}>
          Option {index + 1}
        </Text>
        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center">
            <Clock size={14} color="#3b82f6" />
            <Text className="text-brand-500 font-semibold ml-1">
              {option.totalDurationMinutes} min
            </Text>
          </View>
          <Text className="text-green-400 font-semibold">₹{option.totalFare}</Text>
        </View>
      </View>

      {option.transfers > 0 && (
        <View className="flex-row items-center mb-2">
          <Repeat size={14} color="#f59e0b" />
          <Text className="text-amber-400 text-sm ml-1">
            {option.transfers} transfer{option.transfers > 1 ? "s" : ""}
          </Text>
        </View>
      )}

      {option.steps.map((step, i) => (
        <View key={i} className="flex-row items-start py-2">
          {step.type === "bus" ? (
            <Bus size={16} color="#3b82f6" />
          ) : step.type === "transfer" ? (
            <Repeat size={16} color="#f59e0b" />
          ) : (
            <MapPin size={16} color="#64748b" />
          )}
          <View className="ml-3 flex-1">
            {step.type === "bus" && (
              <Text className="text-brand-500 font-semibold text-sm">
                Route {step.routeNumber}
              </Text>
            )}
            {step.type === "transfer" && (
              <Text className="text-amber-400 font-semibold text-sm">
                Transfer at {step.fromStop}
              </Text>
            )}
            {step.type !== "transfer" && (
              <Text className={`text-sm ${textColor}`}>
                {step.fromStop} → {step.toStop}
              </Text>
            )}
            <Text className="text-gray-400 text-xs">
              {step.durationMinutes} min{step.fare ? ` · ₹${step.fare}` : ""}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}
