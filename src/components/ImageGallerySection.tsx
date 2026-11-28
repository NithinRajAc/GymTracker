import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ImageViewerModal } from '@/components/ImageViewerModal';
import { Colors } from '@/theme/colors';
import { ExerciseImage } from '@/types/workout';
import { confirmAction } from '@/utils/confirm';
import { persistPickedImageAsync } from '@/utils/imageStorage';

interface ImageGallerySectionProps {
  images: ExerciseImage[];
  onAddImages: (uris: string[]) => void;
  onRemoveImage: (imageId: string) => void;
}

export function ImageGallerySection({
  images,
  onAddImages,
  onRemoveImage,
}: ImageGallerySectionProps) {
  const [isPicking, setIsPicking] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const handlePickFromLibrary = async () => {
    try {
      setIsPicking(true);
      if (Platform.OS !== 'web') {
        const permission =
          await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Photo Access Needed',
            'Please allow photo library access in your device settings to add images from your phone.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        quality: 0.85,
      });

      if (!result.canceled && result.assets.length > 0) {
        const persistedUris = await Promise.all(
          result.assets.map((asset) => persistPickedImageAsync(asset.uri))
        );
        onAddImages(persistedUris);
      }
    } catch {
      Alert.alert('Error', 'Could not pick images from your phone.');
    } finally {
      setIsPicking(false);
    }
  };

  const handleTakePhoto = async () => {
    try {
      setIsPicking(true);
      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Camera Access Needed',
            'Please allow camera access in your device settings to take a photo.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });

      if (!result.canceled && result.assets.length > 0) {
        const persistedUri = await persistPickedImageAsync(result.assets[0].uri);
        onAddImages([persistedUri]);
      }
    } catch {
      Alert.alert('Error', 'Could not open camera.');
    } finally {
      setIsPicking(false);
    }
  };

  const handleDelete = (image: ExerciseImage) => {
    confirmAction(
      'Remove Photo',
      'Remove this photo from the exercise?',
      'Remove',
      () => {
        setViewerIndex(null);
        onRemoveImage(image.id);
      }
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="images-outline" size={20} color={Colors.blue} />
          <Text style={styles.sectionTitle}>Photos from Phone</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countText}>{images.length}</Text>
        </View>
      </View>

      <View style={styles.actionsRow}>
        <Pressable
          style={({ pressed }) => [
            styles.pickBtn,
            styles.pickBtnPrimary,
            pressed && styles.pressed,
          ]}
          onPress={handlePickFromLibrary}
          disabled={isPicking}
        >
          {isPicking ? (
            <ActivityIndicator size="small" color={Colors.bg} />
          ) : (
            <Ionicons name="folder-open-outline" size={18} color={Colors.bg} />
          )}
          <Text style={styles.pickBtnPrimaryText}>Add from Gallery</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.pickBtn,
            styles.pickBtnSecondary,
            pressed && styles.pressed,
          ]}
          onPress={handleTakePhoto}
          disabled={isPicking}
        >
          <Ionicons name="camera-outline" size={18} color={Colors.text} />
          <Text style={styles.pickBtnSecondaryText}>Camera</Text>
        </Pressable>
      </View>

      {images.length === 0 ? (
        <View style={styles.emptyBox}>
          <Ionicons name="image-outline" size={28} color={Colors.textMuted} />
          <Text style={styles.emptyText}>
            No photos yet. Add machine setup or form reference photos from your
            phone.
          </Text>
        </View>
      ) : (
        <View style={styles.grid}>
          {images.map((img, index) => (
            <View key={img.id} style={styles.thumbWrapper}>
              <Pressable
                style={styles.thumbPressable}
                onPress={() => setViewerIndex(index)}
              >
                <Image source={{ uri: img.uri }} style={styles.thumbImage} />
              </Pressable>
              <Pressable
                style={styles.removeBadge}
                onPress={() => handleDelete(img)}
                hitSlop={8}
              >
                <Ionicons name="close" size={14} color={Colors.text} />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <ImageViewerModal
        visible={viewerIndex !== null}
        images={images}
        initialIndex={viewerIndex ?? 0}
        onClose={() => setViewerIndex(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  countBadge: {
    backgroundColor: Colors.blueSoft,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  countText: {
    color: Colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
  },
  pickBtnPrimary: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  pickBtnPrimaryText: {
    color: Colors.bg,
    fontSize: 14,
    fontWeight: '700',
  },
  pickBtnSecondary: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickBtnSecondaryText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
  emptyBox: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  emptyText: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  thumbWrapper: {
    width: '48%',
    aspectRatio: 1.15,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  thumbPressable: {
    width: '100%',
    height: '100%',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  removeBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(11, 15, 23, 0.85)',
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
