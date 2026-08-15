import React from "react";
import { Tabs } from "expo-router";
import { Home, Compass, Map, Bell, User } from "lucide-react-native";
import { useTransitStore } from "@/store/useTransitStore";

export default function TabLayout() {
  const isDarkMode = useTransitStore((s) => s.isDarkMode);

  const activeColor = "#f59e0b"; // Deep amber/orange primary accent
  const inactiveColor = isDarkMode ? "#94a3b8" : "#64748b";
  const bgColor = isDarkMode ? "#0f172a" : "#ffffff";
  const borderColor = isDarkMode ? "#1e293b" : "#e2e8f0";

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: inactiveColor,
        tabBarStyle: {
          backgroundColor: bgColor,
          borderTopColor: borderColor,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "600",
        },
        headerStyle: {
          backgroundColor: bgColor,
          borderBottomColor: borderColor,
        },
        headerTintColor: isDarkMode ? "#ffffff" : "#0f172a",
        headerTitleStyle: {
          fontWeight: "700",
          fontSize: 16,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerShown: false,
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: "Explore",
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="trips"
        options={{
          title: "Trips",
          tabBarIcon: ({ color, size }) => <Map color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="alerts"
        options={{
          title: "Alerts",
          tabBarIcon: ({ color, size }) => <Bell color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
