import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ImageGallerySection } from '@/components/ImageGallerySection';
import { InstagramSection } from '@/components/InstagramSection';
import { YouTubeSection } from '@/components/YouTubeSection';
import { useWorkouts } from '@/context/WorkoutContext';
import { DAY_ORDER } from '@/data/sampleWorkouts';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { Colors } from '@/theme/colors';
import { DayId } from '@/types/workout';
import { confirmAction } from '@/utils/confirm';

export default function ExerciseDetailsScreen() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const youtubeYRef = useRef(0);
  const instagramYRef = useRef(0);
  const pendingScrollYRef = useRef<number | null>(null);
  const params = useLocalSearchParams<{ dayId: string; exerciseId: string }>();
  const rawDayId = Array.isArray(params.dayId) ? params.dayId[0] : params.dayId;
  const rawExerciseId = Array.isArray(params.exerciseId)
    ? params.exerciseId[0]
    : params.exerciseId;

  const isValidDay = DAY_ORDER.includes(rawDayId as DayId);
  const dayId = (isValidDay ? rawDayId : 'day1') as DayId;

  const {
    schedule,
    updateExercise,
    deleteExercise,
    addExerciseImages,
    removeExerciseImage,
  } = useWorkouts();

  const day = schedule[dayId];
  const exercise = isValidDay
    ? day.exercises.find((ex) => ex.id === rawExerciseId)
    : undefined;

  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(exercise?.name ?? '');

  const [weightDraft, setWeightDraft] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<string | null>(null);

  useEffect(() => {
    if (keyboardHeight > 0 && pendingScrollYRef.current !== null) {
      const targetY = pendingScrollYRef.current;
      pendingScrollYRef.current = null;
      requestAnimationFrame(() => {
        scrollViewRef.current?.scrollTo({
          y: Math.max(0, targetY - 24),
          animated: true,
        });
      });
    }
  }, [keyboardHeight]);

  const scrollSectionIntoView = (sectionY: number) => {
    if (keyboardHeight > 0) {
      scrollViewRef.current?.scrollTo({
        y: Math.max(0, sectionY - 24),
        animated: true,
      });
    } else {
      pendingScrollYRef.current = sectionY;
    }
  };

  if (!exercise) {
    return (
      <View style={styles.notFoundContainer}>
        <Stack.Screen options={{ title: 'Not Found' }} />
        <Text style={styles.notFoundText}>Exercise not found.</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const currentWeight = weightDraft ?? exercise.lastWeight;
  const normalizedWeightOnSave = currentWeight.trim().replace(/\.$/, '');
  const weightDirty =
    weightDraft !== null && normalizedWeightOnSave !== exercise.lastWeight;

  const currentNotes = notesDraft ?? exercise.notes;
  const notesDirty = notesDraft !== null && notesDraft !== exercise.notes;

  const handleWeightChange = (text: string) => {
    const digitsAndDot = text.replace(/[^0-9.]/g, '');
    const firstDot = digitsAndDot.indexOf('.');
    const sanitized =
      firstDot === -1
        ? digitsAndDot
        : `${digitsAndDot.slice(0, firstDot + 1)}${digitsAndDot
            .slice(firstDot + 1)
            .replace(/\./g, '')}`;
    setWeightDraft(sanitized);
  };

  const handleSaveWeight = () => {
    if (weightDraft === null) return;
    const cleaned = weightDraft.trim().replace(/\.$/, '');
    updateExercise(day.id, exercise.id, { lastWeight: cleaned });
    setWeightDraft(null);
  };

  const handleClearWeight = () => {
    updateExercise(day.id, exercise.id, { lastWeight: '' });
    setWeightDraft(null);
  };

  const handleSaveName = () => {
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      Alert.alert('Name Required', 'Exercise name cannot be empty.');
      return;
    }
    updateExercise(day.id, exercise.id, { name: trimmed });
    setIsEditingName(false);
  };

  const handleNotesChange = (text: string) => {
    setNotesDraft(text);
  };

  const handleSaveNotes = () => {
    if (notesDraft === null) return;
    updateExercise(day.id, exercise.id, { notes: notesDraft });
    setNotesDraft(null);
  };

  const handleDeleteExercise = () => {
    confirmAction(
      'Delete Exercise',
      `Delete "${exercise.name}" from ${day.name}?`,
      'Delete',
      () => {
        deleteExercise(day.id, exercise.id);
        router.back();
      }
    );
  };

  const androidKeyboardPadding =
    Platform.OS === 'android' && keyboardHeight > 0 ? keyboardHeight + 28 : 0;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen options={{ title: exercise.name }} />
      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 64, androidKeyboardPadding) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Context Breadcrumb + Editable Title */}
        <View style={styles.titleCard}>
          <View style={styles.breadcrumbRow}>
            <View
              style={[
                styles.dayChip,
                { backgroundColor: `${day.accentColor}22` },
              ]}
            >
              <Text style={[styles.dayChipText, { color: day.accentColor }]}>
                {day.name}
              </Text>
            </View>
            {day.combination ? (
              <Text style={styles.comboChip} numberOfLines={1}>
                {day.combination}
              </Text>
            ) : null}
          </View>

          {isEditingName ? (
            <View style={styles.nameEditBox}>
              <TextInput
                style={styles.nameInput}
                value={nameDraft}
                onChangeText={setNameDraft}
                placeholder="Equipment / exercise name"
                placeholderTextColor={Colors.textMuted}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
              />
              <View style={styles.inlineActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.cancelBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    setNameDraft(exercise.name);
                    setIsEditingName(false);
                  }}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.saveBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSaveName}
                >
                  <Ionicons name="checkmark" size={16} color={Colors.bg} />
                  <Text style={styles.saveBtnText}>Save Name</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.titleRow}>
              <Text style={styles.exerciseTitle}>{exercise.name}</Text>
              <Pressable
                style={({ pressed }) => [
                  styles.editChip,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  setNameDraft(exercise.name);
                  setIsEditingName(true);
                }}
              >
                <Ionicons
                  name="pencil-outline"
                  size={14}
                  color={Colors.accent}
                />
                <Text style={styles.editChipText}>Edit</Text>
              </Pressable>
            </View>
          )}
        </View>

        {/* Last Weight Used (kg) */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons
                name="barbell-outline"
                size={20}
                color={Colors.orange}
              />
              <Text style={styles.sectionTitle}>Last Weight Used</Text>
            </View>

            {weightDirty ? (
              <Pressable
                style={({ pressed }) => [
                  styles.saveNotesBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleSaveWeight}
              >
                <Ionicons name="checkmark" size={14} color={Colors.bg} />
                <Text style={styles.saveNotesBtnText}>Save Weight</Text>
              </Pressable>
            ) : (
              <View style={styles.savedPill}>
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={Colors.success}
                />
                <Text style={styles.savedText}>
                  {exercise.lastWeight ? `${exercise.lastWeight} kg` : 'Optional'}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.weightInputRow}>
            <View style={styles.weightFieldWrapper}>
              <TextInput
                style={styles.weightInput}
                value={currentWeight}
                onChangeText={handleWeightChange}
                onBlur={() => {
                  if (weightDirty) {
                    handleSaveWeight();
                  }
                }}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                keyboardType="decimal-pad"
                returnKeyType="done"
                onSubmitEditing={handleSaveWeight}
              />
              <View style={styles.unitBadge}>
                <Text style={styles.unitText}>kg</Text>
              </View>
            </View>

            {(currentWeight.length > 0 || exercise.lastWeight.length > 0) && (
              <Pressable
                style={({ pressed }) => [
                  styles.clearWeightBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleClearWeight}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={18}
                  color={Colors.textSecondary}
                />
              </Pressable>
            )}
          </View>
        </View>

        {/* Editable Text / Notes */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitleRow}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color={Colors.accent}
              />
              <Text style={styles.sectionTitle}>Notes & Instructions</Text>
            </View>

            {notesDirty ? (
              <Pressable
                style={({ pressed }) => [
                  styles.saveNotesBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleSaveNotes}
              >
                <Ionicons name="checkmark" size={14} color={Colors.bg} />
                <Text style={styles.saveNotesBtnText}>Save Text</Text>
              </Pressable>
            ) : (
              <View style={styles.savedPill}>
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={Colors.success}
                />
                <Text style={styles.savedText}>Saved</Text>
              </View>
            )}
          </View>

          <TextInput
            style={styles.notesInput}
            value={currentNotes}
            onChangeText={handleNotesChange}
            onBlur={() => {
              if (notesDirty) {
                handleSaveNotes();
              }
            }}
            placeholder="Write sets, reps, machine seat settings, weight targets, or form cues..."
            placeholderTextColor={Colors.textMuted}
            multiline
            textAlignVertical="top"
          />
        </View>

        {/* Phone Images Gallery */}
        <ImageGallerySection
          images={exercise.images}
          onAddImages={(uris) => addExerciseImages(day.id, exercise.id, uris)}
          onRemoveImage={(imageId) =>
            removeExerciseImage(day.id, exercise.id, imageId)
          }
        />

        {/* YouTube Video URL & Player */}
        <View
          onLayout={(e) => {
            youtubeYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <YouTubeSection
            youtubeUrls={exercise.youtubeUrls}
            onSaveUrls={(urls) =>
              updateExercise(day.id, exercise.id, { youtubeUrls: urls })
            }
            onInputFocus={() => scrollSectionIntoView(youtubeYRef.current)}
          />
        </View>

        {/* Instagram Videos Section */}
        <View
          onLayout={(e) => {
            instagramYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <InstagramSection
            instagramUrls={exercise.instagramUrls}
            onSaveUrls={(urls) =>
              updateExercise(day.id, exercise.id, { instagramUrls: urls })
            }
            onInputFocus={() => scrollSectionIntoView(instagramYRef.current)}
          />
        </View>

        {/* Delete Exercise */}
        <Pressable
          style={({ pressed }) => [
            styles.deleteExerciseBtn,
            pressed && styles.pressed,
          ]}
          onPress={handleDeleteExercise}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
          <Text style={styles.deleteExerciseText}>
            Delete Exercise from {day.name}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  notFoundContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  notFoundText: {
    color: Colors.text,
    fontSize: 16,
  },
  backBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backBtnText: {
    color: Colors.bg,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 42,
    gap: 16,
  },
  titleCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  dayChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  comboChip: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  exerciseTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 28,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  editChipText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  nameEditBox: {
    gap: 10,
  },
  nameInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.borderFocus,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  inlineActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  cancelBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 9,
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
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveBtnText: {
    color: Colors.bg,
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  saveNotesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accent,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  saveNotesBtnText: {
    color: Colors.bg,
    fontSize: 12,
    fontWeight: '700',
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  savedText: {
    color: Colors.success,
    fontSize: 12,
    fontWeight: '600',
  },
  notesInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 14,
    minHeight: 130,
    color: Colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  weightInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  weightFieldWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: 'hidden',
  },
  weightInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  unitBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderLeftWidth: 1,
    borderLeftColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unitText: {
    color: Colors.orange,
    fontSize: 15,
    fontWeight: '800',
  },
  clearWeightBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deleteExerciseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.25)',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 4,
  },
  deleteExerciseText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
