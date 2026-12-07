import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
  headerStyle: { backgroundColor: "#F7F3E8" },
  headerTintColor: "#202020",
  headerShadowVisible: false,
  sceneStyle: { backgroundColor: "#F7F3E8" },

  // separates navigation from the ivory page background
  tabBarStyle: {
    backgroundColor: "#E2E8FF",
    borderTopColor: "#3155D9",
    borderTopWidth: 1,
  },

  
  tabBarActiveBackgroundColor: "#CDD8FF",
  tabBarActiveTintColor: "#3155D9",
  tabBarInactiveTintColor: "#202020",

  tabBarItemStyle: {
    borderRadius: 12,
    marginHorizontal: 6,
    marginVertical: 5,
  },
  tabBarLabelStyle: {
    fontSize: 12,
    fontWeight: "600",
  },
}}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Utfordringer",
          // the overview already has its own heading
          headerShown: false,
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="list-outline"
              color={color}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="mapScreen"
        options={{
          title: "Kart",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="map-outline"
              color={color}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profil",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="person-outline"
              color={color}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}