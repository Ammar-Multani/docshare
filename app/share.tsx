import { Image } from "expo-image";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect } from "react";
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
import { ShareContentType, ShareDestination } from "@/types/share";

export default function ShareScreen() {
  const router = useRouter();
  const { shareIntent, isLoading, error, clearShareIntent, reloadShareIntent } =
    useShareIntent();

  // Log component mount
  useEffect(() => {
    console.log("[ShareScreen] Component mounted");
    return () => {
      console.log("[ShareScreen] Component unmounted");
    };
  }, []);

  // Log share intent state changes
  useEffect(() => {
    console.log("[ShareScreen] Share intent state changed:", {
      isLoading,
      hasShareIntent: !!shareIntent,
      shareIntentType: shareIntent?.type,
      itemsCount: shareIntent?.items?.length,
      error,
      timestamp: shareIntent?.timestamp,
    });
  }, [shareIntent, isLoading, error]);

  // Load share intent from storage if we're on share screen but don't have it in state
  // This handles the case where native intent resets but we should still show the shared content
  useEffect(() => {
    // Only try to reload once on mount, and only if we don't have a share intent
    // Add a small delay to let the state settle from navigation
    const timer = setTimeout(() => {
      if (!isLoading && !shareIntent && !error) {
        console.log(
          "[ShareScreen] No share intent in state after mount, attempting to reload from storage"
        );
        if (reloadShareIntent) {
          reloadShareIntent();
        }
      }
    }, 200); // Small delay to let state settle

    return () => clearTimeout(timer);
  }, []); // Only run once on mount

  useEffect(() => {
    // If no share intent and not loading, redirect to home after a moment
    // Only redirect if we're sure there's no share intent (not just loading)
    // Add delay to allow state to settle after navigation
    let redirectTimer: ReturnType<typeof setTimeout> | null = null;

    const checkTimer = setTimeout(() => {
      console.log("[ShareScreen] Checking redirect condition:", {
        isLoading,
        hasShareIntent: !!shareIntent,
        hasError: !!error,
      });

      // Only redirect if we have NO share intent and we're not loading
      // Don't redirect if we have a share intent (even if loaded from storage)
      if (!isLoading && !shareIntent && !error) {
        console.log(
          "[ShareScreen] No share intent found after delay, redirecting to home in 2s"
        );
        redirectTimer = setTimeout(() => {
          // Final check before redirecting - make sure share intent still doesn't exist
          if (!shareIntent && !isLoading) {
            try {
              console.log("[ShareScreen] Executing redirect to home");
              router.replace("/(tabs)");
              console.log("[ShareScreen] Redirect to home successful");
            } catch (error) {
              console.warn("[ShareScreen] Navigation to home failed:", error);
            }
          } else {
            console.log(
              "[ShareScreen] Share intent found before redirect, cancelling"
            );
          }
        }, 2000); // Increased delay to give more time for state to settle
      }
    }, 800); // Wait 800ms for state to settle after navigation

    return () => {
      clearTimeout(checkTimer);
      if (redirectTimer) {
        console.log("[ShareScreen] Clearing redirect timer");
        clearTimeout(redirectTimer);
      }
    };
  }, [isLoading, shareIntent, error, router]);

  const handleOpenUrl = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (error) {
      Alert.alert("Error", "Could not open URL");
    }
  };

  const handleDelete = () => {
    console.log("[ShareScreen] handleDelete called");
    Alert.alert(
      "Delete Shared Content",
      "Are you sure you want to clear this shared content?",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => {
            console.log("[ShareScreen] Delete cancelled");
          },
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            console.log(
              "[ShareScreen] Delete confirmed, clearing share intent and navigating home"
            );
            clearShareIntent();
            console.log(
              "[ShareScreen] Share intent cleared, calling handleGoHome"
            );
            handleGoHome();
          },
        },
      ]
    );
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown size";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  if (isLoading) {
    console.log("[ShareScreen] Rendering loading state");
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Processing shared content...</ThemedText>
      </ThemedView>
    );
  }

  const handleGoHome = () => {
    console.log("[ShareScreen] handleGoHome called - navigating home");

    // Clear the share intent BEFORE navigating to prevent ShareIntentHandler from re-navigating
    // This ensures that when we navigate home, the handler won't see the share intent and navigate back
    console.log("[ShareScreen] Clearing share intent before navigation");
    clearShareIntent();

    // Small delay to ensure state clears before navigation completes
    // This prevents ShareIntentHandler from seeing the share intent and re-navigating
    setTimeout(() => {
      try {
        console.log(
          "[ShareScreen] Calling router.replace('/(tabs)') after clearing share intent"
        );
        router.replace("/(tabs)");
        console.log("[ShareScreen] Navigation to tabs successful");
      } catch (error) {
        console.error("[ShareScreen] router.replace failed:", error);
        // Fallback: try back() if replace doesn't work
        try {
          if (typeof router.back === "function") {
            console.log("[ShareScreen] Trying router.back() as fallback");
            router.back();
          } else {
            throw new Error("router.back() not available");
          }
        } catch (backError) {
          console.error(
            "[ShareScreen] All navigation methods failed:",
            backError
          );
          Alert.alert(
            "Navigation Error",
            "Could not navigate home. Please use the back button."
          );
        }
      }
    }, 50); // Small delay to let state clear
  };

  const handleNavigateToDestination = (destination: ShareDestination) => {
    console.log(`[ShareScreen] Navigating to ${destination} destination`);
    try {
      router.push({
        pathname: `/${destination}`,
        params: {
          shareIntentTimestamp: shareIntent?.timestamp.toString(),
        },
      } as any);
      console.log(`[ShareScreen] Successfully navigated to ${destination}`);
    } catch (error) {
      console.error(
        `[ShareScreen] Navigation to ${destination} failed:`,
        error
      );
      Alert.alert(
        "Navigation Error",
        `Could not navigate to ${destination}. Please try again.`
      );
    }
  };

  // Determine which destination buttons to show based on content type
  const getAvailableDestinations = (): ShareDestination[] => {
    if (!shareIntent) return [];

    const destinations: ShareDestination[] = [];

    // Check if we have images
    const hasImages = shareIntent.items.some(
      (item) => item.type === ShareContentType.IMAGE
    );

    // Check if we have text
    const hasText = shareIntent.items.some(
      (item) => item.type === ShareContentType.TEXT
    );

    // Check if we have URLs
    const hasUrls = shareIntent.items.some(
      (item) => item.type === ShareContentType.URL
    );

    // Check if we have files
    const hasFiles = shareIntent.items.some(
      (item) => item.type === ShareContentType.FILE
    );

    // Images can go to Gallery or Documents
    if (hasImages) {
      destinations.push(ShareDestination.GALLERY);
      destinations.push(ShareDestination.DOCUMENTS);
    }

    // Text can go to Notes or Documents
    if (hasText) {
      destinations.push(ShareDestination.NOTES);
      destinations.push(ShareDestination.DOCUMENTS);
    }

    // URLs can go to Notes or Documents
    if (hasUrls) {
      destinations.push(ShareDestination.NOTES);
      destinations.push(ShareDestination.DOCUMENTS);
    }

    // Files can go to Documents
    if (hasFiles) {
      destinations.push(ShareDestination.DOCUMENTS);
    }

    // Remove duplicates
    return [...new Set(destinations)];
  };

  if (error) {
    console.log("[ShareScreen] Rendering error state:", error);
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">Error</ThemedText>
        <ThemedText style={styles.errorText}>{error}</ThemedText>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            console.log(
              "[ShareScreen] Go Home button pressed from error state"
            );
            handleGoHome();
          }}
        >
          <ThemedText type="link">Go Home</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  if (!shareIntent || shareIntent.items.length === 0) {
    console.log("[ShareScreen] Rendering no content state");
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="title">No Shared Content</ThemedText>
        <ThemedText style={styles.subtitle}>
          Nothing has been shared to this app.
        </ThemedText>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            console.log(
              "[ShareScreen] Go Home button pressed from no content state"
            );
            handleGoHome();
          }}
        >
          <ThemedText type="link">Go Home</ThemedText>
        </TouchableOpacity>
      </ThemedView>
    );
  }

  const { items, type, timestamp } = shareIntent;

  console.log("[ShareScreen] Rendering share content:", {
    type,
    itemsCount: items.length,
    timestamp: new Date(timestamp).toISOString(),
  });

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <ThemedView style={styles.header}>
          <ThemedText type="title">Received Share</ThemedText>
          <ThemedText style={styles.timestamp}>
            {new Date(timestamp).toLocaleString()}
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
                  {item.fileSize && (
                    <ThemedText style={styles.fileInfo}>
                      {formatFileSize(item.fileSize)}
                    </ThemedText>
                  )}
                </ThemedView>
              )}

              {item.type === ShareContentType.TEXT && (
                <ThemedView style={styles.textContainer}>
                  <ThemedText type="subtitle">Text Content</ThemedText>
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
                  <TouchableOpacity
                    onPress={() => handleOpenUrl(item.content)}
                    style={styles.urlButton}
                  >
                    <ThemedText type="link" style={styles.urlText}>
                      {item.content}
                    </ThemedText>
                  </TouchableOpacity>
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
                  {item.content && (
                    <ThemedText style={styles.filePath} numberOfLines={2}>
                      {item.content}
                    </ThemedText>
                  )}
                </ThemedView>
              )}
            </ThemedView>
          ))}
        </ThemedView>

        <ThemedView style={styles.actionsContainer}>
          <ThemedText type="subtitle" style={styles.destinationTitle}>
            Save To:
          </ThemedText>
          <ThemedView style={styles.destinationButtons}>
            {getAvailableDestinations().map((destination: ShareDestination) => {
              const destinationLabels: Record<ShareDestination, string> = {
                [ShareDestination.GALLERY]: "Gallery",
                [ShareDestination.DOCUMENTS]: "Documents",
                [ShareDestination.NOTES]: "Notes",
                [ShareDestination.DEFAULT]: "Share",
              };

              return (
                <TouchableOpacity
                  key={destination}
                  style={[styles.button, styles.destinationButton]}
                  onPress={() => handleNavigateToDestination(destination)}
                >
                  <ThemedText style={styles.buttonText}>
                    {destinationLabels[destination]}
                  </ThemedText>
                </TouchableOpacity>
              );
            })}
          </ThemedView>
          <ThemedView style={styles.otherActions}>
            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={() => {
                console.log(
                  "[ShareScreen] Go Home button pressed from main content view"
                );
                handleGoHome();
              }}
            >
              <ThemedText style={styles.buttonText}>Go Home</ThemedText>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, styles.deleteButton]}
              onPress={handleDelete}
            >
              <ThemedText style={[styles.buttonText, styles.deleteButtonText]}>
                Clear
              </ThemedText>
            </TouchableOpacity>
          </ThemedView>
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
  timestamp: {
    fontSize: 14,
    opacity: 0.6,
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
  urlButton: {
    padding: 12,
    backgroundColor: "rgba(10, 126, 164, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(10, 126, 164, 0.3)",
  },
  urlText: {
    fontSize: 14,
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
  },
  filePath: {
    fontSize: 12,
    opacity: 0.5,
    marginTop: 8,
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  actionsContainer: {
    marginTop: 24,
    gap: 16,
  },
  destinationTitle: {
    marginBottom: 8,
  },
  destinationButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 8,
  },
  destinationButton: {
    flex: 1,
    minWidth: "45%",
    backgroundColor: "#0a7ea4",
  },
  otherActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  button: {
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButton: {
    backgroundColor: "#0a7ea4",
  },
  secondaryButton: {
    backgroundColor: "#6c757d",
  },
  deleteButton: {
    backgroundColor: "rgba(255, 0, 0, 0.1)",
    borderWidth: 1,
    borderColor: "rgba(255, 0, 0, 0.3)",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
  deleteButtonText: {
    color: "#ff0000",
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    marginTop: 8,
  },
  errorText: {
    color: "#ff0000",
    marginTop: 16,
    marginBottom: 16,
  },
});
