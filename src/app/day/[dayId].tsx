import { Ionicons } from "@expo/vector-icons";
import { router, Stack, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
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
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DraggableReorderList } from "@/components/DraggableReorderList";
import { useWorkouts } from "@/context/WorkoutContext";
import { DAY_ORDER } from "@/data/sampleWorkouts";
import { useKeyboardHeight } from "@/hooks/useKeyboardHeight";
import { Colors } from "@/theme/colors";
import { DayId, Exercise } from "@/types/workout";
import { confirmAction } from "@/utils/confirm";

export default function DayDetailsScreen() {
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const params = useLocalSearchParams<{ dayId: string }>();
  const rawDayId = Array.isArray(params.dayId) ? params.dayId[0] : params.dayId;
  const isValidDay = DAY_ORDER.includes(rawDayId as DayId);
  const dayId = (isValidDay ? rawDayId : "day1") as DayId;

  const {
    schedule,
    updateDayName,
    updateDayCombination,
    addExercise,
    updateExercise,
    deleteExercise,
    reorderExercises,
  } = useWorkouts();
  const day = schedule[dayId];

  const [isDraggingExercise, setIsDraggingExercise] = useState(false);

  const [isEditingDayName, setIsEditingDayName] = useState(false);
  const [dayNameDraft, setDayNameDraft] = useState(day.name);

  const [isEditingCombo, setIsEditingCombo] = useState(false);
  const [comboDraft, setComboDraft] = useState(day.combination);

  const [isAddingExercise, setIsAddingExercise] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");

  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(
    null,
  );
  const [exerciseNameDraft, setExerciseNameDraft] = useState("");

  if (!isValidDay) {
    return (
      <View style={styles.errorContainer}>
        <Stack.Screen options={{ title: "Day Not Found" }} />
        <Text style={styles.errorText}>Workout day not found.</Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const handleSaveDayName = () => {
    const trimmed = dayNameDraft.trim();
    if (!trimmed) {
      Alert.alert("Name Required", "Day title cannot be empty.");
      return;
    }
    updateDayName(day.id, trimmed);
    setIsEditingDayName(false);
  };

  const handleSaveCombination = () => {
    updateDayCombination(day.id, comboDraft);
    setIsEditingCombo(false);
  };

  const handleAddExercise = () => {
    const trimmed = newExerciseName.trim();
    if (!trimmed) {
      Alert.alert(
        "Name Required",
        "Please enter an equipment or exercise name.",
      );
      return;
    }
    addExercise(day.id, trimmed);
    setNewExerciseName("");
    setIsAddingExercise(false);
  };

  const startEditingExerciseName = (exercise: Exercise) => {
    setEditingExerciseId(exercise.id);
    setExerciseNameDraft(exercise.name);
  };

  const saveExerciseName = (exerciseId: string) => {
    const trimmed = exerciseNameDraft.trim();
    if (!trimmed) {
      Alert.alert("Name Required", "Exercise name cannot be empty.");
      return;
    }
    updateExercise(day.id, exerciseId, { name: trimmed });
    setEditingExerciseId(null);
  };

  const handleDeleteExercise = (exercise: Exercise) => {
    confirmAction(
      "Delete Exercise",
      `Remove "${exercise.name}" from ${day.name}?`,
      "Delete",
      () => deleteExercise(day.id, exercise.id),
    );
  };

  const androidKeyboardPadding =
    Platform.OS === "android" && keyboardHeight > 0 ? keyboardHeight + 28 : 0;

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen options={{ title: day.name }} />
      <ScrollView
        scrollEnabled={!isDraggingExercise}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 56, androidKeyboardPadding) },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Day Title & Muscle Combination Header */}
        <View style={styles.heroCard}>
          {isEditingDayName ? (
            <View style={styles.comboEditBox}>
              <TextInput
                style={styles.comboInput}
                value={dayNameDraft}
                onChangeText={setDayNameDraft}
                placeholder="e.g. Day 1 or Chest Day"
                placeholderTextColor={Colors.textMuted}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSaveDayName}
              />
              <View style={styles.inlineActions}>
                <Pressable
                  style={({ pressed }) => [
                    styles.cancelBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    setDayNameDraft(day.name);
                    setIsEditingDayName(false);
                  }}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.saveBtn,
                    pressed && styles.pressed,
                  ]}
                  onPress={handleSaveDayName}
                >
                  <Ionicons name="checkmark" size={16} color={Colors.bg} />
                  <Text style={styles.saveBtnText}>Save</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.dayBadgeRow}>
              <View
                style={[
                  styles.dayPill,
                  { backgroundColor: `${day.accentColor}22` },
                ]}
              >
                <Text style={[styles.dayPillText, { color: day.accentColor }]}>
                  {day.shortName}
                </Text>
              </View>
              <Pressable
                style={styles.dayTitlePress}
                onPress={() => {
                  setDayNameDraft(day.name);
                  setIsEditingDayName(true);
                }}
              >
                <Text style={styles.dayTitle} numberOfLines={1}>
                  {day.name}
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.editPill,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  setDayNameDraft(day.name);
                  setIsEditingDayName(true);
                }}
              >
                <Ionicons
                  name="pencil-outline"
                  size={13}
                  color={Colors.accent}
                />
                <Text style={styles.editPillText}>Edit</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.comboBlock}>
            <View style={styles.comboLabelRow}>
              <Text style={styles.comboLabel}>WORKOUT COMBINATION</Text>
              {!isEditingCombo && (
                <Pressable
                  style={({ pressed }) => [
                    styles.editPill,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => {
                    setComboDraft(day.combination);
                    setIsEditingCombo(true);
                  }}
                >
                  <Ionicons
                    name="pencil-outline"
                    size={13}
                    color={Colors.accent}
                  />
                  <Text style={styles.editPillText}>Edit</Text>
                </Pressable>
              )}
            </View>

            {isEditingCombo ? (
              <View style={styles.comboEditBox}>
                <TextInput
                  style={styles.comboInput}
                  value={comboDraft}
                  onChangeText={setComboDraft}
                  placeholder="e.g. Chest and Triceps"
                  placeholderTextColor={Colors.textMuted}
                  autoFocus
                  returnKeyType="done"
                  onSubmitEditing={handleSaveCombination}
                />
                <View style={styles.inlineActions}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.cancelBtn,
                      pressed && styles.pressed,
                    ]}
                    onPress={() => {
                      setComboDraft(day.combination);
                      setIsEditingCombo(false);
                    }}
                  >
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    style={({ pressed }) => [
                      styles.saveBtn,
                      pressed && styles.pressed,
                    ]}
                    onPress={handleSaveCombination}
                  >
                    <Ionicons name="checkmark" size={16} color={Colors.bg} />
                    <Text style={styles.saveBtnText}>Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                onPress={() => {
                  setComboDraft(day.combination);
                  setIsEditingCombo(true);
                }}
              >
                <Text style={styles.comboTitle}>
                  {day.combination ||
                    "Tap to set combination (e.g. Chest and Triceps)"}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        {/* Equipment / Exercise List */}
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Text style={styles.sectionTitle}>Equipment & Exercises</Text>
            <View style={styles.countBadge}>
              <Text style={styles.countText}>{day.exercises.length}</Text>
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
            onPress={() => setIsAddingExercise((prev) => !prev)}
          >
            <Ionicons
              name={isAddingExercise ? "close" : "add"}
              size={18}
              color={Colors.bg}
            />
            <Text style={styles.addBtnText}>
              {isAddingExercise ? "Close" : "Add Exercise"}
            </Text>
          </Pressable>
        </View>

        {isAddingExercise && (
          <View style={styles.addCard}>
            <Text style={styles.addCardLabel}>
              New Equipment or Exercise Name
            </Text>
            <TextInput
              style={styles.input}
              value={newExerciseName}
              onChangeText={setNewExerciseName}
              placeholder="e.g. Cable Crossover / Smith Machine Squat"
              placeholderTextColor={Colors.textMuted}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleAddExercise}
            />
            <View style={styles.inlineActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  setNewExerciseName("");
                  setIsAddingExercise(false);
                }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.saveBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleAddExercise}
              >
                <Ionicons name="add" size={17} color={Colors.bg} />
                <Text style={styles.saveBtnText}>Add to {day.shortName}</Text>
              </Pressable>
            </View>
          </View>
        )}

        {day.exercises.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons
              name="barbell-outline"
              size={32}
              color={Colors.textMuted}
            />
            <Text style={styles.emptyTitle}>No exercises added yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap &ldquo;Add Exercise&rdquo; to add equipment or exercises for{" "}
              {day.name}.
            </Text>
          </View>
        ) : (
          <View style={styles.listSection}>
            {day.exercises.length > 1 && (
              <Text style={styles.reorderHint}>
                Hold &amp; drag any item to change order
              </Text>
            )}
            <DraggableReorderList
              items={day.exercises}
              keyExtractor={(ex) => ex.id}
              gap={12}
              dragDisabled={editingExerciseId !== null}
              isItemDragDisabled={(ex) => editingExerciseId === ex.id}
              onItemPress={(exercise) =>
                router.push(`/exercise/${day.id}/${exercise.id}`)
              }
              onReorder={(fromIndex, toIndex) =>
                reorderExercises(day.id, fromIndex, toIndex)
              }
              onDragActiveChange={setIsDraggingExercise}
              renderItem={(exercise, { displayIndex, isDragging }) => {
                const isRenaming = editingExerciseId === exercise.id;
                const photoCount = exercise.images.length;
                const videoCount = exercise.youtubeUrls.length;
                const instagramCount = exercise.instagramUrls.length;
                const hasWeight = exercise.lastWeight.trim().length > 0;

                if (isRenaming) {
                  return (
                    <View style={styles.renameCard}>
                      <TextInput
                        style={styles.input}
                        value={exerciseNameDraft}
                        onChangeText={setExerciseNameDraft}
                        placeholder="Exercise or equipment name"
                        placeholderTextColor={Colors.textMuted}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={() => saveExerciseName(exercise.id)}
                      />
                      <View style={styles.inlineActions}>
                        <Pressable
                          style={styles.cancelBtn}
                          onPress={() => setEditingExerciseId(null)}
                        >
                          <Text style={styles.cancelBtnText}>Cancel</Text>
                        </Pressable>
                        <Pressable
                          style={styles.saveBtn}
                          onPress={() => saveExerciseName(exercise.id)}
                        >
                          <Ionicons
                            name="checkmark"
                            size={16}
                            color={Colors.bg}
                          />
                          <Text style={styles.saveBtnText}>Save</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                }

                return (
                  <View
                    style={[
                      styles.exerciseCard,
                      isDragging && styles.exerciseCardDragging,
                    ]}
                  >
                    <View style={styles.exerciseMainPress}>
                      <View style={styles.indexCircle}>
                        <Text style={styles.indexText}>{displayIndex + 1}</Text>
                      </View>

                      <View style={styles.exerciseInfo}>
                        <View style={styles.exerciseNameRow}>
                          <Text style={styles.exerciseName}>
                            {exercise.name}
                          </Text>
                          {hasWeight && (
                            <View style={styles.weightPill}>
                              <Text style={styles.weightPillText}>
                                {exercise.lastWeight.trim()} kg
                              </Text>
                            </View>
                          )}
                        </View>
                        {exercise.notes.trim().length > 0 && (
                          <Text style={styles.exerciseNotes} numberOfLines={1}>
                            {exercise.notes.replace(/\n+/g, " • ")}
                          </Text>
                        )}
                        {(photoCount > 0 ||
                          videoCount > 0 ||
                          instagramCount > 0) && (
                          <View style={styles.mediaBadges}>
                            {photoCount > 0 && (
                              <View style={styles.mediaBadge}>
                                <Ionicons
                                  name="image-outline"
                                  size={12}
                                  color={Colors.blue}
                                />
                                <Text style={styles.mediaBadgeBlue}>
                                  {photoCount}{" "}
                                  {photoCount === 1 ? "photo" : "photos"}
                                </Text>
                              </View>
                            )}
                            {videoCount > 0 && (
                              <View style={styles.mediaBadge}>
                                <Ionicons
                                  name="logo-youtube"
                                  size={12}
                                  color={Colors.youtube}
                                />
                                <Text style={styles.mediaBadgeRed}>
                                  {videoCount === 1
                                    ? "YouTube"
                                    : `${videoCount} videos`}
                                </Text>
                              </View>
                            )}
                            {instagramCount > 0 && (
                              <View style={styles.mediaBadge}>
                                <Ionicons
                                  name="logo-instagram"
                                  size={12}
                                  color={Colors.instagram}
                                />
                                <Text style={styles.mediaBadgeInstagram}>
                                  {instagramCount === 1
                                    ? "Instagram"
                                    : `${instagramCount} reels`}
                                </Text>
                              </View>
                            )}
                          </View>
                        )}
                      </View>

                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={Colors.textMuted}
                      />
                    </View>

                    <View style={styles.cardFooterActions}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.footerIconBtn,
                          pressed && styles.pressed,
                        ]}
                        onPress={(e) => {
                          e.stopPropagation?.();
                          startEditingExerciseName(exercise);
                        }}
                      >
                        <Ionicons
                          name="pencil-outline"
                          size={14}
                          color={Colors.textSecondary}
                        />
                        <Text style={styles.footerIconText}>Rename</Text>
                      </Pressable>

                      <View style={styles.footerDivider} />

                      <Pressable
                        style={({ pressed }) => [
                          styles.footerIconBtn,
                          pressed && styles.pressed,
                        ]}
                        onPress={(e) => {
                          e.stopPropagation?.();
                          handleDeleteExercise(exercise);
                        }}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={14}
                          color={Colors.danger}
                        />
                        <Text style={styles.footerDeleteText}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              }}
            />
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 16,
  },
  errorText: {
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
    fontWeight: "700",
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 36,
    gap: 18,
  },
  heroCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 18,
    gap: 14,
  },
  dayBadgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dayPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  dayPillText: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  dayTitlePress: {
    flex: 1,
  },
  dayTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: Colors.text,
  },
  comboBlock: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
    gap: 8,
  },
  comboLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  comboLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: Colors.textMuted,
    letterSpacing: 0.9,
  },
  editPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  editPillText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: "700",
  },
  comboTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: Colors.accent,
  },
  comboEditBox: {
    gap: 10,
  },
  comboInput: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.borderFocus,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.text,
    fontSize: 16,
    fontWeight: "600",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: Colors.text,
  },
  countBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  addBtnText: {
    color: Colors.bg,
    fontSize: 13,
    fontWeight: "700",
  },
  addCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.accent,
    padding: 14,
    gap: 10,
  },
  addCardLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: Colors.text,
    fontSize: 15,
  },
  inlineActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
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
    fontWeight: "600",
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  saveBtnText: {
    color: Colors.bg,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyBox: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.border,
    padding: 28,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  emptySubtitle: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  listSection: {
    gap: 10,
  },
  reorderHint: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: -4,
  },
  renameCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.borderFocus,
    padding: 14,
    gap: 10,
  },
  exerciseCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
  },
  exerciseCardDragging: {
    borderColor: Colors.accent,
    backgroundColor: Colors.surfaceElevated,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  exerciseMainPress: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
  },
  indexCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  indexText: {
    color: Colors.textSecondary,
    fontWeight: "700",
    fontSize: 14,
  },
  exerciseInfo: {
    flex: 1,
    gap: 4,
  },
  exerciseNameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  exerciseName: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
  },
  weightPill: {
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: "rgba(163, 230, 53, 0.35)",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  weightPillText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: "800",
  },
  exerciseNotes: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  mediaBadges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 2,
  },
  mediaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  mediaBadgeBlue: {
    color: Colors.blue,
    fontSize: 11,
    fontWeight: "600",
  },
  mediaBadgeRed: {
    color: Colors.youtube,
    fontSize: 11,
    fontWeight: "600",
  },
  mediaBadgeInstagram: {
    color: Colors.instagram,
    fontSize: 11,
    fontWeight: "600",
  },
  cardFooterActions: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.surfaceInput,
  },
  footerIconBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
  },
  footerIconText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  footerDeleteText: {
    color: Colors.danger,
    fontSize: 12,
    fontWeight: "600",
  },
  footerDivider: {
    width: 1,
    backgroundColor: Colors.border,
  },
  pressed: {
    opacity: 0.78,
  },
});
