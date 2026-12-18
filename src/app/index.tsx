import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useWorkouts } from '@/context/WorkoutContext';
import { DAY_ORDER } from '@/data/sampleWorkouts';
import { Colors } from '@/theme/colors';
import { DayId } from '@/types/workout';
import { confirmAction } from '@/utils/confirm';

export default function HomeScreen() {
  const { schedule, isLoading, updateDayName, resetToDefaults } = useWorkouts();
  const [editingDayId, setEditingDayId] = useState<DayId | null>(null);
  const [dayNameDraft, setDayNameDraft] = useState('');

  const handleStartEditDayName = (dayId: DayId, currentName: string) => {
    setEditingDayId(dayId);
    setDayNameDraft(currentName);
  };

  const handleSaveDayName = (dayId: DayId) => {
    const trimmed = dayNameDraft.trim();
    if (!trimmed) {
      Alert.alert('Name Required', 'Day title cannot be empty.');
      return;
    }
    updateDayName(dayId, trimmed);
    setEditingDayId(null);
  };

  const handleReset = () => {
    confirmAction(
      'Reset Workouts',
      'Restore Day 1–Day 6 splits and sample exercises to default?',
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
            Select Day 1 to Day 6 to view or edit your split, day titles,
            exercises, photos, and video guides.
          </Text>
        </View>

        <View style={styles.daysList}>
          {DAY_ORDER.map((dayId) => {
            const day = schedule[dayId];
            const isEditing = editingDayId === dayId;
            const totalMedia = day.exercises.reduce(
              (acc, ex) =>
                acc + ex.images.length + (ex.youtubeUrl.trim() ? 1 : 0),
              0
            );

            if (isEditing) {
              return (
                <View key={dayId} style={styles.editDayCard}>
                  <Text style={styles.editDayLabel}>
                    Rename {day.shortName} Title
                  </Text>
                  <TextInput
                    style={styles.editDayInput}
                    value={dayNameDraft}
                    onChangeText={setDayNameDraft}
                    placeholder="e.g. Day 1 or Push Day"
                    placeholderTextColor={Colors.textMuted}
                    autoFocus
                    returnKeyType="done"
                    onSubmitEditing={() => handleSaveDayName(dayId)}
                  />
                  <View style={styles.editActions}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.cancelBtn,
                        pressed && styles.dayCardPressed,
                      ]}
                      onPress={() => setEditingDayId(null)}
                    >
                      <Text style={styles.cancelBtnText}>Cancel</Text>
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [
                        styles.saveBtn,
                        pressed && styles.dayCardPressed,
                      ]}
                      onPress={() => handleSaveDayName(dayId)}
                    >
                      <Ionicons name="checkmark" size={16} color={Colors.bg} />
                      <Text style={styles.saveBtnText}>Save</Text>
                    </Pressable>
                  </View>
                </View>
              );
            }

            return (
              <Pressable
                key={dayId}
                style={({ pressed }) => [
                  styles.dayCard,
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
                    <Text style={styles.dayName} numberOfLines={1}>
                      {day.name}
                    </Text>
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

                <Pressable
                  style={({ pressed }) => [
                    styles.editDayIconBtn,
                    pressed && styles.dayCardPressed,
                  ]}
                  onPress={() => handleStartEditDayName(dayId, day.name)}
                  hitSlop={8}
                >
                  <Ionicons
                    name="pencil-outline"
                    size={16}
                    color={Colors.textSecondary}
                  />
                </Pressable>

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
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 15,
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
    fontSize: 15,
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
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text,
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
  editDayIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editDayCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderFocus,
    padding: 15,
    gap: 10,
  },
  editDayLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  editDayInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: Colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  cancelBtnText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  saveBtnText: {
    color: Colors.bg,
    fontSize: 13,
    fontWeight: '700',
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
