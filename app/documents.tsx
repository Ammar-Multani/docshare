import * as FileSystem from "expo-file-system/legacy";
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
import { useSavedDocuments } from "@/hooks/use-saved-items";
import { ShareContentType } from "@/types/share";

export default function DocumentsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { shareIntent, clearShareIntent, reloadShareIntent } = useShareIntent();
  const { addItem } = useSavedDocuments();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    console.log("[DocumentsScreen] Component mounted with params:", params);
    console.log("[DocumentsScreen] Current share intent state:", {
      hasShareIntent: !!shareIntent,
      itemsCount: shareIntent?.items?.length,
    });
    
    // If no share intent but we have a timestamp param, try to reload from storage
    if (!shareIntent && params.shareIntentTimestamp && reloadShareIntent) {
      console.log(
        "[DocumentsScreen] No share intent in state, reloading from storage"
      );
      reloadShareIntent();
    }
  }, [shareIntent, params, reloadShareIntent]);

  const handleSaveToDocuments = async () => {
    if (!shareIntent) {
      Alert.alert("Error", "No content to save");
      return;
    }

    setLoading(true);
    try {
      if (!FileSystem.documentDirectory) {
        throw new Error("Document directory not available");
      }

      let successCount = 0;
      let failCount = 0;

      for (const item of shareIntent.items) {
        try {
          let savedUri: string;
          let savedFileName: string;

          if (item.type === ShareContentType.TEXT) {
            // Save text as a .txt file
            savedFileName = `text_${Date.now()}.txt`;
            savedUri = `${FileSystem.documentDirectory}${savedFileName}`;
            await FileSystem.writeAsStringAsync(savedUri, item.content);
            
            await addItem({
              uri: savedUri,
              fileName: savedFileName,
              type: "text",
              content: item.content,
              mimeType: "text/plain",
            });
          } else if (item.type === ShareContentType.URL) {
            // Save URL as a .txt file
            savedFileName = `url_${Date.now()}.txt`;
            savedUri = `${FileSystem.documentDirectory}${savedFileName}`;
            await FileSystem.writeAsStringAsync(savedUri, item.content);
            
            await addItem({
              uri: savedUri,
              fileName: savedFileName,
              type: "url",
              content: item.content,
              mimeType: "text/plain",
            });
          } else if (
            item.type === ShareContentType.IMAGE ||
            item.type === ShareContentType.FILE
          ) {
            // Copy file to documents directory
            savedFileName =
              item.fileName || `file_${Date.now()}.${item.mimeType?.split("/")[1] || "bin"}`;
            savedUri = `${FileSystem.documentDirectory}${savedFileName}`;

            // Copy from source to documents directory
            if (Platform.OS === "android" && item.content.startsWith("content://")) {
              await FileSystem.copyAsync({
                from: item.content,
                to: savedUri,
              });
            } else if (item.content.startsWith("file://")) {
              await FileSystem.copyAsync({
                from: item.content,
                to: savedUri,
              });
            } else {
              // Already in document directory or different format
              savedUri = item.content;
            }

            const fileInfo = await FileSystem.getInfoAsync(savedUri);
            
            await addItem({
              uri: savedUri,
              fileName: savedFileName,
              type: item.type === ShareContentType.IMAGE ? "image" : "file",
              mimeType: item.mimeType,
              fileSize: fileInfo.exists && fileInfo.size ? fileInfo.size : item.fileSize,
            });
          }

          successCount++;
        } catch (itemError) {
          console.error(
            "[DocumentsScreen] Error saving individual item:",
            itemError
          );
          failCount++;
        }
      }

      if (successCount > 0) {
        Alert.alert(
          "Success",
          `Saved ${successCount} item(s) to documents!${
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
                router.replace("/(tabs)/documents");
              },
            },
          ]
        );
      } else {
        Alert.alert(
          "Error",
          `Failed to save ${failCount} item(s) to documents.`
        );
      }
    } catch (error) {
      console.error("[DocumentsScreen] Error saving to documents:", error);
      Alert.alert("Error", "Failed to save to documents");
    } finally {
      setLoading(false);
    }
  };

  const handleGoHome = () => {
    clearShareIntent();
    router.replace("/(tabs)");
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown size";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (!shareIntent) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Save to Documents</ThemedText>
        <ThemedText style={styles.errorText}>
          No shared content available.
        </ThemedText>
        <TouchableOpacity style={styles.button} onPress={handleGoHome}>
          <ThemedText type="link">Go Home</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  const { items } = shareIntent;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <ThemedView style={styles.header}>
          <ThemedText type="title">Save to Documents</ThemedText>
          <ThemedText style={styles.subtitle}>
            {items.length} item{items.length > 1 ? "s" : ""} ready to save
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.contentContainer}>
          {items.map((item, index) => (
            <ThemedView key={index} style={styles.itemContainer}>
              {item.type === ShareContentType.IMAGE && (
                <ThemedView style={styles.imageContainer}>
                  <Image
                    source={{ uri: item.content }}
                    style={styles.image}
                    contentFit="contain"
                    transition={200}
                  />
                  {item.fileName && (
                    <ThemedText style={styles.fileName}>
                      {item.fileName}
                    </ThemedText>
                  )}
                </ThemedView>
              )}

              {item.type === ShareContentType.TEXT && (
                <ThemedView style={styles.textContainer}>
                  <ThemedText type="subtitle">Text</ThemedText>
                  <ThemedView style={styles.textBox}>
                    <ThemedText style={styles.textContent}>
                      {item.content}
                    </ThemedText>
                  </ThemedView>
                </ThemedView>
              )}

              {item.type === ShareContentType.URL && (
                <ThemedView style={styles.urlContainer}>
                  <ThemedText type="subtitle">URL</ThemedText>
                  <ThemedText style={styles.urlText}>{item.content}</ThemedText>
                </ThemedView>
              )}

              {item.type === ShareContentType.FILE && (
                <ThemedView style={styles.fileContainer}>
                  <ThemedText type="subtitle">File</ThemedText>
                  <ThemedText style={styles.fileName}>
                    {item.fileName || "Unknown file"}
                  </ThemedText>
                  {item.mimeType && (
                    <ThemedText style={styles.fileInfo}>
                      Type: {item.mimeType}
                    </ThemedText>
                  )}
                  {item.fileSize && (
                    <ThemedText style={styles.fileInfo}>
                      Size: {formatFileSize(item.fileSize)}
                    </ThemedText>
                  )}
                </ThemedView>
              )}
            </ThemedView>
          ))}
        </ThemedView>

        <ThemedView style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.saveButton]}
            onPress={handleSaveToDocuments}
            disabled={loading}
          >
            <ThemedText style={styles.buttonText}>
              {loading ? "Saving..." : "Save to Documents"}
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
  contentContainer: {
    gap: 20,
    marginBottom: 24,
  },
  itemContainer: {
    marginBottom: 16,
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
  textContainer: {
    gap: 8,
  },
  textBox: {
    backgroundColor: "rgba(128, 128, 128, 0.1)",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(128, 128, 128, 0.2)",
  },
  textContent: {
    fontSize: 16,
    lineHeight: 24,
  },
  urlContainer: {
    gap: 8,
  },
  urlText: {
    fontSize: 16,
    color: "#0a7ea4",
    padding: 12,
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.3)",
  },
  fileContainer: {
    gap: 8,
    padding: 16,
    backgroundColor: "rgba(128, 128, 128, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(128, 128, 128, 0.2)",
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
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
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

