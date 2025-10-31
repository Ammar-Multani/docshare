import { Image } from "expo-image";
import { Platform, StyleSheet, TouchableOpacity } from "react-native";

import { HelloWave } from "@/components/hello-wave";
import ParallaxScrollView from "@/components/parallax-scroll-view";
import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useShareIntent } from "@/hooks/use-share-intent";
import { Link } from "expo-router";

export default function HomeScreen() {
  const { shareIntent } = useShareIntent();

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: "#A1CEDC", dark: "#1D3D47" }}
      headerImage={
        <Image
          source={require("@/assets/images/partial-react-logo.png")}
          style={styles.reactLogo}
        />
      }
    >
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Welcome!</ThemedText>
        <HelloWave />
      </ThemedView>
      <ThemedView style={styles.stepContainer}>
        <ThemedText type="subtitle">Share Intent Feature</ThemedText>
        <ThemedText>
          This app supports receiving shared content (text, images, URLs, and
          files) from other apps. When you share content to this app, you'll be
          automatically navigated to the share screen.
        </ThemedText>
        {shareIntent ? (
          <ThemedView style={styles.sharePreview}>
            <ThemedText type="defaultSemiBold">Last received share:</ThemedText>
            <ThemedText style={styles.shareInfo}>
              Type: {shareIntent.type} • Items: {shareIntent.items.length}
            </ThemedText>
            <Link href="/share" asChild>
              <TouchableOpacity style={styles.viewShareButton}>
                <ThemedText type="link">View Shared Content →</ThemedText>
              </TouchableOpacity>
            </Link>
          </ThemedView>
        ) : (
          <ThemedView style={styles.sharePreview}>
            <ThemedText style={styles.noShareText}>
              No shared content yet. Try sharing an image or text from another
              app!
            </ThemedText>
          </ThemedView>
        )}
      </ThemedView>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepContainer: {
    gap: 8,
    marginBottom: 8,
  },
  reactLogo: {
    height: 178,
    width: 290,
    bottom: 0,
    left: 0,
    position: "absolute",
  },
  sharePreview: {
    marginTop: 12,
    padding: 16,
    backgroundColor: "rgba(128, 128, 128, 0.1)",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "rgba(128, 128, 128, 0.2)",
  },
  shareInfo: {
    fontSize: 14,
    opacity: 0.7,
    marginTop: 8,
  },
  viewShareButton: {
    marginTop: 12,
    padding: 8,
  },
  noShareText: {
    fontSize: 14,
    opacity: 0.7,
    fontStyle: "italic",
  },
});
