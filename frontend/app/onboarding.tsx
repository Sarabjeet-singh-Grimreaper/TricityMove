import React, { useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import {
  Globe,
  MapPin,
  Bell,
  CheckCircle2,
  Compass,
  ChevronRight,
} from "lucide-react-native";
import { useTransitStore } from "@/store/useTransitStore";

export default function OnboardingScreen() {
  const router = useRouter();
  const setLanguage = useTransitStore((s) => s.setLanguage);
  const setHasCompletedOnboarding = useTransitStore((s) => s.setHasCompletedOnboarding);
  const isDarkMode = useTransitStore((s) => s.isDarkMode);

  const [step, setStep] = useState(1);
  const [selectedLang, setSelectedLang] = useState<"en" | "hi" | "pa">("en");

  const handleLanguageSelect = (lang: "en" | "hi" | "pa") => {
    setSelectedLang(lang);
    setLanguage(lang);
  };

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
    } else {
      setHasCompletedOnboarding(true);
      router.replace("/");
    }
  };

  const textColor = isDarkMode ? "text-white" : "text-gray-900";
  const bg = isDarkMode ? "bg-surface-dark" : "bg-gray-50";
  const cardBg = isDarkMode ? "bg-surface-card" : "bg-white";

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} className={bg}>
      <View className="flex-1 justify-between p-6 pt-16">
        {/* Step Indicator */}
        <View className="flex-row justify-center gap-1.5 mb-8">
          {[1, 2, 3].map((s) => (
            <View
              key={s}
              className={`h-2 rounded-full ${
                step === s ? "w-8 bg-brand-600" : "w-2 bg-surface-border"
              }`}
            />
          ))}
        </View>

        {/* Step 1: Language selection */}
        {step === 1 && (
          <View className="flex-1 justify-center">
            <View className="items-center mb-8">
              <Globe size={64} color="#3b82f6" />
              <Text className={`text-2xl font-black mt-4 text-center ${textColor}`}>
                Choose Language
              </Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                Select your preferred language to translate transit information.
              </Text>
            </View>

            <View className="gap-3">
              {[
                { label: "English", code: "en" as const, desc: "Standard English translation" },
                { label: "हिन्दी", code: "hi" as const, desc: "हिंदी भाषा अनुवाद" },
                { label: "ਪੰਜਾਬੀ", code: "pa" as const, desc: "ਪੰਜਾਬੀ ਭਾਸ਼ਾ ਅਨੁਵਾਦ" },
              ].map((lang) => {
                const isSelected = selectedLang === lang.code;
                return (
                  <Pressable
                    key={lang.code}
                    onPress={() => handleLanguageSelect(lang.code)}
                    className={`p-4 rounded-xl border flex-row items-center justify-between ${
                      isSelected
                        ? "bg-brand-600/10 border-brand-500"
                        : `border-surface-border ${cardBg}`
                    }`}
                  >
                    <View>
                      <Text className={`text-lg font-bold ${textColor}`}>
                        {lang.label}
                      </Text>
                      <Text className="text-gray-400 text-xs mt-0.5">{lang.desc}</Text>
                    </View>
                    {isSelected && <CheckCircle2 size={24} color="#3b82f6" />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Step 2: Explain permissions */}
        {step === 2 && (
          <View className="flex-1 justify-center">
            <View className="items-center mb-8">
              <Compass size={64} color="#3b82f6" />
              <Text className={`text-2xl font-black mt-4 text-center ${textColor}`}>
                Permissions
              </Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                We value your privacy. We request only essential transit features.
              </Text>
            </View>

            <View className="gap-4">
              <View className={`flex-row p-4 rounded-xl items-start ${cardBg}`}>
                <MapPin size={24} color="#3b82f6" className="mt-1 mr-3" />
                <View className="flex-1">
                  <Text className={`font-bold text-base ${textColor}`}>Location Services</Text>
                  <Text className="text-gray-400 text-xs mt-1">
                    Used strictly to discover nearby bus stops and calculate walking distances.
                  </Text>
                </View>
              </View>

              <View className={`flex-row p-4 rounded-xl items-start ${cardBg}`}>
                <Bell size={24} color="#3b82f6" className="mt-1 mr-3" />
                <View className="flex-1">
                  <Text className={`font-bold text-base ${textColor}`}>Push Notifications</Text>
                  <Text className="text-gray-400 text-xs mt-1">
                    Alerts you when a bus is approaching or routes are diverted.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Step 3: Reliable confidence indicators */}
        {step === 3 && (
          <View className="flex-1 justify-center">
            <View className="items-center mb-8">
              <CheckCircle2 size={64} color="#22c55e" />
              <Text className={`text-2xl font-black mt-4 text-center ${textColor}`}>
                Confidence Indicators
              </Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                Never miss a bus. We label arrival information reliability transparently:
              </Text>
            </View>

            <View className="gap-3">
              {[
                { label: "Live GPS", desc: "Bus location verified within the last 90 seconds.", color: "text-green-400" },
                { label: "Recent GPS", desc: "GPS reports are slightly delayed (under 5 minutes).", color: "text-blue-400" },
                { label: "Stale GPS", desc: "Coordinates may be delayed. Use schedule as check.", color: "text-orange-400" },
                { label: "Scheduled", desc: "Fallback timetable calculations. GPS is offline.", color: "text-gray-400" },
              ].map((item, idx) => (
                <View key={idx} className={`p-4 rounded-xl ${cardBg}`}>
                  <Text className={`font-bold text-sm ${item.color}`}>{item.label}</Text>
                  <Text className="text-gray-400 text-xs mt-1">{item.desc}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Action Button */}
        <Pressable
          onPress={handleNext}
          className="bg-brand-600 py-4 rounded-xl flex-row items-center justify-center mt-8"
        >
          <Text className="text-white font-black text-lg mr-2">
            {step === 3 ? "Get Started" : "Continue"}
          </Text>
          <ChevronRight size={20} color="#fff" />
        </Pressable>
      </View>
    </ScrollView>
  );
}
