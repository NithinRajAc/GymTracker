import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { WorkoutProvider } from '@/context/WorkoutContext';
import { Colors } from '@/theme/colors';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <WorkoutProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: Colors.bg,
            },
            headerTintColor: Colors.text,
            headerTitleStyle: {
              fontWeight: '700',
              fontSize: 18,
            },
            headerShadowVisible: false,
            contentStyle: {
              backgroundColor: Colors.bg,
            },
          }}
        >
          <Stack.Screen
            name="index"
            options={{
              title: 'GymTracker',
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="day/[dayId]"
            options={{
              title: 'Workout Day',
              headerBackTitle: 'Week',
            }}
          />
          <Stack.Screen
            name="exercise/[dayId]/[exerciseId]"
            options={{
              title: 'Exercise Details',
              headerBackTitle: 'Exercises',
            }}
          />
        </Stack>
      </WorkoutProvider>
    </SafeAreaProvider>
  );
}
