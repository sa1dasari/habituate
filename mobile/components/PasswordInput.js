import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';

// Board 133 (design/skyline/, owner-approved 2026-12-19): one show/hide
// treatment shared by every password field (Login, Create account, the Set
// password sheet, and any future one). See README section 133 for the full
// spec — icon, placement, pressed state and a11y labels all come from there.
export default function PasswordInput({ style, ...textInputProps }) {
  const { effectiveMode } = useAppTheme();
  const isDark = effectiveMode === 'dark';
  const [hidden, setHidden] = useState(true);
  const [pressed, setPressed] = useState(false);

  const iconColor = isDark ? '#A3ADB8' : '#5B6B7A';
  const pressedTint = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(21,32,43,0.08)';

  return (
    <View style={styles.row}>
      <TextInput {...textInputProps} style={[style, styles.input]} secureTextEntry={hidden} />
      <Pressable
        onPress={() => setHidden((h) => !h)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[styles.toggle, pressed && { backgroundColor: pressedTint }]}
        accessibilityRole="button"
        accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
        testID="password-visibility-toggle"
      >
        <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={22} color={iconColor} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { position: 'relative', justifyContent: 'center' },
  input: { flex: 1, paddingRight: 56 },
  toggle: {
    position: 'absolute',
    right: 4,
    top: 0,
    bottom: 0,
    width: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
