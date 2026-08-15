import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useQuery, useMutation } from "@tanstack/react-query";
import QRCode from "react-native-qrcode-svg";
import { Ticket, Clock, Shield, CheckCircle } from "lucide-react-native";
import { api, type PassType, type PurchasedPass } from "@/lib/api";
import { useTransitStore } from "@/store/useTransitStore";

export default function PassesScreen() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const [activePass, setActivePass] = useState<PurchasedPass | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const bg = isDarkMode ? "bg-surface-card" : "bg-white";

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const passTypesQuery = useQuery({
    queryKey: ["pass-types"],
    queryFn: () => api.getPassTypes(),
  });

  const purchaseMutation = useMutation({
    mutationFn: (passType: string) => api.purchasePass(passType),
    onSuccess: (data) => setActivePass(data.pass),
  });

  const formatTime = (date: Date) =>
    date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    });

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const qrValue = activePass
    ? JSON.stringify({
        code: activePass.passCode,
        type: activePass.passType,
        ts: currentTime.toISOString(),
        valid: activePass.isActive,
      })
    : "";

  return (
    <ScrollView
      className={`flex-1 ${isDarkMode ? "bg-surface-dark" : "bg-gray-50"}`}
      contentContainerClassName="px-4 pt-4 pb-8"
    >
      <View className="flex-row items-center mb-1">
        <Ticket size={24} color="#3b82f6" />
        <Text className={`text-lg font-bold ml-2 ${textColor}`}>
          CTU Digital Pass
        </Text>
      </View>
      <View className="bg-red-500/10 border border-red-500/30 rounded-xl p-3.5 mb-4 mt-2">
        <Text className="text-red-500 font-black text-sm uppercase tracking-wider">
          Digital passes are not available yet
        </Text>
        <Text className="text-gray-400 text-xs mt-1 leading-relaxed font-semibold">
          This prototype does not issue valid CTU tickets. Any QR code generated here is purely for demonstration purposes and cannot be used for transit.
        </Text>
      </View>

      {activePass ? (
        <View className={`p-6 rounded-2xl items-center ${bg} border border-surface-border mb-6`}>
          <View className="flex-row items-center mb-2">
            <CheckCircle size={18} color="#22c55e" />
            <Text className="text-green-400 font-semibold ml-2 capitalize">
              {activePass.passType} Pass (Prototype)
            </Text>
          </View>

          <View className={`p-4 rounded-xl my-4 ${isDarkMode ? "bg-white" : "bg-gray-100"} items-center`}>
            <QRCode
              value={qrValue}
              size={200}
              backgroundColor="white"
              color="#0f172a"
            />
            <Text className="text-red-600 font-extrabold text-xs mt-2 tracking-wider">
              PROTOTYPE · NOT A TICKET
            </Text>
          </View>

          <Text className={`font-mono text-sm mb-1 ${textColor}`}>
            {activePass.passCode}
          </Text>

          <View className="flex-row items-center mt-3 bg-brand-600/20 px-4 py-2 rounded-lg">
            <Clock size={16} color="#3b82f6" />
            <Text className="text-brand-500 font-bold text-lg ml-2 font-mono">
              {formatTime(currentTime)}
            </Text>
          </View>

          <View className="flex-row items-center mt-2">
            <Shield size={14} color="#64748b" />
            <Text className="text-red-400 text-xs font-bold ml-1">
              INVALID FOR ACTUAL TRAVEL
            </Text>
          </View>

          <View className="w-full mt-4 pt-4 border-t border-surface-border">
            <View className="flex-row justify-between mb-1">
              <Text className="text-gray-400 text-sm">Valid From</Text>
              <Text className={`text-sm ${textColor}`}>
                {formatDate(activePass.validFrom)}
              </Text>
            </View>
            <View className="flex-row justify-between mb-1">
              <Text className="text-gray-400 text-sm">Valid Until</Text>
              <Text className={`text-sm ${textColor}`}>
                {formatDate(activePass.validUntil)}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-gray-400 text-sm">Amount Paid</Text>
              <Text className="text-green-400 text-sm font-semibold">
                ₹{activePass.amount}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setActivePass(null)}
            className="mt-4 px-6 py-2 rounded-lg border border-surface-border"
          >
            <Text className="text-gray-400">Buy Another Pass</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text className={`mb-4 ${isDarkMode ? "text-gray-400" : "text-gray-500"}`}>
            Purchase a digital pass for unlimited rides across Tricity routes.
          </Text>

          {passTypesQuery.isLoading ? (
            <ActivityIndicator size="large" color="#3b82f6" />
          ) : (
            passTypesQuery.data?.passTypes.map((passType: PassType) => (
              <PassTypeCard
                key={passType.type}
                passType={passType}
                onPurchase={() => purchaseMutation.mutate(passType.type)}
                loading={
                  purchaseMutation.isPending &&
                  purchaseMutation.variables === passType.type
                }
                darkMode={isDarkMode}
              />
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

function PassTypeCard({
  passType,
  onPurchase,
  loading,
  darkMode,
}: {
  passType: PassType;
  onPurchase: () => void;
  loading: boolean;
  darkMode: boolean;
}) {
  const textColor = darkMode ? "text-white" : "text-gray-900";
  const bg = darkMode ? "bg-surface-card" : "bg-white";

  return (
    <View className={`p-4 rounded-xl mb-3 border border-surface-border ${bg}`}>
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className={`font-bold text-base ${textColor}`}>
            {passType.name}
          </Text>
          <Text className="text-gray-400 text-sm mt-1">
            {passType.description}
          </Text>
        </View>
        <Text className="text-green-400 font-bold text-xl mr-3">
          ₹{passType.amount}
        </Text>
      </View>
      <Pressable
        onPress={onPurchase}
        disabled={loading}
        className="mt-3 bg-brand-600 py-3 rounded-xl items-center"
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-white font-semibold">Purchase</Text>
        )}
      </Pressable>
    </View>
  );
}
