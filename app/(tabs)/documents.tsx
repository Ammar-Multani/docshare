import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  TouchableOpacity,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useSavedDocuments } from "@/hooks/use-saved-items";

export default function DocumentsTab() {
  const router = useRouter();
  const { items, loading, removeItem, refresh } = useSavedDocuments();
  const [selectedItem, setSelectedItem] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleDelete = async (id: string, fileName: string) => {
    Alert.alert(
      "Delete Document",
      `Are you sure you want to delete "${fileName}"?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await removeItem(id);
          },
        },
      ]
    );
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText>Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (items.length === 0) {
    return (
      <ThemedView style={styles.container}>
        <ThemedView style={styles.emptyContainer}>
          <ThemedText type="title">No Documents Saved</ThemedText>
          <ThemedText style={styles.emptyText}>
            Documents saved will appear here.
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title">Documents</ThemedText>
        <ThemedText style={styles.subtitle}>
          {items.length} document{items.length !== 1 ? "s" : ""}
        </ThemedText>
      </ThemedView>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.itemCard}
            onPress={() => setSelectedItem(item.uri)}
            onLongPress={() => handleDelete(item.id, item.fileName)}
          >
            {item.type === "image" && (
              <Image
                source={{ uri: item.uri }}
                style={styles.itemThumbnail}
                contentFit="cover"
                transition={200}
              />
            )}
            <ThemedView style={styles.itemInfo}>
              <ThemedText style={styles.itemName} numberOfLines={1}>
                {item.fileName}
              </ThemedText>
              <ThemedText style={styles.itemType}>
                {item.type.toUpperCase()} {item.mimeType && `• ${item.mimeType}`}
              </ThemedText>
              {item.fileSize && (
                <ThemedText style={styles.itemSize}>
                  {formatFileSize(item.fileSize)}
                </ThemedText>
              )}
              <ThemedText style={styles.itemDate}>
                {formatDate(item.savedAt)}
              </ThemedText>
            </ThemedView>
          </TouchableOpacity>
        )}
      />

      {selectedItem && (
        <ThemedView style={styles.fullScreenContainer}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedItem(null)}
          >
            <ThemedText style={styles.closeButtonText}>✕</ThemedText>
          </TouchableOpacity>
          <Image
            source={{ uri: selectedItem }}
            style={styles.fullScreenImage}
            contentFit="contain"
            transition={200}
          />
        </ThemedView>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    marginTop: 4,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    marginTop: 8,
    opacity: 0.7,
    textAlign: "center",
  },
  listContent: {
    padding: 10,
  },
  itemCard: {
    flexDirection: "row",
    margin: 5,
    marginBottom: 10,
    padding: 12,
    borderRadius: 8,
    backgroundColor: "rgba(128, 128, 128, 0.1)",
  },
  itemThumbnail: {
    width: 80,
    height: 80,
    borderRadius: 4,
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
    justifyContent: "center",
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  itemType: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 2,
  },
  itemSize: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 2,
  },
  itemDate: {
    fontSize: 10,
    opacity: 0.5,
  },
  fullScreenContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  closeButtonText: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "bold",
  },
  fullScreenImage: {
    width: "100%",
    height: "100%",
  },
});

