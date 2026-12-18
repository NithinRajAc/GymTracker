import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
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
  getInstagramEmbedUrl,
  getInstagramWatchUrl,
  parseInstagramUrl,
} from '@/utils/instagram';

interface InstagramSectionProps {
  instagramUrls: string[];
  onSaveUrls: (urls: string[]) => void;
  onInputFocus?: () => void;
}

export function InstagramSection({
  instagramUrls,
  onSaveUrls,
  onInputFocus,
}: InstagramSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newUrlDraft, setNewUrlDraft] = useState('');

  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const [playingIndexes, setPlayingIndexes] = useState<Record<number, boolean>>(
    {}
  );

  const showAddForm = isAdding || instagramUrls.length === 0;
  const newParsed = parseInstagramUrl(newUrlDraft);
  const hasNewDraft = newUrlDraft.trim().length > 0;
  const isNewDraftInvalid = hasNewDraft && !newParsed;

  const editParsed = parseInstagramUrl(editDraft);
  const hasEditDraft = editDraft.trim().length > 0;
  const isEditDraftInvalid = hasEditDraft && !editParsed;

  const handleAddVideo = () => {
    const trimmed = newUrlDraft.trim();
    if (!trimmed) {
      Alert.alert(
        'URL Required',
        'Please paste an Instagram Reel or Post link before adding.'
      );
      return;
    }

    const parsed = parseInstagramUrl(trimmed);
    if (!parsed) {
      Alert.alert(
        'Invalid Instagram URL',
        'Please paste a valid Instagram link (e.g. https://www.instagram.com/reel/... or https://www.instagram.com/p/...).'
      );
      return;
    }

    onSaveUrls([...instagramUrls, trimmed]);
    setNewUrlDraft('');
    setIsAdding(false);
  };

  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setEditDraft(instagramUrls[index] ?? '');
  };

  const handleSaveEdit = (index: number) => {
    const trimmed = editDraft.trim();
    if (!trimmed) {
      Alert.alert('URL Required', 'Instagram URL cannot be empty.');
      return;
    }

    const parsed = parseInstagramUrl(trimmed);
    if (!parsed) {
      Alert.alert(
        'Invalid Instagram URL',
        'Please paste a valid Instagram Reel or Post link.'
      );
      return;
    }

    const next = instagramUrls.map((url, idx) => (idx === index ? trimmed : url));
    onSaveUrls(next);
    setEditingIndex(null);
    setEditDraft('');
    setPlayingIndexes((prev) => ({ ...prev, [index]: false }));
  };

  const handleRemoveVideo = (index: number) => {
    confirmAction(
      'Remove Video',
      `Remove Instagram video ${index + 1} from this exercise?`,
      'Remove',
      () => {
        const next = instagramUrls.filter((_, idx) => idx !== index);
        onSaveUrls(next);
        setEditingIndex(null);
        setEditDraft('');
        setPlayingIndexes({});
      }
    );
  };

  const handleOpenExternal = async (url: string) => {
    const parsed = parseInstagramUrl(url);
    const target = parsed ? getInstagramWatchUrl(parsed) : url.trim();
    if (!target) return;

    try {
      await Linking.openURL(target);
    } catch {
      Alert.alert('Error', 'Unable to open Instagram link.');
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="logo-instagram" size={20} color={Colors.instagram} />
          <Text style={styles.sectionTitle}>Instagram Videos</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{instagramUrls.length}</Text>
          </View>
        </View>

        {instagramUrls.length > 0 && (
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
            Paste an Instagram Reel or Post URL
          </Text>
          <TextInput
            style={[
              styles.input,
              isNewDraftInvalid && styles.inputError,
              newParsed && styles.inputValid,
            ]}
            value={newUrlDraft}
            onChangeText={setNewUrlDraft}
            onFocus={onInputFocus}
            placeholder="https://www.instagram.com/reel/..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="done"
            onSubmitEditing={handleAddVideo}
          />

          {isNewDraftInvalid && (
            <Text style={styles.errorHint}>
              Unrecognized Instagram URL format. Paste a /reel/ or /p/ link.
            </Text>
          )}
          {newParsed && (
            <Text style={styles.validHint}>
              Instagram {newParsed.kind === 'reel' ? 'Reel' : 'Post'} detected (
              {newParsed.shortcode})
            </Text>
          )}

          <View style={styles.editorActions}>
            {instagramUrls.length > 0 && (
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

      {instagramUrls.length > 0 && (
        <View style={styles.videosList}>
          {instagramUrls.map((url, index) => {
            const parsed = parseInstagramUrl(url);
            const isEditingThis = editingIndex === index;
            const isPlaying = Boolean(playingIndexes[index]);

            return (
              <View key={`${url}-${index}`} style={styles.videoCard}>
                {isEditingThis ? (
                  <View style={styles.editorBox}>
                    <Text style={styles.inputLabel}>
                      Edit Instagram Video {index + 1} URL
                    </Text>
                    <TextInput
                      style={[
                        styles.input,
                        isEditDraftInvalid && styles.inputError,
                        editParsed && styles.inputValid,
                      ]}
                      value={editDraft}
                      onChangeText={setEditDraft}
                      onFocus={onInputFocus}
                      placeholder="https://www.instagram.com/reel/..."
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
                        Unrecognized Instagram URL format.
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
                    {parsed && (
                      <View
                        style={[
                          styles.playerContainer,
                          isPlaying && styles.playerContainerExpanded,
                        ]}
                      >
                        {isPlaying ? (
                          Platform.OS === 'web' ? (
                            <iframe
                              src={getInstagramEmbedUrl(parsed)}
                              style={{
                                width: '100%',
                                height: '100%',
                                border: 0,
                              }}
                              allowFullScreen
                              title={`Exercise Instagram video ${index + 1}`}
                            />
                          ) : (
                            <WebView
                              source={{ uri: getInstagramEmbedUrl(parsed) }}
                              style={styles.webview}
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
                            style={styles.previewPoster}
                            onPress={() =>
                              setPlayingIndexes((prev) => ({
                                ...prev,
                                [index]: true,
                              }))
                            }
                          >
                            <View style={styles.playCircle}>
                              <Ionicons
                                name="play"
                                size={26}
                                color={Colors.text}
                              />
                            </View>
                            <Text style={styles.playLabel}>
                              Tap to play Instagram{' '}
                              {parsed.kind === 'reel' ? 'Reel' : 'Video'}{' '}
                              {index + 1}
                            </Text>
                            <Text style={styles.shortcodeText}>
                              @{parsed.shortcode}
                            </Text>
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
                          onPress={() => handleOpenExternal(url)}
                        >
                          <Ionicons
                            name="open-outline"
                            size={14}
                            color={Colors.text}
                          />
                          <Text style={styles.openText}>Instagram</Text>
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
    backgroundColor: Colors.instagramSoft,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countText: {
    color: Colors.instagram,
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
    height: 150,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#16111A',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  playerContainerExpanded: {
    height: 430,
    backgroundColor: '#000',
  },
  webview: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewPoster: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
  },
  playCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.instagram,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 3,
  },
  playLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  shortcodeText: {
    color: Colors.textMuted,
    fontSize: 11,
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
