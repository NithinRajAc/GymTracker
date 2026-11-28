import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

const IMAGE_DIR_NAME = 'exercise-images';

function getExtensionFromUri(uri: string): string {
  const clean = uri.split('?')[0] ?? '';
  const lastDot = clean.lastIndexOf('.');
  if (lastDot === -1) return 'jpg';
  const ext = clean.slice(lastDot + 1).toLowerCase();
  if (/^[a-z0-9]{2,5}$/.test(ext)) {
    return ext;
  }
  return 'jpg';
}

/**
 * Copies a picked photo into the app's persistent document directory on native
 * platforms so temporary cache URIs do not expire across restarts.
 */
export async function persistPickedImageAsync(sourceUri: string): Promise<string> {
  if (Platform.OS === 'web') {
    return sourceUri;
  }

  try {
    const imagesDir = new Directory(Paths.document, IMAGE_DIR_NAME);
    if (!imagesDir.exists) {
      imagesDir.create({ idempotent: true, intermediates: true });
    }

    const ext = getExtensionFromUri(sourceUri);
    const filename = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const sourceFile = new File(sourceUri);
    const destFile = new File(imagesDir, filename);

    await sourceFile.copy(destFile);
    return destFile.uri;
  } catch {
    return sourceUri;
  }
}

/**
 * Removes a locally copied image file from document storage if applicable.
 */
export function deletePersistedImage(uri: string): void {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    const docUri = Paths.document.uri;
    if (uri.startsWith(docUri)) {
      const file = new File(uri);
      if (file.exists) {
        file.delete();
      }
    }
  } catch {
    // Ignore filesystem cleanup errors
  }
}
