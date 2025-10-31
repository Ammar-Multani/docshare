import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";
import { Image } from "expo-image";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useShareIntent } from "@/hooks/use-share-intent";
import { useSavedGallery } from "@/hooks/use-saved-items";
import { ShareContentType } from "@/types/share";

export default function GalleryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { shareIntent, clearShareIntent, reloadShareIntent } = useShareIntent();
  const { addItem } = useSavedGallery();
  const [loading, setLoading] = useState(false);

  // Load share intent if we have a timestamp param
  useEffect(() => {
    console.log("[GalleryScreen] Component mounted with params:", params);
    console.log("[GalleryScreen] Current share intent state:", {
      hasShareIntent: !!shareIntent,
      itemsCount: shareIntent?.items?.length,
      timestamp: shareIntent?.timestamp,
      paramTimestamp: params.shareIntentTimestamp,
    });
    
    // If no share intent but we have a timestamp param, try to reload from storage
    if (!shareIntent && params.shareIntentTimestamp && reloadShareIntent) {
      console.log(
        "[GalleryScreen] No share intent in state, reloading from storage"
      );
      // Reload from storage - the share intent was saved there
      reloadShareIntent();
    }
  }, [shareIntent, params, reloadShareIntent]);

  const handleSaveToGallery = async () => {
    if (!shareIntent) {
      Alert.alert("Error", "No content to save");
      return;
    }

    // Filter for images only
    const images = shareIntent.items.filter(
      (item) => item.type === ShareContentType.IMAGE
    );

    if (images.length === 0) {
      Alert.alert("Error", "No images found to save");
      return;
    }

    setLoading(true);
    try {
      // Request permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "We need permission to save images to your gallery."
        );
        setLoading(false);
        return;
      }

      let successCount = 0;
      let failCount = 0;

      for (const imageItem of images) {
        try {
          // For content:// URIs on Android, we need to copy to a file first
          let fileUri = imageItem.content;
          
          if (Platform.OS === "android" && imageItem.content.startsWith("content://")) {
            // Copy content URI to app's document directory first
            const fileName = imageItem.fileName || `image_${Date.now()}.png`;
            const tempUri = `${FileSystem.documentDirectory}${fileName}`;
            
            try {
              await FileSystem.copyAsync({
                from: imageItem.content,
                to: tempUri,
              });
              fileUri = tempUri;
            } catch (copyError) {
              console.warn(
                "[GalleryScreen] Could not copy content URI, trying direct save:",
                copyError
              );
              // Try to save directly from content URI
              fileUri = imageItem.content;
            }
          }

          // Save to media library
          const asset = await MediaLibrary.createAssetAsync(fileUri);
          
          // Also save metadata to our saved items
          await addItem({
            uri: asset.uri,
            fileName: imageItem.fileName || asset.filename || "image.png",
            fileSize: imageItem.fileSize,
          });

          successCount++;
        } catch (itemError) {
          console.error(
            "[GalleryScreen] Error saving individual image:",
            itemError
          );
          failCount++;
        }
      }

      if (successCount > 0) {
        Alert.alert(
          "Success",
          `Saved ${successCount} image(s) to gallery!${
            failCount > 0 ? ` ${failCount} failed.` : ""
          }`,
          [
            {
              text: "OK",
              onPress: () => {
                // Clear share intent with a delay to ensure navigation completes first
                // This prevents ShareIntentHandler from seeing the share intent and re-navigating
                setTimeout(() => {
                  clearShareIntent();
                }, 300);
                router.replace("/(tabs)/gallery");
              },
            },
          ]
        );
      } else {
        Alert.alert(
          "Error",
          `Failed to save ${failCount} image(s) to gallery.`
        );
      }
    } catch (error) {
      console.error("[GalleryScreen] Error saving to gallery:", error);
      Alert.alert("Error", "Failed to save images to gallery");
    } finally {
      setLoading(false);
    }
  };

  const handleGoHome = () => {
    clearShareIntent();
    router.replace("/(tabs)");
  };

  if (!shareIntent) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Save to Gallery</ThemedText>
        <ThemedText style={styles.errorText}>
          No shared content available.
        </ThemedText>
        <TouchableOpacity style={styles.button} onPress={handleGoHome}>
          <ThemedText type="link">Go Home</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  const images = shareIntent.items.filter(
    (item) => item.type === ShareContentType.IMAGE
  );

  if (images.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Save to Gallery</ThemedText>
        <ThemedText style={styles.errorText}>
          No images found in shared content.
        </ThemedText>
        <TouchableOpacity style={styles.button} onPress={handleGoHome}>
          <ThemedText type="link">Go Home</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <ThemedView style={styles.header}>
          <ThemedText type="title">Save to Gallery</ThemedText>
          <ThemedText style={styles.subtitle}>
            {images.length} image{images.length > 1 ? "s" : ""} ready to save
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.imagesContainer}>
          {images.map((image, index) => (
            <ThemedView key={index} style={styles.imageContainer}>
              <Image
                source={{ uri: image.content }}
                style={styles.image}
                contentFit="contain"
                transition={200}
              />
              {image.fileName && (
                <ThemedText style={styles.fileName}>{image.fileName}</ThemedText>
              )}
              {image.fileSize && (
                <ThemedText style={styles.fileInfo}>
                  {formatFileSize(image.fileSize)}
                </ThemedText>
              )}
            </ThemedView>
          ))}
        </ThemedView>

        <ThemedView style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.saveButton]}
            onPress={handleSaveToGallery}
            disabled={loading}
          >
            <ThemedText style={styles.buttonText}>
              {loading ? "Saving..." : "Save to Gallery"}
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={handleGoHome}
          >
            <ThemedText style={styles.buttonText}>Cancel</ThemedText>
          </TouchableOpacity>
        </ThemedView>
      </ScrollView>
    </ThemedView>
  );
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    marginBottom: 24,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    marginTop: 8,
  },
  imagesContainer: {
    gap: 20,
    marginBottom: 24,
  },
  imageContainer: {
    alignItems: "center",
  },
  image: {
    width: "100%",
    height: 300,
    borderRadius: 8,
    marginBottom: 8,
  },
  fileName: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 4,
  },
  fileInfo: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 4,
  },
  actionsContainer: {
    gap: 12,
    marginTop: 8,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButton: {
    backgroundColor: "#0a7ea4",
  },
  cancelButton: {
    backgroundColor: "#6c757d",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  errorText: {
    color: "#ff0000",
    marginTop: 16,
    marginBottom: 16,
  },
});

