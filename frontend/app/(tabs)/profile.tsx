import React from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useTransitStore } from "@/store/useTransitStore";
import { Globe, Accessibility, HelpCircle, Sun, Moon, Info, Shield, Bell, Zap, Eye, ChevronRight, Cpu } from "lucide-react-native";
import { theme } from "@/lib/theme";
import { ScreenContainer } from "@/components/SharedComponents";

export default function ProfileScreen() {
  const router = useRouter();
  const isDarkMode = useTransitStore((s) => s.isDarkMode);
  const toggleDarkMode = useTransitStore((s) => s.toggleDarkMode);
  const language = useTransitStore((s) => s.language);
  const setLanguage = useTransitStore((s) => s.setLanguage);

  const textColor = isDarkMode ? theme.colors.text.dark : theme.colors.text.light;
  const mutedText = isDarkMode ? theme.colors.text.mutedDark : theme.colors.text.mutedLight;
  const bgCard = isDarkMode ? theme.colors.card.dark : theme.colors.card.light;
  const borderCol = isDarkMode ? theme.colors.border.dark : theme.colors.border.light;

  const cycleLanguage = () => {
    if (language === "en") {
      setLanguage("hi");
      Alert.alert("भाषा बदली गई", "भाषा बदलकर हिन्दी कर दी गई है।");
    } else if (language === "hi") {
      setLanguage("pa");
      Alert.alert("ਭਾਸ਼ਾ ਬਦਲੀ ਗਈ", "ਭਾਸ਼ਾ ਬਦਲ ਕੇ ਪੰਜਾਬੀ ਕਰ ਦਿੱਤੀ ਗਈ ਹੈ।");
    } else {
      setLanguage("en");
      Alert.alert("Language Changed", "Language has been set to English.");
    }
  };

  const getLanguageLabel = () => {
    if (language === "en") return "English";
    if (language === "hi") return "हिन्दी";
    return "ਪੰਜਾਬੀ";
  };

  return (
    <ScreenContainer edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: textColor }]}>Settings & Preferences</Text>

        {/* Core preferences */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>App Settings</Text>
        <View style={styles.groupCard}>
          {/* Theme */}
          <Pressable
            onPress={toggleDarkMode}
            style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol }]}
          >
            <View style={styles.settingLabelRow}>
              {isDarkMode ? <Moon size={20} color={theme.colors.primary} /> : <Sun size={20} color={theme.colors.primary} />}
              <Text style={[styles.settingText, { color: textColor }]}>Theme</Text>
            </View>
            <Text style={{ fontSize: 13, color: mutedText }}>
              {isDarkMode ? "Dark Theme" : "Light Theme"}
            </Text>
          </Pressable>

          {/* Language Selector */}
          <Pressable
            onPress={cycleLanguage}
            style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0 }]}
          >
            <View style={styles.settingLabelRow}>
              <Globe size={20} color={theme.colors.primary} />
              <Text style={[styles.settingText, { color: textColor }]}>Language</Text>
            </View>
            <Text style={{ fontSize: 13, color: theme.colors.primary, fontWeight: "bold" }}>
              {getLanguageLabel()}
            </Text>
          </Pressable>
        </View>

        {/* Accessibility Preferences */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>Accessibility (Coming Soon)</Text>
        <View style={styles.groupCard}>
          {/* Large Text */}
          <View style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, opacity: 0.65 }]}>
            <View style={styles.settingLabelRow}>
              <Accessibility size={20} color={mutedText} />
              <Text style={[styles.settingText, { color: textColor }]}>Large Text Mode</Text>
            </View>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>

          {/* High Contrast */}
          <View style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0, opacity: 0.65 }]}>
            <View style={styles.settingLabelRow}>
              <Eye size={20} color={mutedText} />
              <Text style={[styles.settingText, { color: textColor }]}>High Contrast Mode</Text>
            </View>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>

          {/* Reduced Motion */}
          <View style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0, opacity: 0.65 }]}>
            <View style={styles.settingLabelRow}>
              <Zap size={20} color={mutedText} />
              <Text style={[styles.settingText, { color: textColor }]}>Reduced Motion</Text>
            </View>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>

          {/* Data Saver */}
          <View style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0, opacity: 0.65 }]}>
            <View style={styles.settingLabelRow}>
              <Info size={20} color={mutedText} />
              <Text style={[styles.settingText, { color: textColor }]}>Data Saver</Text>
            </View>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>
        </View>

        {/* Other settings */}
        <Text style={[styles.sectionTitle, { color: textColor }]}>Support & Legal</Text>
        <View style={styles.groupCard}>
          {/* Notifications */}
          <View style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, opacity: 0.65 }]}>
            <View style={styles.settingLabelRow}>
              <Bell size={20} color={mutedText} />
              <Text style={[styles.settingText, { color: textColor }]}>Notifications</Text>
            </View>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>

          {/* Privacy Policy */}
          <View style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0, opacity: 0.65 }]}>
            <View style={styles.settingLabelRow}>
              <Shield size={20} color={mutedText} />
              <Text style={[styles.settingText, { color: textColor }]}>Privacy Policy</Text>
            </View>
            <Text style={styles.comingSoonText}>Coming soon</Text>
          </View>

          {/* Help and FAQs */}
          <Pressable
            onPress={() => Alert.alert("Help & Support", "FAQs and Operator contact information is being compiled.")}
            style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0 }]}
          >
            <View style={styles.settingLabelRow}>
              <HelpCircle size={20} color={theme.colors.primary} />
              <Text style={[styles.settingText, { color: textColor }]}>Help & FAQs</Text>
            </View>
            <ChevronRight size={16} color={mutedText} />
          </Pressable>

          {/* About Data Attribution */}
          <Pressable
            onPress={() =>
              Alert.alert(
                "About Data",
                "Static schedule files map coordinates using public seed information. Live updates require connection to verified agency feeds."
              )
            }
            style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0 }]}
          >
            <View style={styles.settingLabelRow}>
              <Info size={20} color={theme.colors.primary} />
              <Text style={[styles.settingText, { color: textColor }]}>About Transit Data</Text>
            </View>
            <ChevronRight size={16} color={mutedText} />
          </Pressable>

          {/* Diagnostics */}
          <Pressable
            onPress={() => router.push("/diagnostics" as any)}
            style={[styles.settingRow, { backgroundColor: bgCard, borderColor: borderCol, borderTopWidth: 0 }]}
          >
            <View style={styles.settingLabelRow}>
              <Cpu size={20} color={theme.colors.primary} />
              <Text style={[styles.settingText, { color: textColor }]}>Diagnostics & Network</Text>
            </View>
            <ChevronRight size={16} color={mutedText} />
          </Pressable>
        </View>

        <Text style={[styles.appVersion, { color: mutedText }]}>
          Tricity SmartBus v1.0.0 · Phase 1 Complete
        </Text>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xl * 2,
  },
  title: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  groupCard: {
    borderRadius: theme.borderRadius.lg,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: theme.spacing.md,
    borderWidth: 1,
    minHeight: theme.touchTarget.minHeight,
  },
  settingLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.spacing.md,
  },
  settingText: {
    fontSize: 14,
    fontWeight: "600",
  },
  comingSoonText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#64748b",
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    textTransform: "uppercase",
  },
  appVersion: {
    textAlign: "center",
    fontSize: 11,
    marginTop: theme.spacing.xl,
    opacity: 0.7,
  },
});
