import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  GestureResponderHandlers,
  LayoutChangeEvent,
  PanResponder,
  Platform,
  Pressable,
  Vibration,
  View,
} from 'react-native';

interface ItemLayout {
  y: number;
  height: number;
}

interface ActiveDragSession {
  key: string;
  startIndex: number;
  anchorY: number;
  keysSnapshot: string[];
  slotSpan: number;
}

export interface DraggableItemRenderProps {
  index: number;
  displayIndex: number;
  isDragging: boolean;
}

interface DraggableSlotProps {
  isDragSessionActive: boolean;
  isDraggingThis: boolean;
  dragTranslateY: Animated.Value;
  shiftOffset: number;
  onLayout: (e: LayoutChangeEvent) => void;
  children: React.ReactNode;
}

function DraggableSlot({
  isDragSessionActive,
  isDraggingThis,
  dragTranslateY,
  shiftOffset,
  onLayout,
  children,
}: DraggableSlotProps) {
  const [shiftAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!isDragSessionActive || isDraggingThis) {
      shiftAnim.setValue(0);
      return;
    }

    Animated.spring(shiftAnim, {
      toValue: shiftOffset,
      useNativeDriver: true,
      friction: 8,
      tension: 90,
    }).start();
  }, [isDragSessionActive, isDraggingThis, shiftAnim, shiftOffset]);

  const animatedStyle = isDraggingThis
    ? {
        zIndex: 100,
        elevation: 10,
        transform: [{ translateY: dragTranslateY }, { scale: 1.03 }],
      }
    : {
        zIndex: 1,
        transform: [{ translateY: shiftAnim }],
      };

  return (
    <Animated.View style={animatedStyle} onLayout={onLayout}>
      {children}
    </Animated.View>
  );
}

interface DraggableReorderListProps<T> {
  items: T[];
  keyExtractor: (item: T) => string;
  gap?: number;
  dragDisabled?: boolean;
  isItemDragDisabled?: (item: T) => boolean;
  onItemPress?: (item: T) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDragActiveChange: (isDragging: boolean) => void;
  renderItem: (item: T, props: DraggableItemRenderProps) => React.ReactNode;
}

export function DraggableReorderList<T>({
  items,
  keyExtractor,
  gap = 12,
  dragDisabled = false,
  isItemDragDisabled,
  onItemPress,
  onReorder,
  onDragActiveChange,
  renderItem,
}: DraggableReorderListProps<T>) {
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{
    startIndex: number;
    hoverIndex: number;
    slotSpan: number;
  } | null>(null);

  const [dragTranslateY] = useState(() => new Animated.Value(0));
  const layoutsRef = useRef<Record<string, ItemLayout>>({});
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

  const finishDrag = useCallback(() => {
    const session = dragSessionRef.current;
    if (!session) return;

    const targetIdx = hoverIndexRef.current ?? session.startIndex;
    dragSessionRef.current = null;
    hoverIndexRef.current = null;
    panCapturedRef.current = false;

    dragTranslateY.setValue(0);
    setDraggingKey(null);
    setDragState(null);
    onDragActiveChangeRef.current(false);

    if (targetIdx !== session.startIndex) {
      onReorderRef.current(session.startIndex, targetIdx);
    }
  }, [dragTranslateY]);

  const updateDragPosition = useCallback(
    (pageY: number) => {
      const session = dragSessionRef.current;
      if (!session) return;

      const dy = pageY - session.anchorY;
      dragTranslateY.setValue(dy);

      const startLayout = layoutsRef.current[session.key];
      if (!startLayout) return;

      const draggedCenterY = startLayout.y + startLayout.height / 2 + dy;
      let nextHover = session.startIndex;

      session.keysSnapshot.forEach((key, idx) => {
        const layout = layoutsRef.current[key];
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
        setDragState({
          startIndex: session.startIndex,
          hoverIndex: nextHover,
          slotSpan: session.slotSpan,
        });
      }
    },
    [dragTranslateY]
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

  const startDrag = useCallback(
    (key: string, index: number, pageY: number) => {
      if (dragDisabled || items.length < 2) return;

      const layout = layoutsRef.current[key];
      const slotSpan = (layout?.height ?? 86) + gap;

      dragTranslateY.setValue(0);
      dragSessionRef.current = {
        key,
        startIndex: index,
        anchorY: pageY,
        keysSnapshot: items.map(keyExtractor),
        slotSpan,
      };
      hoverIndexRef.current = index;
      panCapturedRef.current = false;

      setDraggingKey(key);
      setDragState({
        startIndex: index,
        hoverIndex: index,
        slotSpan,
      });
      onDragActiveChangeRef.current(true);

      if (Platform.OS !== 'web') {
        try {
          Vibration.vibrate(25);
        } catch {
          // Ignore vibration errors on unsupported devices
        }
      }
    },
    [dragDisabled, dragTranslateY, gap, items, keyExtractor]
  );

  const handlePressOut = useCallback(() => {
    if (dragSessionRef.current && !panCapturedRef.current) {
      finishDrag();
    }
  }, [finishDrag]);

  const handleSlotLayout = useCallback((key: string, e: LayoutChangeEvent) => {
    if (!dragSessionRef.current) {
      layoutsRef.current[key] = {
        y: e.nativeEvent.layout.y,
        height: e.nativeEvent.layout.height,
      };
    }
  }, []);

  const isDragSessionActive = draggingKey !== null;

  return (
    <View style={{ gap }} {...panHandlers}>
      {items.map((item, index) => {
        const key = keyExtractor(item);
        const isDraggingThis = draggingKey === key;
        const itemDisabled = dragDisabled || Boolean(isItemDragDisabled?.(item));

        let shiftOffset = 0;
        if (dragState && !isDraggingThis) {
          const { startIndex, hoverIndex, slotSpan } = dragState;
          if (
            startIndex < hoverIndex &&
            index > startIndex &&
            index <= hoverIndex
          ) {
            shiftOffset = -slotSpan;
          } else if (
            startIndex > hoverIndex &&
            index >= hoverIndex &&
            index < startIndex
          ) {
            shiftOffset = slotSpan;
          }
        }

        const displayIndex =
          isDraggingThis && dragState ? dragState.hoverIndex : index;

        return (
          <DraggableSlot
            key={key}
            isDragSessionActive={isDragSessionActive}
            isDraggingThis={isDraggingThis}
            dragTranslateY={dragTranslateY}
            shiftOffset={shiftOffset}
            onLayout={(e) => handleSlotLayout(key, e)}
          >
            <Pressable
              delayLongPress={220}
              disabled={itemDisabled && !onItemPress}
              onLongPress={
                itemDisabled
                  ? undefined
                  : (e) => startDrag(key, index, e.nativeEvent.pageY)
              }
              onPressOut={handlePressOut}
              onPress={() => {
                if (!isDragSessionActive && !itemDisabled) {
                  onItemPress?.(item);
                }
              }}
            >
              {renderItem(item, {
                index,
                displayIndex,
                isDragging: isDraggingThis,
              })}
            </Pressable>
          </DraggableSlot>
        );
      })}
    </View>
  );
}
