import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DraggableReorderList } from '@/components/DraggableReorderList';
import { Colors } from '@/theme/colors';
import { DayId, WeeklySchedule } from '@/types/workout';

interface DraggableDayListProps {
  dayOrder: DayId[];
  schedule: WeeklySchedule;
  onOpenDay: (dayId: DayId) => void;
  onRenameDay: (dayId: DayId, name: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDragActiveChange: (isDragging: boolean) => void;
}

export function DraggableDayList({
  dayOrder,
  schedule,
  onOpenDay,
  onRenameDay,
  onReorder,
  onDragActiveChange,
}: DraggableDayListProps) {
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
    onRenameDay(dayId, trimmed);
    setEditingDayId(null);
  };

  return (
    <DraggableReorderList
      items={dayOrder}
      keyExtractor={(dayId) => dayId}
      gap={12}
      dragDisabled={editingDayId !== null}
      isItemDragDisabled={(dayId) => editingDayId === dayId}
      onItemPress={onOpenDay}
      onReorder={onReorder}
      onDragActiveChange={onDragActiveChange}
      renderItem={(dayId, { index, displayIndex, isDragging }) => {
        const day = schedule[dayId];
        const isEditing = editingDayId === dayId;
        const totalMedia = day.exercises.reduce(
          (acc, ex) =>
            acc +
            ex.images.length +
            ex.youtubeUrls.length +
            ex.instagramUrls.length,
          0
        );

        if (isEditing) {
          return (
            <View style={styles.editDayCard}>
              <Text style={styles.editDayLabel}>
                Rename Position {String(index + 1).padStart(2, '0')} Title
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
                    pressed && styles.pressed,
                  ]}
                  onPress={() => setEditingDayId(null)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={({ pressed }) => [
                    styles.saveBtn,
                    pressed && styles.pressed,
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
          <View
            style={[
              styles.dayCard,
              isDragging && styles.dayCardDragging,
            ]}
          >
            <View
              style={[
                styles.dayBadge,
                { backgroundColor: `${day.accentColor}22` },
              ]}
            >
              <Text style={[styles.dayBadgeText, { color: day.accentColor }]}>
                {String(displayIndex + 1).padStart(2, '0')}
              </Text>
            </View>

            <View style={styles.dayContent}>
              <Text style={styles.dayName} numberOfLines={1}>
                {day.name}
              </Text>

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
                    <Text style={styles.metaText}>{totalMedia} media</Text>
                  </View>
                )}
              </View>
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.editDayIconBtn,
                pressed && styles.pressed,
              ]}
              onPress={(e) => {
                e.stopPropagation?.();
                handleStartEditDayName(dayId, day.name);
              }}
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
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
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
  dayCardDragging: {
    borderColor: Colors.accent,
    backgroundColor: Colors.surfaceElevated,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
  },
  pressed: {
    opacity: 0.78,
  },
  dayBadge: {
    width: 48,
    height: 48,
    borderRadius: 13,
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
  dayName: {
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
});
