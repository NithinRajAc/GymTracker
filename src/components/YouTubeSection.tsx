import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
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
} from "react-native";
import { WebView } from "react-native-webview";
import { Colors } from "@/theme/colors";
import {
  extractYouTubeId,
  getYouTubeEmbedHtml,
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  YOUTUBE_EMBED_ORIGIN,
} from "@/utils/youtube";

interface YouTubeSectionProps {
  youtubeUrl: string;
  onSaveUrl: (url: string) => void;
  onInputFocus?: () => void;
}

export function YouTubeSection({
  youtubeUrl,
  onSaveUrl,
  onInputFocus,
}: YouTubeSectionProps) {
  const [draftUrl, setDraftUrl] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showPlayer, setShowPlayer] = useState(false);

  const effectiveDraft = draftUrl ?? youtubeUrl;
  const savedVideoId = extractYouTubeId(youtubeUrl);
  const showEditor = isEditing || !savedVideoId;
  const draftVideoId = extractYouTubeId(effectiveDraft);
  const hasDraftInput = effectiveDraft.trim().length > 0;
  const isDraftInvalid = hasDraftInput && !draftVideoId;

  const handleSave = () => {
    const trimmed = effectiveDraft.trim();
    if (!trimmed) {
      onSaveUrl("");
      setDraftUrl(null);
      setShowPlayer(false);
      setIsEditing(false);
      return;
    }

    const id = extractYouTubeId(trimmed);
    if (!id) {
      Alert.alert(
        "Invalid YouTube URL",
        "Please paste a valid YouTube link (e.g. https://www.youtube.com/watch?v=... or https://youtu.be/...).",
      );
      return;
    }

    onSaveUrl(trimmed);
    setDraftUrl(null);
    setIsEditing(false);
    setShowPlayer(false);
  };

  const handleClear = () => {
    setDraftUrl("");
    onSaveUrl("");
    setShowPlayer(false);
    setIsEditing(true);
  };

  const handleOpenExternal = async () => {
    const target = savedVideoId
      ? getYouTubeWatchUrl(savedVideoId)
      : youtubeUrl.trim();
    if (!target) return;

    try {
      await Linking.openURL(target);
    } catch {
      Alert.alert("Error", "Unable to open YouTube link.");
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="logo-youtube" size={20} color={Colors.youtube} />
          <Text style={styles.sectionTitle}>YouTube Video</Text>
        </View>

        {savedVideoId && !showEditor && (
          <Pressable
            style={({ pressed }) => [
              styles.editChip,
              pressed && styles.pressed,
            ]}
            onPress={() => {
              setDraftUrl(youtubeUrl);
              setIsEditing(true);
            }}
          >
            <Ionicons name="pencil-outline" size={14} color={Colors.accent} />
            <Text style={styles.editChipText}>Edit URL</Text>
          </Pressable>
        )}
      </View>

      {showEditor ? (
        <View style={styles.editorBox}>
          <Text style={styles.inputLabel}>
            Paste a YouTube tutorial or form-check URL
          </Text>
          <TextInput
            style={[
              styles.input,
              isDraftInvalid && styles.inputError,
              draftVideoId && styles.inputValid,
            ]}
            value={effectiveDraft}
            onChangeText={setDraftUrl}
            onFocus={onInputFocus}
            placeholder="https://www.youtube.com/watch?v=..."
            placeholderTextColor={Colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          {isDraftInvalid && (
            <Text style={styles.errorHint}>
              Unrecognized YouTube URL format. Check the link and try again.
            </Text>
          )}
          {draftVideoId && (
            <Text style={styles.validHint}>
              YouTube video detected ({draftVideoId})
            </Text>
          )}

          <View style={styles.editorActions}>
            {youtubeUrl.trim().length > 0 && (
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  pressed && styles.pressed,
                ]}
                onPress={() => {
                  setDraftUrl(null);
                  setIsEditing(false);
                }}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </Pressable>
            )}

            {hasDraftInput && (
              <Pressable
                style={({ pressed }) => [
                  styles.dangerBtn,
                  pressed && styles.pressed,
                ]}
                onPress={handleClear}
              >
                <Text style={styles.dangerBtnText}>Clear</Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.saveBtn,
                isDraftInvalid && styles.saveBtnDisabled,
                pressed && styles.pressed,
              ]}
              onPress={handleSave}
            >
              <Ionicons name="checkmark" size={16} color={Colors.bg} />
              <Text style={styles.saveBtnText}>Save Video</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {savedVideoId && (
        <View style={styles.playerSection}>
          <View style={styles.playerContainer}>
            {showPlayer ? (
              Platform.OS === "web" ? (
                <iframe
                  src={getYouTubeEmbedUrl(savedVideoId)}
                  style={{ width: "100%", height: "100%", border: 0 }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  title="Exercise YouTube video"
                />
              ) : (
                <WebView
                  source={{
                    html: getYouTubeEmbedHtml(savedVideoId),
                    baseUrl: YOUTUBE_EMBED_ORIGIN,
                  }}
                  style={styles.webview}
                  originWhitelist={["*"]}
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
                onPress={() => setShowPlayer(true)}
              >
                <Image
                  source={{ uri: getYouTubeThumbnailUrl(savedVideoId) }}
                  style={styles.thumbnail}
                  resizeMode="cover"
                />
                <View style={styles.playOverlay}>
                  <View style={styles.playCircle}>
                    <Ionicons name="play" size={28} color={Colors.text} />
                  </View>
                  <Text style={styles.playLabel}>Tap to play video</Text>
                </View>
              </Pressable>
            )}
          </View>

          <View style={styles.videoFooter}>
            <Text style={styles.urlPreview} numberOfLines={1}>
              {youtubeUrl}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.externalBtn,
                pressed && styles.pressed,
              ]}
              onPress={handleOpenExternal}
            >
              <Ionicons name="open-outline" size={15} color={Colors.text} />
              <Text style={styles.externalBtnText}>Open in YouTube</Text>
            </Pressable>
          </View>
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: Colors.text,
  },
  editChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: Colors.accentSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  editChipText: {
    color: Colors.accent,
    fontSize: 12,
    fontWeight: "700",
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
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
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
    fontWeight: "700",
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
    fontWeight: "600",
    fontSize: 13,
  },
  dangerBtn: {
    backgroundColor: Colors.dangerSoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  dangerBtnText: {
    color: Colors.danger,
    fontWeight: "600",
    fontSize: 13,
  },
  playerSection: {
    gap: 10,
  },
  playerContainer: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: "#000",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  webview: {
    flex: 1,
    backgroundColor: "#000",
  },
  thumbnailWrapper: {
    flex: 1,
  },
  thumbnail: {
    width: "100%",
    height: "100%",
  },
  playOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(11, 15, 23, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  playCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.youtube,
    alignItems: "center",
    justifyContent: "center",
    paddingLeft: 3,
  },
  playLabel: {
    color: Colors.text,
    fontSize: 13,
    fontWeight: "600",
  },
  videoFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  urlPreview: {
    flex: 1,
    color: Colors.textMuted,
    fontSize: 12,
  },
  externalBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  externalBtnText: {
    color: Colors.text,
    fontSize: 12,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.8,
  },
});
