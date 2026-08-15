import React, { useState } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  MapPin,
  Clock,
  Accessibility,
  Info,
  AlertTriangle,
  Send,
  ShieldAlert,
  ThumbsUp,
} from "lucide-react-native";
import { MapViewer } from "@/components/MapViewer";
import { LoadingState, ErrorState } from "@/components/StatusViews";
import { api } from "@/lib/api";
import { useTransitStore } from "@/store/useTransitStore";

export default function StopDetailsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { stopId } = useLocalSearchParams<{ stopId: string }>();
  const id = Number(stopId);

  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const cardBg = isDarkMode ? "bg-surface-card" : "bg-white";

  // Problem reporting modal state
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportCategory, setReportCategory] = useState("wrong_location");
  const [reportDescription, setReportDescription] = useState("");

  const stopQuery = useQuery({
    queryKey: ["stop-arrivals", id],
    queryFn: () => api.getStopArrivals(id),
    enabled: !Number.isNaN(id) && id > 0,
    refetchInterval: 15_000,
  });

  const feedbackMutation = useMutation({
    mutationFn: (payload: { category: string; description: string; stopId: number }) =>
      api.submitFeedback(payload),
    onSuccess: () => {
      Alert.alert("Thank you", "Your report has been submitted to CTU operators.");
      setReportDescription("");
      setReportModalVisible(false);
      queryClient.invalidateQueries({ queryKey: ["stop-arrivals", id] });
    },
    onError: (err: any) => {
      Alert.alert("Error", err.message || "Failed to submit feedback. Try again.");
    },
  });

  if (stopQuery.isLoading) {
    return <LoadingState message="Loading arrivals..." darkMode={isDarkMode} />;
  }

  if (stopQuery.isError || !stopQuery.data) {
    return (
      <ErrorState
        message="Unable to load stop details. Check your connection."
        darkMode={isDarkMode}
      />
    );
  }

  const { stop, arrivals } = stopQuery.data;

  // Confidence indicators lookup
  const getConfidenceBadge = (status: string) => {
    switch (status) {
      case "live":
        return { label: "Live GPS", bg: "bg-green-500/20", text: "text-green-400" };
      case "recently_updated":
        return { label: "Recent GPS", bg: "bg-blue-500/20", text: "text-blue-400" };
      case "stale":
        return { label: "Stale GPS", bg: "bg-orange-500/20", text: "text-orange-400" };
      case "unavailable":
        return { label: "Schedule N/A", bg: "bg-red-500/20", text: "text-red-400" };
      case "schedule":
      default:
        return { label: "Scheduled", bg: "bg-gray-500/20", text: "text-gray-400" };
    }
  };

  const getBusTypeBadge = (busType: string) => {
    switch (busType) {
      case "ac":
        return { label: "AC", bg: "bg-blue-500/10 border border-blue-500/25", text: "text-blue-400" };
      case "non_ac":
        return { label: "Non-AC", bg: "bg-gray-500/10 border border-gray-500/25", text: "text-gray-400" };
      case "unknown":
      default:
        return { label: "Unknown", bg: "bg-slate-500/10 border border-slate-500/20", text: "text-slate-400" };
    }
  };

  const handleReportSubmit = () => {
    if (reportDescription.trim().length < 5) {
      Alert.alert("Validation Error", "Please provide a description with at least 5 characters.");
      return;
    }
    feedbackMutation.mutate({
      category: reportCategory,
      description: reportDescription,
      stopId: id,
    });
  };

  return (
    <View className={`flex-1 ${isDarkMode ? "bg-surface-dark" : "bg-gray-50"}`}>
      {/* Map Header */}
      <View className="h-[35%] relative">
        <MapViewer
          stops={[stop]}
          userLocation={{ lat: stop.lat, lng: stop.lng }}
          darkMode={isDarkMode}
        />
        <Pressable
          onPress={() => router.back()}
          className="absolute top-12 left-4 w-10 h-10 rounded-full bg-black/40 items-center justify-center"
        >
          <ArrowLeft size={24} color="#fff" />
        </Pressable>
      </View>

      {/* Stop Information details */}
      <View className="flex-1 px-4 pt-4">
        <View className="mb-4">
          <Text className={`text-2xl font-bold ${textColor}`}>{stop.stop_name}</Text>
          <Text className="text-gray-400 text-sm mt-0.5">{stop.sector_code}</Text>

          {/* Tag Badges */}
          <View className="flex-row flex-wrap gap-2 mt-3">
            {stop.accessible && (
              <View className="flex-row items-center bg-brand-500/10 px-2 py-1 rounded-lg">
                <Accessibility size={14} color="#3b82f6" />
                <Text className="text-brand-500 text-xs font-semibold ml-1">Accessible</Text>
              </View>
            )}
            {stop.shelter_available && (
              <View className="flex-row items-center bg-yellow-500/10 px-2 py-1 rounded-lg">
                <Info size={14} color="#eab308" />
                <Text className="text-yellow-500 text-xs font-semibold ml-1">Shelter</Text>
              </View>
            )}
            {stop.direction && (
              <View className="flex-row items-center bg-purple-500/10 px-2 py-1 rounded-lg">
                <MapPin size={14} color="#a855f7" />
                <Text className="text-purple-500 text-xs font-semibold ml-1">{stop.direction}</Text>
              </View>
            )}
          </View>

          {stop.landmark_description && (
            <Text className="text-gray-400 text-xs mt-3 italic">
              Landmark: {stop.landmark_description}
            </Text>
          )}
        </View>

        {/* Live Arrivals section */}
        <View className="flex-1">
          <View className="flex-row items-center justify-between mb-3">
            <Text className={`text-lg font-bold ${textColor}`}>Upcoming Buses</Text>
            <Pressable
              onPress={() => setReportModalVisible(true)}
              className="flex-row items-center bg-red-600/15 border border-red-500/30 px-3 py-1 rounded-lg"
            >
              <AlertTriangle size={14} color="#ef4444" />
              <Text className="text-red-400 font-bold ml-1 text-xs">Report Problem</Text>
            </Pressable>
          </View>

          <FlatList
            data={arrivals}
            keyExtractor={(item, index) => `${item.route_id}-${index}`}
            renderItem={({ item }) => {
              const badge = getConfidenceBadge(item.status);
              const typeBadge = getBusTypeBadge(item.bus_type);
              const hasEta = item.eta_seconds !== null && item.eta_seconds !== undefined;
              const etaMin = hasEta ? Math.round(item.eta_seconds! / 60) : "--";

              return (
                <View
                  className={`flex-row items-center p-4 rounded-xl mb-3 border border-surface-border ${cardBg}`}
                >
                  <View className="bg-brand-600 w-12 h-10 rounded-lg items-center justify-center mr-3">
                    <Text className="text-white font-black text-sm">
                      {item.route_number}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className={`font-semibold text-base ${textColor}`}>
                      To {item.destination}
                    </Text>
                    <View className="flex-row items-center mt-1">
                      <View className={`px-2 py-0.5 rounded ${badge.bg} mr-2`}>
                        <Text className={`text-[10px] font-bold ${badge.text}`}>
                          {badge.label}
                        </Text>
                      </View>
                      <View className={`px-2 py-0.5 rounded ${typeBadge.bg} mr-2`}>
                        <Text className={`text-[10px] font-bold ${typeBadge.text}`}>
                          {typeBadge.label}
                        </Text>
                      </View>
                      {item.vehicle_id && (
                        <Text className="text-gray-400 text-xs">
                          Bus: {item.vehicle_id}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View className="items-end">
                    <Text className="text-brand-500 font-black text-xl">
                      {etaMin}
                    </Text>
                    {hasEta && (
                      <Text className="text-gray-400 text-[10px] uppercase font-bold">
                        mins
                      </Text>
                    )}
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <Text className="text-gray-400 text-center py-8">
                No active service schedules running for this stop.
              </Text>
            }
            showsVerticalScrollIndicator={false}
          />
        </View>
      </View>

      {/* Report Modal */}
      <Modal
        visible={reportModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setReportModalVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/60">
          <View className={`rounded-t-3xl p-6 ${isDarkMode ? "bg-surface-dark" : "bg-white"}`}>
            <View className="flex-row justify-between items-center mb-4">
              <Text className={`text-xl font-bold ${textColor}`}>Report Stop/Bus Problem</Text>
              <Pressable onPress={() => setReportModalVisible(false)}>
                <Text className="text-brand-500 font-bold">Close</Text>
              </Pressable>
            </View>

            <ScrollView className="max-h-[80%]">
              <Text className={`font-semibold mb-2 ${textColor}`}>What is the issue?</Text>
              <View className="flex-row flex-wrap gap-2 mb-4">
                {[
                  { label: "Wrong GPS Location", val: "wrong_location" },
                  { label: "Bus Did Not Arrive", val: "no_show" },
                  { label: "Bus Too Crowded", val: "crowding" },
                  { label: "Incorrect stop information", val: "incorrect_details" },
                  { label: "Unsafe Behavior", val: "safety" },
                ].map((item) => {
                  const active = reportCategory === item.val;
                  return (
                    <Pressable
                      key={item.val}
                      onPress={() => setReportCategory(item.val)}
                      className={`px-3 py-2 rounded-xl border ${
                        active
                          ? "bg-brand-600 border-brand-500"
                          : `border-surface-border ${cardBg}`
                      }`}
                    >
                      <Text className={active ? "text-white font-bold" : "text-gray-400"}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text className={`font-semibold mb-2 ${textColor}`}>Additional Details</Text>
              <TextInput
                multiline
                numberOfLines={4}
                value={reportDescription}
                onChangeText={setReportDescription}
                placeholder="Describe what you observed (e.g. conductor skipped the stop, GPS showed it at Sec 35 but it went straight to Sec 43...)"
                placeholderTextColor="#64748b"
                className={`p-3 rounded-xl border border-surface-border text-base mb-6 h-24 ${textColor} ${cardBg}`}
                style={{ textAlignVertical: "top" }}
              />

              <Pressable
                onPress={handleReportSubmit}
                disabled={feedbackMutation.isPending}
                className="bg-brand-600 py-3.5 rounded-xl flex-row items-center justify-center mb-6"
              >
                {feedbackMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Send size={18} color="#fff" />
                    <Text className="text-white font-bold ml-2">Submit Report</Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
