import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorkouts } from '@/context/WorkoutContext';
import { DAY_ORDER } from '@/data/sampleWorkouts';
import { Colors } from '@/theme/colors';
import { DayId } from '@/types/workout';
import { confirmAction } from '@/utils/confirm';

function getTodayDayId(): DayId | null {
  const jsDay = new Date().getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  const map: Record<number, DayId> = {
    1: 'monday',
    2: 'tuesday',
    3: 'wednesday',
    4: 'thursday',
    5: 'friday',
    6: 'saturday',
  };
  return map[jsDay] ?? null;
}

export default function HomeScreen() {
  const { schedule, isLoading, resetToDefaults } = useWorkouts();
  const todayId = getTodayDayId();

  const handleReset = () => {
    confirmAction(
      'Reset Workouts',
      'Restore Monday–Saturday splits and sample exercises to default?',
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
        contentContainerStyle={styles.scrollContent}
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
            Select Monday to Saturday to view or edit your split, exercises,
            photos, and video guides.
          </Text>
        </View>

        <View style={styles.daysList}>
          {DAY_ORDER.map((dayId) => {
            const day = schedule[dayId];
            const isToday = dayId === todayId;
            const totalMedia = day.exercises.reduce(
              (acc, ex) =>
                acc + ex.images.length + (ex.youtubeUrl.trim() ? 1 : 0),
              0
            );

            return (
              <Pressable
                key={dayId}
                style={({ pressed }) => [
                  styles.dayCard,
                  isToday && styles.dayCardToday,
                  pressed && styles.dayCardPressed,
                ]}
                onPress={() => router.push(`/day/${day.id}`)}
              >
                <View
                  style={[
                    styles.dayBadge,
                    { backgroundColor: `${day.accentColor}22` },
                  ]}
                >
                  <Text
                    style={[styles.dayBadgeText, { color: day.accentColor }]}
                  >
                    {day.shortName}
                  </Text>
                </View>

                <View style={styles.dayContent}>
                  <View style={styles.dayTitleRow}>
                    <Text style={styles.dayName}>{day.name}</Text>
                    {isToday && (
                      <View style={styles.todayPill}>
                        <Text style={styles.todayPillText}>TODAY</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.combinationText} numberOfLines={1}>
                    {day.combination || 'No muscle combination set'}
                  </Text>

                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Ionicons
                        name="fitness-outline"
                        size={13}
                        color={Colors.textMuted}
                      />
                      <Text style={styles.metaText}>
                        {day.exercises.length}{' '}
                        {day.exercises.length === 1 ? 'exercise' : 'exercises'}
                      </Text>
                    </View>
                    {totalMedia > 0 && (
                      <View style={styles.metaItem}>
                        <Ionicons
                          name="attach-outline"
                          size={13}
                          color={Colors.textMuted}
                        />
                        <Text style={styles.metaText}>
                          {totalMedia} media
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={20}
                  color={Colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.resetButton,
            pressed && styles.dayCardPressed,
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
  daysList: {
    gap: 12,
  },
  dayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
  },
  dayCardToday: {
    borderColor: Colors.accent,
    backgroundColor: '#161F2C',
  },
  dayCardPressed: {
    opacity: 0.78,
  },
  dayBadge: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  dayContent: {
    flex: 1,
    gap: 4,
  },
  dayTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
  },
  todayPill: {
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  todayPillText: {
    color: Colors.accent,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  combinationText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: Colors.textMuted,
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
