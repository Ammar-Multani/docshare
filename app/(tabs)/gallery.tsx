import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useSavedGallery } from "@/hooks/use-saved-items";

export default function GalleryTab() {
  const router = useRouter();
  const { items, loading, removeItem, refresh } = useSavedGallery();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const handleDelete = async (id: string, fileName: string) => {
    Alert.alert(
      "Delete Image",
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
          <ThemedText type="title">No Images Saved</ThemedText>
          <ThemedText style={styles.emptyText}>
            Images saved to gallery will appear here.
          </ThemedText>
        </ThemedView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <ThemedView style={styles.header}>
        <ThemedText type="title">Gallery</ThemedText>
        <ThemedText style={styles.subtitle}>
          {items.length} image{items.length !== 1 ? "s" : ""}
        </ThemedText>
      </ThemedView>

      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.imageCard}
            onPress={() => setSelectedImage(item.uri)}
            onLongPress={() => handleDelete(item.id, item.fileName)}
          >
            <Image
              source={{ uri: item.uri }}
              style={styles.imageThumbnail}
              contentFit="cover"
              transition={200}
            />
            <ThemedView style={styles.imageInfo}>
              <ThemedText style={styles.imageName} numberOfLines={1}>
                {item.fileName}
              </ThemedText>
              {item.fileSize && (
                <ThemedText style={styles.imageSize}>
                  {formatFileSize(item.fileSize)}
                </ThemedText>
              )}
              <ThemedText style={styles.imageDate}>
                {formatDate(item.savedAt)}
              </ThemedText>
            </ThemedView>
          </TouchableOpacity>
        )}
      />

      {selectedImage && (
        <ThemedView style={styles.fullScreenContainer}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setSelectedImage(null)}
          >
            <ThemedText style={styles.closeButtonText}>✕</ThemedText>
          </TouchableOpacity>
          <Image
            source={{ uri: selectedImage }}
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
  imageCard: {
    flex: 1,
    margin: 5,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: "rgba(128, 128, 128, 0.1)",
  },
  imageThumbnail: {
    width: "100%",
    height: 200,
  },
  imageInfo: {
    padding: 8,
  },
  imageName: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 4,
  },
  imageSize: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 2,
  },
  imageDate: {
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

