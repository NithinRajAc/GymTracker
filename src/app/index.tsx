import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DraggableDayList } from '@/components/DraggableDayList';
import { useWorkouts } from '@/context/WorkoutContext';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/confirm';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {
    schedule,
    dayOrder,
    isLoading,
    reorderDays,
    updateDayName,
    resetToDefaults,
  } = useWorkouts();
  const [isDragging, setIsDragging] = useState(false);

  const handleReset = () => {
    confirmAction(
      'Reset Workouts',
      'Restore Day 1–Day 6 order, splits, and sample exercises to default?',
      'Reset',
      () => {
        void resetToDefaults();
      }
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.accent} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <ScrollView
        scrollEnabled={!isDragging}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 36 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.hero}>
          <View style={styles.brandRow}>
            <View style={styles.logoBadge}>
              <Ionicons name="barbell" size={22} color={Colors.bg} />
            </View>
            <Text style={styles.brandTitle}>GymTracker</Text>
          </View>
          <Text style={styles.heroTitle}>Choose Your Training Day</Text>
          <Text style={styles.heroSubtitle}>
            Tap a day to view exercises, tap the pencil to rename, or hold &amp;
            drag any card to reorder.
          </Text>
        </View>

        <DraggableDayList
          dayOrder={dayOrder}
          schedule={schedule}
          onOpenDay={(dayId) => router.push(`/day/${dayId}`)}
          onRenameDay={updateDayName}
          onReorder={reorderDays}
          onDragActiveChange={setIsDragging}
        />

        <Pressable
          style={({ pressed }) => [
            styles.resetButton,
            pressed && styles.pressed,
          ]}
          onPress={handleReset}
        >
          <Ionicons name="refresh-outline" size={16} color={Colors.textMuted} />
          <Text style={styles.resetButtonText}>Reset to Sample Workouts</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 32,
    gap: 20,
  },
  hero: {
    gap: 8,
    paddingVertical: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: 0.3,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.text,
  },
  heroSubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.78,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: 4,
  },
  resetButtonText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
});
