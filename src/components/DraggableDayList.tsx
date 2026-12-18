import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  GestureResponderHandlers,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  Vibration,
  View,
} from 'react-native';
import { Colors } from '@/theme/colors';
import { DayId, WeeklySchedule } from '@/types/workout';

const CARD_GAP = 12;

interface ItemLayout {
  y: number;
  height: number;
}

interface ActiveDragSession {
  dayId: DayId;
  startIndex: number;
  anchorY: number;
  orderSnapshot: DayId[];
  slotSpan: number;
}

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

  const [draggingDayId, setDraggingDayId] = useState<DayId | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const [dragTranslateY] = useState(() => new Animated.Value(0));
  const [shiftAnims] = useState<Record<DayId, Animated.Value>>(() => ({
    day1: new Animated.Value(0),
    day2: new Animated.Value(0),
    day3: new Animated.Value(0),
    day4: new Animated.Value(0),
    day5: new Animated.Value(0),
    day6: new Animated.Value(0),
  }));

  const layoutsRef = useRef<Partial<Record<DayId, ItemLayout>>>({});
  const dragSessionRef = useRef<ActiveDragSession | null>(null);
  const hoverIndexRef = useRef<number | null>(null);
  const panCapturedRef = useRef(false);
  const [panHandlers, setPanHandlers] = useState<GestureResponderHandlers>({});

  const onReorderRef = useRef(onReorder);
  const onDragActiveChangeRef = useRef(onDragActiveChange);
  useEffect(() => {
    onReorderRef.current = onReorder;
    onDragActiveChangeRef.current = onDragActiveChange;
  }, [onReorder, onDragActiveChange]);

  const animateSiblingShifts = useCallback(
    (session: ActiveDragSession, nextHoverIndex: number) => {
      const { startIndex, orderSnapshot, slotSpan } = session;

      orderSnapshot.forEach((id, idx) => {
        if (idx === startIndex) return;
        let targetShift = 0;
        if (startIndex < nextHoverIndex && idx > startIndex && idx <= nextHoverIndex) {
          targetShift = -slotSpan;
        } else if (
          startIndex > nextHoverIndex &&
          idx >= nextHoverIndex &&
          idx < startIndex
        ) {
          targetShift = slotSpan;
        }

        Animated.spring(shiftAnims[id], {
          toValue: targetShift,
          useNativeDriver: true,
          friction: 8,
          tension: 90,
        }).start();
      });
    },
    [shiftAnims]
  );

  const resetAllTransforms = useCallback(() => {
    dragTranslateY.setValue(0);
    for (const id of Object.keys(shiftAnims) as DayId[]) {
      shiftAnims[id].setValue(0);
    }
  }, [dragTranslateY, shiftAnims]);

  const finishDrag = useCallback(() => {
    const session = dragSessionRef.current;
    if (!session) return;

    const targetIdx = hoverIndexRef.current ?? session.startIndex;
    dragSessionRef.current = null;
    hoverIndexRef.current = null;
    panCapturedRef.current = false;

    resetAllTransforms();
    setDraggingDayId(null);
    setHoverIndex(null);
    onDragActiveChangeRef.current(false);

    if (targetIdx !== session.startIndex) {
      onReorderRef.current(session.startIndex, targetIdx);
    }
  }, [resetAllTransforms]);

  const updateDragPosition = useCallback(
    (pageY: number) => {
      const session = dragSessionRef.current;
      if (!session) return;

      const dy = pageY - session.anchorY;
      dragTranslateY.setValue(dy);

      const startLayout = layoutsRef.current[session.dayId];
      if (!startLayout) return;

      const draggedCenterY = startLayout.y + startLayout.height / 2 + dy;
      let nextHover = session.startIndex;

      session.orderSnapshot.forEach((id, idx) => {
        const layout = layoutsRef.current[id];
        if (!layout) return;
        const centerY = layout.y + layout.height / 2;
        if (idx < session.startIndex && draggedCenterY < centerY) {
          nextHover = Math.min(nextHover, idx);
        } else if (idx > session.startIndex && draggedCenterY > centerY) {
          nextHover = Math.max(nextHover, idx);
        }
      });

      if (nextHover !== hoverIndexRef.current) {
        hoverIndexRef.current = nextHover;
        setHoverIndex(nextHover);
        animateSiblingShifts(session, nextHover);
      }
    },
    [animateSiblingShifts, dragTranslateY]
  );

  useEffect(() => {
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponderCapture: () => {
        if (dragSessionRef.current !== null) {
          panCapturedRef.current = true;
          return true;
        }
        return false;
      },
      onPanResponderGrant: () => {
        panCapturedRef.current = true;
      },
      onPanResponderMove: (evt) => {
        updateDragPosition(evt.nativeEvent.pageY);
      },
      onPanResponderRelease: () => {
        finishDrag();
      },
      onPanResponderTerminate: () => {
        finishDrag();
      },
    });
    setPanHandlers(responder.panHandlers);
  }, [finishDrag, updateDragPosition]);

  const startDrag = (dayId: DayId, index: number, pageY: number) => {
    if (editingDayId !== null) return;

    const layout = layoutsRef.current[dayId];
    const slotSpan = (layout?.height ?? 86) + CARD_GAP;

    resetAllTransforms();
    dragSessionRef.current = {
      dayId,
      startIndex: index,
      anchorY: pageY,
      orderSnapshot: [...dayOrder],
      slotSpan,
    };
    hoverIndexRef.current = index;
    panCapturedRef.current = false;

    setDraggingDayId(dayId);
    setHoverIndex(index);
    onDragActiveChange(true);

    if (Platform.OS !== 'web') {
      try {
        Vibration.vibrate(25);
      } catch {
        // Ignore vibration error on devices without vibrator
      }
    }
  };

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
    <View style={styles.daysList} {...panHandlers}>
      {dayOrder.map((dayId, index) => {
        const day = schedule[dayId];
        const isEditing = editingDayId === dayId;
        const isDraggingThis = draggingDayId === dayId;
        const totalMedia = day.exercises.reduce(
          (acc, ex) => acc + ex.images.length + (ex.youtubeUrl.trim() ? 1 : 0),
          0
        );

        const displaySlotNumber =
          isDraggingThis && hoverIndex !== null ? hoverIndex + 1 : index + 1;

        if (isEditing) {
          return (
            <View
              key={dayId}
              style={styles.editDayCard}
              onLayout={(e) => {
                layoutsRef.current[dayId] = {
                  y: e.nativeEvent.layout.y,
                  height: e.nativeEvent.layout.height,
                };
              }}
            >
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

        const animatedStyle = isDraggingThis
          ? {
              zIndex: 100,
              elevation: 10,
              transform: [{ translateY: dragTranslateY }, { scale: 1.03 }],
            }
          : {
              zIndex: 1,
              transform: [{ translateY: shiftAnims[dayId] }],
            };

        return (
          <Animated.View
            key={dayId}
            style={animatedStyle}
            onLayout={(e) => {
              if (!dragSessionRef.current) {
                layoutsRef.current[dayId] = {
                  y: e.nativeEvent.layout.y,
                  height: e.nativeEvent.layout.height,
                };
              }
            }}
          >
            <Pressable
              style={({ pressed }) => [
                styles.dayCard,
                isDraggingThis && styles.dayCardDragging,
                pressed && !isDraggingThis && styles.pressed,
              ]}
              delayLongPress={220}
              onLongPress={(e) =>
                startDrag(dayId, index, e.nativeEvent.pageY)
              }
              onPressOut={() => {
                if (dragSessionRef.current && !panCapturedRef.current) {
                  finishDrag();
                }
              }}
              onPress={() => {
                if (!dragSessionRef.current) {
                  onOpenDay(day.id);
                }
              }}
            >
              <View style={styles.dragHandle}>
                <Ionicons
                  name="reorder-two-outline"
                  size={20}
                  color={isDraggingThis ? Colors.accent : Colors.textMuted}
                />
              </View>

              <View
                style={[
                  styles.dayBadge,
                  { backgroundColor: `${day.accentColor}22` },
                ]}
              >
                <Text
                  style={[styles.dayBadgeText, { color: day.accentColor }]}
                >
                  {String(displaySlotNumber).padStart(2, '0')}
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
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  daysList: {
    gap: CARD_GAP,
  },
  dayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: 15,
    paddingRight: 14,
    paddingLeft: 10,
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
  dragHandle: {
    width: 22,
    alignItems: 'center',
    justifyContent: 'center',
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
