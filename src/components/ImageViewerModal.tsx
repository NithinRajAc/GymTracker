import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  FlatList,
  GestureResponderHandlers,
  Image,
  Modal,
  NativeScrollEvent,
  NativeSyntheticEvent,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '@/theme/colors';
import { ExerciseImage } from '@/types/workout';

interface ZoomControlHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
}

interface ZoomableSlideProps {
  uri: string;
  width: number;
  height: number;
  isActive: boolean;
  onZoomChange: (isZoomed: boolean) => void;
  zoomControlRef: React.MutableRefObject<ZoomControlHandle | null>;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function getTouchDistance(
  touches: readonly { pageX: number; pageY: number }[]
): number {
  if (touches.length < 2) return 0;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

function ZoomableSlide({
  uri,
  width,
  height,
  isActive,
  onZoomChange,
  zoomControlRef,
}: ZoomableSlideProps) {
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [translateXAnim] = useState(() => new Animated.Value(0));
  const [translateYAnim] = useState(() => new Animated.Value(0));

  const scaleRef = useRef(1);
  const translateRef = useRef({ x: 0, y: 0 });
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef({ x: 0, y: 0 });
  const lastTapTimeRef = useRef(0);

  const clampTranslation = useCallback(
    (x: number, y: number, scale: number) => {
      if (scale <= 1) return { x: 0, y: 0 };
      const maxX = ((scale - 1) * width) / 2;
      const maxY = ((scale - 1) * height) / 2;
      return {
        x: clamp(x, -maxX, maxX),
        y: clamp(y, -maxY, maxY),
      };
    },
    [height, width]
  );

  const applyTransform = useCallback(
    (nextScale: number, nextX: number, nextY: number, animated: boolean) => {
      const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
      const clampedPos = clampTranslation(nextX, nextY, clampedScale);

      scaleRef.current = clampedScale;
      translateRef.current = clampedPos;
      onZoomChange(clampedScale > 1.02);

      if (animated) {
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: clampedScale,
            useNativeDriver: true,
            friction: 7,
            tension: 80,
          }),
          Animated.spring(translateXAnim, {
            toValue: clampedPos.x,
            useNativeDriver: true,
            friction: 7,
            tension: 80,
          }),
          Animated.spring(translateYAnim, {
            toValue: clampedPos.y,
            useNativeDriver: true,
            friction: 7,
            tension: 80,
          }),
        ]).start();
      } else {
        scaleAnim.setValue(clampedScale);
        translateXAnim.setValue(clampedPos.x);
        translateYAnim.setValue(clampedPos.y);
      }
    },
    [clampTranslation, onZoomChange, scaleAnim, translateXAnim, translateYAnim]
  );

  const applyTransformRef = useRef(applyTransform);
  useEffect(() => {
    applyTransformRef.current = applyTransform;
  }, [applyTransform]);

  useEffect(() => {
    if (!isActive) return;

    zoomControlRef.current = {
      zoomIn: () => {
        applyTransformRef.current(
          scaleRef.current + 0.75,
          translateRef.current.x,
          translateRef.current.y,
          true
        );
      },
      zoomOut: () => {
        const next = scaleRef.current - 0.75;
        if (next <= 1.05) {
          applyTransformRef.current(1, 0, 0, true);
        } else {
          applyTransformRef.current(
            next,
            translateRef.current.x,
            translateRef.current.y,
            true
          );
        }
      },
      resetZoom: () => {
        applyTransformRef.current(1, 0, 0, true);
      },
    };
  }, [isActive, zoomControlRef]);

  const [panHandlers, setPanHandlers] = useState<GestureResponderHandlers>({});

  useEffect(() => {
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: (evt) =>
        evt.nativeEvent.touches.length >= 2 || scaleRef.current > 1.02,
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        if (evt.nativeEvent.touches.length >= 2) return true;
        if (
          scaleRef.current > 1.02 &&
          (Math.abs(gestureState.dx) > 2 || Math.abs(gestureState.dy) > 2)
        ) {
          return true;
        }
        return false;
      },
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          pinchStartDistanceRef.current = getTouchDistance(touches);
          pinchStartScaleRef.current = scaleRef.current;
        } else {
          pinchStartDistanceRef.current = null;
          panStartRef.current = { ...translateRef.current };
        }
      },
      onPanResponderMove: (evt, gestureState) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          const dist = getTouchDistance(touches);
          if (pinchStartDistanceRef.current === null && dist > 0) {
            pinchStartDistanceRef.current = dist;
            pinchStartScaleRef.current = scaleRef.current;
            return;
          }
          if (pinchStartDistanceRef.current && dist > 0) {
            const ratio = dist / pinchStartDistanceRef.current;
            const nextScale = pinchStartScaleRef.current * ratio;
            applyTransformRef.current(
              nextScale,
              translateRef.current.x,
              translateRef.current.y,
              false
            );
          }
        } else if (scaleRef.current > 1.02) {
          const nextX = panStartRef.current.x + gestureState.dx;
          const nextY = panStartRef.current.y + gestureState.dy;
          applyTransformRef.current(scaleRef.current, nextX, nextY, false);
        }
      },
      onPanResponderRelease: () => {
        pinchStartDistanceRef.current = null;
        if (scaleRef.current <= 1.05) {
          applyTransformRef.current(1, 0, 0, true);
        }
      },
      onPanResponderTerminate: () => {
        pinchStartDistanceRef.current = null;
      },
    });
    setPanHandlers(responder.panHandlers);
  }, []);

  const handleTap = () => {
    const now = Date.now();
    if (now - lastTapTimeRef.current < 280) {
      if (scaleRef.current > 1.05) {
        applyTransform(1, 0, 0, true);
      } else {
        applyTransform(2.5, 0, 0, true);
      }
      lastTapTimeRef.current = 0;
    } else {
      lastTapTimeRef.current = now;
    }
  };

  return (
    <View
      style={[styles.slide, { width, height }]}
      {...panHandlers}
    >
      <Pressable style={styles.slidePress} onPress={handleTap}>
        <Animated.View
          style={[
            styles.imageWrapper,
            {
              width,
              height,
              transform: [
                { translateX: translateXAnim },
                { translateY: translateYAnim },
                { scale: scaleAnim },
              ],
            },
          ]}
        >
          <Image
            source={{ uri }}
            style={styles.fullImage}
            resizeMode="contain"
          />
        </Animated.View>
      </Pressable>
    </View>
  );
}

interface ImageViewerModalProps {
  visible: boolean;
  images: ExerciseImage[];
  initialIndex: number;
  onClose: () => void;
}

function ImageViewerContent({
  images,
  initialIndex,
  topInset,
  bottomInset,
  onClose,
}: Omit<ImageViewerModalProps, 'visible'> & {
  topInset: number;
  bottomInset: number;
}) {
  const { width, height } = useWindowDimensions();
  const safeInitialIndex = Math.min(
    Math.max(initialIndex, 0),
    Math.max(images.length - 1, 0)
  );
  const [currentIndex, setCurrentIndex] = useState(safeInitialIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const [stageHeight, setStageHeight] = useState(Math.max(height - 120, 300));
  const flatListRef = useRef<FlatList<ExerciseImage> | null>(null);
  const activeZoomControlRef = useRef<ZoomControlHandle | null>(null);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = e.nativeEvent.contentOffset.x;
    const nextIdx = Math.round(offsetX / Math.max(width, 1));
    if (nextIdx !== currentIndex && nextIdx >= 0 && nextIdx < images.length) {
      setCurrentIndex(nextIdx);
      setIsZoomed(false);
    }
  };

  const goToIndex = (nextIdx: number) => {
    if (nextIdx < 0 || nextIdx >= images.length) return;
    activeZoomControlRef.current?.resetZoom();
    setIsZoomed(false);
    setCurrentIndex(nextIdx);
    flatListRef.current?.scrollToIndex({ index: nextIdx, animated: true });
  };

  return (
    <View
      style={[
        styles.modalContainer,
        { paddingTop: topInset, paddingBottom: bottomInset },
      ]}
    >
      {/* Compact Top Bar Above Image */}
      <View style={styles.topBar}>
        <View style={styles.counterPill}>
          <Text style={styles.counterText}>
            {currentIndex + 1} / {images.length}
          </Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.closeBtn,
            pressed && styles.pressed,
          ]}
          onPress={onClose}
          hitSlop={10}
        >
          <Ionicons name="close" size={22} color={Colors.text} />
          <Text style={styles.closeText}>Close</Text>
        </Pressable>
      </View>

      {/* Maximum-Space Swipe & Zoom Stage */}
      <View
        style={styles.stage}
        onLayout={(e) => {
          const nextH = e.nativeEvent.layout.height;
          if (nextH > 0) {
            setStageHeight(nextH);
          }
        }}
      >
        <FlatList
          ref={flatListRef}
          data={images}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          scrollEnabled={!isZoomed && images.length > 1}
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={safeInitialIndex}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          onMomentumScrollEnd={handleScrollEnd}
          renderItem={({ item, index }) => (
            <ZoomableSlide
              uri={item.uri}
              width={width}
              height={stageHeight}
              isActive={index === currentIndex}
              onZoomChange={(zoomed) => {
                if (index === currentIndex) {
                  setIsZoomed(zoomed);
                }
              }}
              zoomControlRef={activeZoomControlRef}
            />
          )}
        />
      </View>

      {/* Subtle Bottom Controls: Prev / Zoom / Next */}
      <View style={styles.bottomBar}>
        {images.length > 1 ? (
          <Pressable
            style={({ pressed }) => [
              styles.navBtn,
              currentIndex === 0 && styles.navBtnDisabled,
              pressed && styles.pressed,
            ]}
            onPress={() => goToIndex(currentIndex - 1)}
            disabled={currentIndex === 0}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.text} />
          </Pressable>
        ) : (
          <View style={styles.navPlaceholder} />
        )}

        <View style={styles.zoomBar}>
          <Pressable
            style={({ pressed }) => [
              styles.zoomBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => activeZoomControlRef.current?.zoomOut()}
          >
            <Ionicons name="remove" size={18} color={Colors.text} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.zoomResetBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => activeZoomControlRef.current?.resetZoom()}
          >
            <Ionicons
              name="search-outline"
              size={14}
              color={isZoomed ? Colors.accent : Colors.textSecondary}
            />
            <Text
              style={[
                styles.zoomResetText,
                isZoomed && styles.zoomResetTextActive,
              ]}
            >
              {isZoomed ? 'Reset' : 'Zoom'}
            </Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.zoomBtn,
              pressed && styles.pressed,
            ]}
            onPress={() => activeZoomControlRef.current?.zoomIn()}
          >
            <Ionicons name="add" size={18} color={Colors.text} />
          </Pressable>
        </View>

        {images.length > 1 ? (
          <Pressable
            style={({ pressed }) => [
              styles.navBtn,
              currentIndex === images.length - 1 && styles.navBtnDisabled,
              pressed && styles.pressed,
            ]}
            onPress={() => goToIndex(currentIndex + 1)}
            disabled={currentIndex === images.length - 1}
          >
            <Ionicons name="chevron-forward" size={20} color={Colors.text} />
          </Pressable>
        ) : (
          <View style={styles.navPlaceholder} />
        )}
      </View>
    </View>
  );
}

export function ImageViewerModal({
  visible,
  images,
  initialIndex,
  onClose,
}: ImageViewerModalProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={onClose}
    >
      {visible && images.length > 0 ? (
        <ImageViewerContent
          images={images}
          initialIndex={initialIndex}
          topInset={insets.top}
          bottomInset={insets.bottom}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  counterPill: {
    backgroundColor: 'rgba(28, 37, 52, 0.9)',
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  counterText: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(28, 37, 52, 0.9)',
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
  },
  closeText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  stage: {
    flex: 1,
  },
  slide: {
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slidePress: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  imageWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  navBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(28, 37, 52, 0.9)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.3,
  },
  navPlaceholder: {
    width: 40,
  },
  zoomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(28, 37, 52, 0.9)',
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 999,
    paddingHorizontal: 4,
    paddingVertical: 3,
    gap: 2,
  },
  zoomBtn: {
    width: 34,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomResetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 32,
  },
  zoomResetText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  zoomResetTextActive: {
    color: Colors.accent,
  },
  pressed: {
    opacity: 0.75,
  },
});
