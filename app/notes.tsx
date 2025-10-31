import { useRouter, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useShareIntent } from "@/hooks/use-share-intent";
import { ShareContentType } from "@/types/share";

export default function NotesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const { shareIntent, clearShareIntent, reloadShareIntent } = useShareIntent();
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    console.log("[NotesScreen] Component mounted with params:", params);
    console.log("[NotesScreen] Current share intent state:", {
      hasShareIntent: !!shareIntent,
      itemsCount: shareIntent?.items?.length,
    });
    
    // If no share intent but we have a timestamp param, try to reload from storage
    if (!shareIntent && params.shareIntentTimestamp && reloadShareIntent) {
      console.log(
        "[NotesScreen] No share intent in state, reloading from storage"
      );
      reloadShareIntent();
    }
    
    if (shareIntent) {
      // Extract text content from share intent
      const textItems = shareIntent.items.filter(
        (item) =>
          item.type === ShareContentType.TEXT ||
          item.type === ShareContentType.URL
      );

      if (textItems.length > 0) {
        // Combine all text content
        const combinedText = textItems
          .map((item) => item.content)
          .join("\n\n");
        setNoteContent(combinedText);

        // Set default title from first item
        if (textItems[0].type === ShareContentType.TEXT) {
          const firstLine = textItems[0].content.split("\n")[0];
          setNoteTitle(firstLine.substring(0, 50) || "New Note");
        } else {
          setNoteTitle("URL Note");
        }
      }
    }
  }, [shareIntent, params]);

  const handleSaveNote = async () => {
    if (!noteContent.trim()) {
      Alert.alert("Error", "Note content cannot be empty");
      return;
    }

    setLoading(true);
    try {
      // TODO: Implement actual note save functionality
      // This would save to a notes storage (AsyncStorage, SQLite, etc.)
      console.log("[NotesScreen] Saving note:", { noteTitle, noteContent });
      Alert.alert(
        "Success",
        "Note saved successfully!",
        [
          {
            text: "OK",
            onPress: () => {
              clearShareIntent();
              router.replace("/(tabs)");
            },
          },
        ]
      );
    } catch (error) {
      console.error("[NotesScreen] Error saving note:", error);
      Alert.alert("Error", "Failed to save note");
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
        <ThemedText type="title">Save to Notes</ThemedText>
        <ThemedText style={styles.errorText}>
          No shared content available.
        </ThemedText>
        <TouchableOpacity style={styles.button} onPress={handleGoHome}>
          <ThemedText type="link">Go Home</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  const textItems = shareIntent.items.filter(
    (item) =>
      item.type === ShareContentType.TEXT || item.type === ShareContentType.URL
  );

  if (textItems.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Save to Notes</ThemedText>
        <ThemedText style={styles.errorText}>
          No text or URL content found in shared content.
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
          <ThemedText type="title">Save to Notes</ThemedText>
          <ThemedText style={styles.subtitle}>
            Create a note from shared content
          </ThemedText>
        </ThemedView>

        <ThemedView style={styles.formContainer}>
          <ThemedView style={styles.inputGroup}>
            <ThemedText type="subtitle">Note Title</ThemedText>
            <TextInput
              style={styles.titleInput}
              value={noteTitle}
              onChangeText={setNoteTitle}
              placeholder="Enter note title..."
              placeholderTextColor="#999"
            />
          </ThemedView>

          <ThemedView style={styles.inputGroup}>
            <ThemedText type="subtitle">Note Content</ThemedText>
            <TextInput
              style={styles.contentInput}
              value={noteContent}
              onChangeText={setNoteContent}
              placeholder="Note content..."
              placeholderTextColor="#999"
              multiline
              textAlignVertical="top"
            />
          </ThemedView>
        </ThemedView>

        <ThemedView style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.button, styles.saveButton]}
            onPress={handleSaveNote}
            disabled={loading || !noteContent.trim()}
          >
            <ThemedText style={styles.buttonText}>
              {loading ? "Saving..." : "Save Note"}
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
  formContainer: {
    gap: 20,
    marginBottom: 24,
  },
  inputGroup: {
    gap: 8,
  },
  titleInput: {
    backgroundColor: "rgba(128, 128, 128, 0.1)",
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: "rgba(128, 128, 128, 0.2)",
    color: "#000",
  },
  contentInput: {
    backgroundColor: "rgba(128, 128, 128, 0.1)",
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    minHeight: 200,
    borderWidth: 1,
    borderColor: "rgba(128, 128, 128, 0.2)",
    color: "#000",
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

