import '../src/styles/global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/useAuthStore';
import { useBrewingStore } from '@/stores/useBrewingStore';

export default function RootLayout() {
  useEffect(() => {
    void useAuthStore.getState().hydrate();
    void useBrewingStore.getState().hydrate();

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        useBrewingStore.getState().recalculateTimers();
      }
    });
    return () => sub.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#FFFDF9' },
        }}
      />
    </SafeAreaProvider>
  );
}
