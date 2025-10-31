import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef } from "react";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useShareIntent } from "@/hooks/use-share-intent";

export const unstable_settings = {
  anchor: "(tabs)",
};

function ShareIntentHandler() {
  const router = useRouter();
  const segments = useSegments();
  const {
    shareIntent,
    isLoading,
    error,
    hasNativeShareIntent,
    clearShareIntent,
  } = useShareIntent();

  // Track previous segments to detect when we leave share screen
  const prevSegmentsRef = useRef<string[]>([]);
  // Track when we just saved (to prevent re-navigation after saving)
  const justSavedRef = useRef(false);

  useEffect(() => {
    // Wait until share intent processing is complete
    if (isLoading) {
      console.log("[ShareIntentHandler] Still loading, waiting...");
      return;
    }

    // Check if we're already on the share screen
    const currentPath = segments.join("/");
    const isOnShareScreen = currentPath.includes("share");
    const isOnTabs = currentPath.includes("(tabs)");

    // Detect if we just left the share screen (was on share, now not)
    const wasOnShareScreen = prevSegmentsRef.current.some(
      (s: string | number) => String(s).includes("share")
    );
    const justLeftShareScreen = wasOnShareScreen && !isOnShareScreen;
    
    // Check if we navigated to a destination SAVE screen (app/gallery.tsx, app/documents.tsx, app/notes.tsx)
    // These are NOT tab screens - they are the save screens reached from share screen
    // Tab screens (tabs)/gallery and (tabs)/documents should allow share navigation
    const isOnSaveScreen = (!isOnTabs && currentPath.includes("gallery")) || 
                           (!isOnTabs && currentPath.includes("documents")) || 
                           (!isOnTabs && currentPath.includes("notes"));
    
    // Check if we just navigated to a tab screen (like (tabs)/gallery) after saving
    // This happens when user saves and is redirected to tabs
    const justNavigatedToTabs = !prevSegmentsRef.current.some(
      (s: string | number) => String(s).includes("(tabs)")
    ) && isOnTabs;
    
    // If we're on a tab screen that's not the index (like gallery or documents),
    // and we just navigated there, it might be after saving - don't navigate to share
    const isOnSpecificTab = isOnTabs && currentPath !== "(tabs)" && !currentPath.includes("index");
    const mightBeAfterSave = isOnSpecificTab && justNavigatedToTabs;
    
    // Clear the "just saved" flag after 1 second
    if (justSavedRef.current) {
      setTimeout(() => {
        justSavedRef.current = false;
      }, 1000);
    }
    
    // Only clear if we navigated away from share screen to tabs/home, not to save screens
    // Don't clear if we just navigated to tabs after saving (user explicitly navigated there)
    const navigatedToHome = justLeftShareScreen && isOnTabs && !isOnSaveScreen && !justNavigatedToTabs && !mightBeAfterSave;

    // Update previous segments for next check
    prevSegmentsRef.current = [...segments];

    // Only navigate if we have a VALID share intent with items
    // Check for both existence and non-empty items array
    const hasValidShareIntent =
      shareIntent &&
      shareIntent.items &&
      Array.isArray(shareIntent.items) &&
      shareIntent.items.length > 0;

    console.log("[ShareIntentHandler] Navigation check:", {
      isLoading,
      hasShareIntent: !!shareIntent,
      hasItems: (shareIntent?.items?.length ?? 0) > 0,
      hasValidShareIntent,
      hasNativeShareIntent,
      isOnShareScreen,
      isOnTabs,
      currentPath,
      error,
      justLeftShareScreen,
      navigatedToHome,
      isOnSaveScreen,
    });

    // If user just navigated away from share screen to home (not to a save screen),
    // clear the share intent to prevent re-navigation
    // Don't clear if navigating to save screens (app/gallery.tsx, app/documents.tsx, app/notes.tsx)
    // because those screens need access to the share intent
    if (navigatedToHome && hasValidShareIntent) {
      console.log(
        "[ShareIntentHandler] User navigated from share screen to home, clearing share intent to prevent re-navigation"
      );
      clearShareIntent();
      return; // Don't navigate - user explicitly left the share screen for home
    }

    // Navigate to share screen ONLY if:
    // 1. We have a valid share intent with items
    // 2. It's from a NATIVE share (not just loaded from storage)
    // 3. We're not already on the share screen
    // 4. We're not on a save screen (app/gallery.tsx, app/documents.tsx, app/notes.tsx)
    // 5. We didn't just save (prevent re-navigation after saving)
    // Note: Tab screens (tabs)/gallery and (tabs)/documents should allow share navigation
    // Note: We navigate to tabs first if needed, then to share
    if (
      hasValidShareIntent &&
      hasNativeShareIntent &&
      !isOnShareScreen &&
      !isOnSaveScreen &&
      !justSavedRef.current &&
      !mightBeAfterSave
    ) {
      try {
        console.log(
          "[ShareIntentHandler] Navigating to share screen, current segments:",
          segments
        );

        // If we're not on tabs yet, navigate to tabs first, then to share
        // This ensures tabs are always in the stack
        if (!isOnTabs) {
          console.log(
            "[ShareIntentHandler] Not on tabs, navigating to tabs first"
          );
          // First ensure we're on tabs
          router.replace("/(tabs)");
          // Then push to share (small delay to let tabs mount)
          setTimeout(() => {
            try {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              router.push("/share" as any);
              console.log(
                "[ShareIntentHandler] Successfully navigated to share screen"
              );
            } catch (error) {
              console.warn(
                "[ShareIntentHandler] Navigation to share after tabs failed:",
                error
              );
            }
          }, 100);
        } else {
          // We're already on tabs, just push to share
          console.log("[ShareIntentHandler] Already on tabs, pushing to share");
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          router.push("/share" as any);
          console.log(
            "[ShareIntentHandler] Successfully pushed to share screen"
          );
        }
      } catch (error) {
        console.warn(
          "[ShareIntentHandler] Navigation to share screen failed:",
          error
        );
      }
    } else {
      if (!hasValidShareIntent) {
        console.log(
          "[ShareIntentHandler] No valid share intent, staying on current screen"
        );
      }
      if (isOnShareScreen) {
        console.log(
          "[ShareIntentHandler] Already on share screen, no navigation needed"
        );
      }
      if (!isOnTabs) {
        console.log(
          "[ShareIntentHandler] Not on tabs, skipping navigation to share screen"
        );
      }
    }
  }, [
    shareIntent,
    isLoading,
    error,
    segments,
    router,
    hasNativeShareIntent,
    clearShareIntent,
  ]);

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <ShareIntentHandler />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="modal"
          options={{ presentation: "modal", title: "Modal" }}
        />
        <Stack.Screen
          name="share"
          options={{
            presentation: "card", // Card presentation allows proper stack navigation
            title: "Shared Content",
            headerShown: true,
            headerBackTitle: "Back",
            gestureEnabled: true, // Enable swipe back gesture (iOS)
            animation: "default",
            // Ensure the screen can be dismissed
            animationTypeForReplace: "pop",
          }}
        />
        <Stack.Screen
          name="gallery"
          options={{
            presentation: "card",
            title: "Save to Gallery",
            headerShown: true,
            headerBackTitle: "Back",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="documents"
          options={{
            presentation: "card",
            title: "Save to Documents",
            headerShown: true,
            headerBackTitle: "Back",
            gestureEnabled: true,
          }}
        />
        <Stack.Screen
          name="notes"
          options={{
            presentation: "card",
            title: "Save to Notes",
            headerShown: true,
            headerBackTitle: "Back",
            gestureEnabled: true,
          }}
        />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
