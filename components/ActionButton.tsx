import { Pressable, StyleSheet, Text } from "react-native";

type ActionButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "danger";
};

// keeps action buttons consistent across components
export default function ActionButton({
  title,
  onPress,
  disabled = false,
  variant = "primary",
}: ActionButtonProps) {
  return (
    <Pressable
      style={[
        styles.button,
        styles[variant],
        disabled && styles.disabled,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
    >
      <Text
        style={[
          styles.text,
          variant === "secondary" && styles.secondaryText,
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: "#3155D9",
  },
  secondary: {
    borderWidth: 1,
    borderColor: "#20202080",
    backgroundColor: "#F7F3E8",
  },
  danger: {
    backgroundColor: "#B91C1C",
  },
  text: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
    textAlign: "center",
  },
  secondaryText: {
    color: "#202020",
  },
  disabled: {
    opacity: 0.45,
  },
});