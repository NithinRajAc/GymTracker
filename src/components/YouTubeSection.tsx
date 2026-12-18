import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { Colors } from '@/theme/colors';
import { confirmAction } from '@/utils/confirm';
import {
  extractYouTubeId,
  getYouTubeEmbedHtml,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  YOUTUBE_EMBED_ORIGIN,
} from '@/utils/youtube';

interface YouTubeSectionProps {
  youtubeUrls: string[];
  onSaveUrls: (urls: string[]) => void;
  onInputFocus?: () => void;
}

export function YouTubeSection({
  youtubeUrls,
  onSaveUrls,
  onInputFocus,
}: YouTubeSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newUrlDraft, setNewUrlDraft] = useState('');

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const [playingIndexes, setPlayingIndexes] = useState<Record<number, boolean>>(
    {}
  );

  const showAddForm = isAdding || youtubeUrls.length === 0;
  const newDraftVideoId = extractYouTubeId(newUrlDraft);
  const hasNewDraft = newUrlDraft.trim().length > 0;
  const isNewDraftInvalid = hasNewDraft && !newDraftVideoId;

  const editDraftVideoId = extractYouTubeId(editDraft);
  const hasEditDraft = editDraft.trim().length > 0;
  const isEditDraftInvalid = hasEditDraft && !editDraftVideoId;

  const handleAddVideo = () => {
    const trimmed = newUrlDraft.trim();
    if (!trimmed) {
      Alert.alert(
        'URL Required',
        'Please paste a YouTube video link before adding.'
      );
      return;
    }

    const id = extractYouTubeId(trimmed);
    if (!id) {
      Alert.alert(
        'Invalid YouTube URL',
        'Please paste a valid YouTube link (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...).'
      );
      return;
    }

    onSaveUrls([...youtubeUrls, trimmed]);
    setNewUrlDraft('');
    setIsAdding(false);
  };

  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditDraft(youtubeUrls[index] ?? '');
  };

  const handleSaveEdit = (index: number) => {
    const trimmed = editDraft.trim();
    if (!trimmed) {
      Alert.alert('URL Required', 'YouTube URL cannot be empty.');
      return;
    }

    const id = extractYouTubeId(trimmed);
    if (!id) {
      Alert.alert(
        'Invalid YouTube URL',
        'Please paste a valid YouTube link (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...).'
      );
      return;
    }

    const next = youtubeUrls.map((url, idx) => (idx === index ? trimmed : url));
    onSaveUrls(next);
    setEditingIndex(null);
    setEditDraft('');
    setPlayingIndexes((prev) => ({ ...prev, [index]: false }));
  };

  const handleRemoveVideo = (index: number) => {
    confirmAction(
      'Remove Video',
      `Remove video ${index + 1} from this exercise?`,
      'Remove',
      () => {
        const next = youtubeUrls.filter((_, idx) => idx !== index);
        onSaveUrls(next);
        setEditingIndex(null);
        setEditDraft('');
        setPlayingIndexes({});
      }
    );
  };

  const handleOpenExternal = async (url: string, videoId: string | null) => {
    const target = videoId ? getYouTubeWatchUrl(videoId) : url.trim();
    if (!target) return;

    try {
      await Linking.openURL(target);
    } catch {
      Alert.alert('Error', 'Unable to open YouTube link.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="logo-youtube" size={20} color={Colors.youtube} />
          <Text style={styles.sectionTitle}>YouTube Videos</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{youtubeUrls.length}</Text>
          </View>
        </View>

        {youtubeUrls.length > 0 && (
          <Pressable
            style={({ pressed }) => [styles.addChip, pressed && styles.pressed]}
            onPress={() => setIsAdding((prev) => !prev)}
          >
            <Ionicons
              name={isAdding ? 'close' : 'add'}
              size={15}
              color={Colors.bg}
            />
            <Text style={styles.addChipText}>
              {isAdding ? 'Close' : 'Add Video'}
            </Text>
          </Pressable>
        )}
      </View>

      {showAddForm && (
        <View style={styles.editorBox}>
          <Text style={styles.inputLabel}>
            Paste a YouTube tutorial or form-check URL
          </Text>
          <TextInput
            style={[
              styles.input,
              isNewDraftInvalid && styles.inputError,
              newDraftVideoId && styles.inputValid,
            ]}
            value={newUrlDraft}
            onChangeText={setNewUrlDraft}
            onFocus={onInputFocus}
            placeholder="https://www.youtube.com/watch?v=..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="done"
            onSubmitEditing={handleAddVideo}
          />

          {isNewDraftInvalid && (
            <Text style={styles.errorHint}>
              Unrecognized YouTube URL format. Check the link and try again.
            </Text>
          )}
          {newDraftVideoId && (
            <Text style={styles.validHint}>
              YouTube video detected ({newDraftVideoId})
            </Text>
          )}

          <View style={styles.editorActions}>
            {youtubeUrls.length > 0 && (
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  setNewUrlDraft('');
                  setIsAdding(false);
                }}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                isNewDraftInvalid && styles.saveBtnDisabled,
                pressed && styles.pressed,
              ]}
              onPress={handleAddVideo}
            >
              <Ionicons name="add" size={16} color={Colors.bg} />
              <Text style={styles.saveBtnText}>Add Video</Text>
            </Pressable>
          </View>
        </View>
      )}

      {youtubeUrls.length > 0 && (
        <View style={styles.videosList}>
          {youtubeUrls.map((url, index) => {
            const videoId = extractYouTubeId(url);
            const isEditingThis = editingIndex === index;
            const isPlaying = Boolean(playingIndexes[index]);

            return (
              <View key={`${url}-${index}`} style={styles.videoCard}>
                {isEditingThis ? (
                  <View style={styles.editorBox}>
                    <Text style={styles.inputLabel}>
                      Edit Video {index + 1} URL
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        isEditDraftInvalid && styles.inputError,
                        editDraftVideoId && styles.inputValid,
                      ]}
                      value={editDraft}
                      onChangeText={setEditDraft}
                      onFocus={onInputFocus}
                      placeholder="https://www.youtube.com/watch?v=..."
                      placeholderTextColor={Colors.textMuted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      keyboardType="url"
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={() => handleSaveEdit(index)}
                    />
                    {isEditDraftInvalid && (
                      <Text style={styles.errorHint}>
                        Unrecognized YouTube URL format.
                      </Text>
                    )}
                    <View style={styles.editorActions}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.secondaryBtn,
                          pressed && styles.pressed,
                        ]}
                        onPress={() => {
                          setEditingIndex(null);
                          setEditDraft('');
                        }}
                      >
                        <Text style={styles.secondaryBtnText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [
                          styles.saveBtn,
                          isEditDraftInvalid && styles.saveBtnDisabled,
                          pressed && styles.pressed,
                        ]}
                        onPress={() => handleSaveEdit(index)}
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
                ) : (
                  <>
                    {videoId && (
                      <View style={styles.playerContainer}>
                        {isPlaying ? (
                          Platform.OS === 'web' ? (
                            <iframe
                              src={getYouTubeEmbedUrl(videoId)}
                              style={{
                                width: '100%',
                                height: '100%',
                                border: 0,
                              }}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              title={`Exercise YouTube video ${index + 1}`}
                            />
                          ) : (
                            <WebView
                              source={{
                                html: getYouTubeEmbedHtml(videoId),
                                baseUrl: YOUTUBE_EMBED_ORIGIN,
                              }}
                              style={styles.webview}
                              originWhitelist={['*']}
                              javaScriptEnabled
                              domStorageEnabled
                              allowsFullscreenVideo
                              allowsInlineMediaPlayback
                              mediaPlaybackRequiresUserAction={false}
                              setSupportMultipleWindows={false}
                            />
                          )
                        ) : (
                          <Pressable
                            style={styles.thumbnailWrapper}
                            onPress={() =>
                              setPlayingIndexes((prev) => ({
                                ...prev,
                                [index]: true,
                              }))
                            }
                          >
                            <Image
                              source={{ uri: getYouTubeThumbnailUrl(videoId) }}
                              style={styles.thumbnail}
                              resizeMode="cover"
                            />
                            <View style={styles.playOverlay}>
                              <View style={styles.playCircle}>
                                <Ionicons
                                  name="play"
                                  size={26}
                                  color={Colors.text}
                                />
                              </View>
                              <Text style={styles.playLabel}>
                                Tap to play video {index + 1}
                              </Text>
                            </View>
                          </Pressable>
                        )}
                      </View>
                    )}

                    <View style={styles.videoFooter}>
                      <Text style={styles.urlPreview} numberOfLines={1}>
                        {url}
                      </Text>

                      <View style={styles.videoFooterActions}>
                        <Pressable
                          style={({ pressed }) => [
                            styles.smallBtn,
                            pressed && styles.pressed,
                          ]}
                          onPress={() => handleStartEdit(index)}
                        >
                          <Ionicons
                            name="pencil-outline"
                            size={14}
                            color={Colors.accent}
                          />
                          <Text style={styles.editText}>Edit</Text>
                        </Pressable>

                        <Pressable
                          style={({ pressed }) => [
                            styles.smallBtn,
                            pressed && styles.pressed,
                          ]}
                          onPress={() => handleOpenExternal(url, videoId)}
                        >
                          <Ionicons
                            name="open-outline"
                            size={14}
                            color={Colors.text}
                          />
                          <Text style={styles.openText}>YouTube</Text>
                        </Pressable>

                        <Pressable
                          style={({ pressed }) => [
                            styles.smallBtn,
                            pressed && styles.pressed,
                          ]}
                          onPress={() => handleRemoveVideo(index)}
                        >
                          <Ionicons
                            name="trash-outline"
                            size={14}
                            color={Colors.danger}
                          />
                        </Pressable>
                      </View>
                    </View>
                  </>
                )}
              </View>
            );
          })}
        </View>
      )}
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
    gap: 10,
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
    backgroundColor: Colors.youtubeSoft,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countText: {
    color: Colors.youtube,
    fontSize: 12,
    fontWeight: '700',
  },
  addChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accent,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  addChipText: {
    color: Colors.bg,
    fontSize: 12,
    fontWeight: '700',
  },
  editorBox: {
    gap: 10,
  },
  inputLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
  },
  input: {
    backgroundColor: Colors.surfaceInput,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: Colors.text,
    fontSize: 14,
  },
  inputError: {
    borderColor: Colors.danger,
  },
  inputValid: {
    borderColor: Colors.success,
  },
  errorHint: {
    color: Colors.danger,
    fontSize: 12,
  },
  validHint: {
    color: Colors.success,
    fontSize: 12,
  },
  editorActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: Colors.bg,
    fontWeight: '700',
    fontSize: 13,
  },
  secondaryBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: {
    color: Colors.textSecondary,
    fontWeight: '600',
    fontSize: 13,
  },
  videosList: {
    gap: 14,
  },
  videoCard: {
    backgroundColor: Colors.surfaceInput,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 10,
    gap: 10,
  },
  playerContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#000',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
  thumbnailWrapper: {
    flex: 1,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  playOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(11, 15, 23, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  playCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.youtube,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  playLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  videoFooter: {
    gap: 8,
  },
  urlPreview: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  videoFooterActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
  },
  editText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: '700',
  },
  openText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.8,
  },
});
