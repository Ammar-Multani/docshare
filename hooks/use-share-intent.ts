import {
  ShareContentType,
  ShareIntent,
  ShareIntentState,
  SharedItem,
} from "@/types/share";
import * as FileSystem from "expo-file-system/legacy";
import * as Linking from "expo-linking";
import {
  ShareIntent as NativeShareIntent,
  useShareIntent as useShareIntentNative,
} from "expo-share-intent";
import { useCallback, useEffect, useRef, useState } from "react";

const SHARE_STORAGE_KEY = "last_share_intent";

function parseUrlForShare(url: string): ShareIntent | null {
  try {
    const parsed = Linking.parse(url);
    const { queryParams, hostname, path } = parsed;

    if (hostname === "share" || path === "share") {
      const items: SharedItem[] = [];

      // Handle text share
      if (queryParams?.text) {
        const text = Array.isArray(queryParams.text)
          ? queryParams.text[0]
          : queryParams.text;
        items.push({
          type: ShareContentType.TEXT,
          content: decodeURIComponent(text),
        });
      }

      // Handle image/file URIs
      if (queryParams?.uri) {
        const uris = Array.isArray(queryParams.uri)
          ? queryParams.uri
          : [queryParams.uri];
        uris.forEach((uri: string) => {
          const decodedUri = decodeURIComponent(uri);
          const mimeType = queryParams?.mimeType as string | undefined;
          const fileName = queryParams?.fileName as string | undefined;

          // Determine type based on MIME type or URI
          let type: ShareContentType = ShareContentType.FILE;
          if (mimeType?.startsWith("image/")) {
            type = ShareContentType.IMAGE;
          } else if (
            mimeType === "text/plain" &&
            decodedUri.startsWith("http")
          ) {
            type = ShareContentType.URL;
          }

          items.push({
            type,
            content: decodedUri,
            mimeType,
            fileName,
          });
        });
      }

      if (items.length === 0) {
        return null;
      }

      return {
        type: items.length > 1 ? ShareContentType.MULTIPLE : items[0].type,
        items,
        timestamp: Date.now(),
      };
    }

    return null;
  } catch (error) {
    console.error("Error parsing share URL:", error);
    return null;
  }
}

async function processSharedFile(uri: string): Promise<SharedItem | null> {
  try {
    // For Android content:// URIs or iOS file:// URIs, we need to copy to app directory
    if (uri.startsWith("content://") || uri.startsWith("file://")) {
      // Get file info
      const fileInfo = await FileSystem.getInfoAsync(uri);
      if (!fileInfo.exists) {
        return null;
      }

      // Copy to app's document directory for persistent access
      const fileName = uri.split("/").pop() || `shared_${Date.now()}`;
      const destinationUri = `${FileSystem.documentDirectory || ""}${fileName}`;

      try {
        if (FileSystem.documentDirectory) {
          await FileSystem.copyAsync({
            from: uri,
            to: destinationUri,
          });
        } else {
          throw new Error("Document directory not available");
        }

        // Get file size
        const fileSize = fileInfo.size || 0;

        // Determine MIME type from extension or default
        let mimeType = "application/octet-stream";
        const extension = fileName.split(".").pop()?.toLowerCase();
        if (
          extension === "jpg" ||
          extension === "jpeg" ||
          extension === "png" ||
          extension === "gif" ||
          extension === "webp"
        ) {
          mimeType = `image/${extension === "jpg" ? "jpeg" : extension}`;
        }

        let type: ShareContentType = ShareContentType.FILE;
        if (mimeType.startsWith("image/")) {
          type = ShareContentType.IMAGE;
        }

        return {
          type,
          content: destinationUri,
          mimeType,
          fileName,
          fileSize,
        };
      } catch (copyError) {
        console.error("Error copying file:", copyError);
        // Fallback: use original URI
        return {
          type: ShareContentType.FILE,
          content: uri,
          mimeType: "application/octet-stream",
          fileName,
        };
      }
    }

    // For regular URLs, check if it's an image URL
    if (uri.startsWith("http://") || uri.startsWith("https://")) {
      const isImage = /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(uri);
      return {
        type: isImage ? ShareContentType.IMAGE : ShareContentType.URL,
        content: uri,
        fileName: uri.split("/").pop()?.split("?")[0],
      };
    }

    return {
      type: ShareContentType.TEXT,
      content: uri,
    };
  } catch (error) {
    console.error("Error processing shared file:", error);
    return null;
  }
}

function convertNativeShareIntent(
  nativeIntent: NativeShareIntent | null
): ShareIntent | null {
  if (!nativeIntent) {
    console.log("convertNativeShareIntent: nativeIntent is null");
    return null;
  }

  console.log(
    "convertNativeShareIntent: Received native intent:",
    JSON.stringify(nativeIntent, null, 2)
  );

  const items: SharedItem[] = [];

  // Handle text
  if (nativeIntent.text && nativeIntent.text.trim().length > 0) {
    items.push({
      type: ShareContentType.TEXT,
      content: nativeIntent.text,
    });
  }

  // Handle web URL
  if (nativeIntent.webUrl && nativeIntent.webUrl.trim().length > 0) {
    items.push({
      type: ShareContentType.URL,
      content: nativeIntent.webUrl,
    });
  }

  // Handle files - check both null and empty array
  if (
    nativeIntent.files &&
    Array.isArray(nativeIntent.files) &&
    nativeIntent.files.length > 0
  ) {
    nativeIntent.files.forEach((file) => {
      if (!file || !file.path) {
        console.warn(
          "convertNativeShareIntent: Skipping file without path:",
          file
        );
        return;
      }

      let type: ShareContentType = ShareContentType.FILE;
      const mimeType = file.mimeType || "";
      if (mimeType.startsWith("image/")) {
        type = ShareContentType.IMAGE;
      }

      items.push({
        type,
        content: file.path,
        mimeType: mimeType || undefined,
        fileName: file.fileName || undefined,
        fileSize: file.size || undefined,
      });
    });
  }

  // Also check the type field for hints
  if (items.length === 0 && nativeIntent.type) {
    console.log(
      "convertNativeShareIntent: No items found but type is:",
      nativeIntent.type
    );
    // If we have a type but no items, the intent might be in a different format
    // Check if files might be in a different property
    if (nativeIntent.type === "media" || nativeIntent.type === "file") {
      console.warn(
        "convertNativeShareIntent: Type indicates media/file but no files found"
      );
    }
  }

  if (items.length === 0) {
    console.warn(
      "convertNativeShareIntent: No items could be extracted from share intent"
    );
    return null;
  }

  const result: ShareIntent = {
    type: items.length > 1 ? ShareContentType.MULTIPLE : items[0].type,
    items,
    timestamp: Date.now(),
  };

  console.log(
    "convertNativeShareIntent: Successfully converted to:",
    JSON.stringify(result, null, 2)
  );
  return result;
}

export function useShareIntent() {
  const nativeShareIntent = useShareIntentNative({
    resetOnBackground: false,
  });

  const [state, setState] = useState<ShareIntentState>({
    shareIntent: null,
    isLoading: false,
    error: null,
  });

  const processShareIntent = useCallback(async (url: string | null) => {
    if (!url) return;

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      // Try parsing as URL scheme first
      let shareIntent = parseUrlForShare(url);

      // If not a URL scheme, try processing as direct file URI
      if (
        !shareIntent &&
        (url.startsWith("content://") || url.startsWith("file://"))
      ) {
        const item = await processSharedFile(url);
        if (item) {
          shareIntent = {
            type: item.type,
            items: [item],
            timestamp: Date.now(),
          };
        }
      }

      if (shareIntent) {
        // Process all file items to copy them to app directory
        const processedItems = await Promise.all(
          shareIntent.items.map(async (item) => {
            if (
              item.content.startsWith("content://") ||
              item.content.startsWith("file://")
            ) {
              const processed = await processSharedFile(item.content);
              return processed || item;
            }
            return item;
          })
        );

        shareIntent.items = processedItems.filter(
          (item): item is SharedItem => item !== null
        );

        // Save to storage for persistence
        try {
          if (FileSystem.documentDirectory) {
            await FileSystem.writeAsStringAsync(
              `${FileSystem.documentDirectory}${SHARE_STORAGE_KEY}.json`,
              JSON.stringify(shareIntent)
            );
          }
        } catch (storageError) {
          console.warn("Could not save share intent to storage:", storageError);
        }

        setState({
          shareIntent,
          isLoading: false,
          error: null,
        });
      } else {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: "Could not parse share intent",
        }));
      }
    } catch (error) {
      console.error("Error processing share intent:", error);
      setState({
        shareIntent: null,
        isLoading: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }, []);

  const loadLastShareIntent = useCallback(async () => {
    try {
      if (FileSystem.documentDirectory) {
        const fileUri = `${FileSystem.documentDirectory}${SHARE_STORAGE_KEY}.json`;
        const fileInfo = await FileSystem.getInfoAsync(fileUri);

        if (fileInfo.exists) {
          console.log("[useShareIntent] Loading share intent from storage");
          const content = await FileSystem.readAsStringAsync(fileUri);
          const shareIntent = JSON.parse(content) as ShareIntent;
          console.log(
            "[useShareIntent] Successfully loaded share intent from storage:",
            {
              type: shareIntent.type,
              itemsCount: shareIntent.items?.length,
            }
          );
          // Clear error when successfully loading from storage
          setState((prev) => ({
            ...prev,
            shareIntent,
            error: null, // Clear any previous errors
            isLoading: false,
          }));
        } else {
          console.log("[useShareIntent] No stored share intent found");
        }
      }
    } catch (error) {
      console.warn("[useShareIntent] Could not load last share intent:", error);
    }
  }, []);

  // Track previous native share intent to detect new shares
  const prevNativeIntentRef = useRef<any>(null);

  // Convert native share intent when it changes
  useEffect(() => {
    console.log("Share intent state:", {
      isReady: nativeShareIntent.isReady,
      hasShareIntent: nativeShareIntent.hasShareIntent,
      error: nativeShareIntent.error,
      shareIntent: nativeShareIntent.shareIntent,
    });

    if (nativeShareIntent.isReady && nativeShareIntent.hasShareIntent) {
      // Check if this is a NEW share intent (different from previous)
      const isNewShare = 
        !prevNativeIntentRef.current ||
        JSON.stringify(prevNativeIntentRef.current) !== JSON.stringify(nativeShareIntent.shareIntent);
      
      // Update ref to track this native intent
      prevNativeIntentRef.current = nativeShareIntent.shareIntent;

      // Process the conversion
      const processConversion = async () => {
        // If this is a new share, clear any existing share intent from state first
        if (isNewShare) {
          console.log("[useShareIntent] Detected NEW native share intent, clearing old state");
          // Clear old share intent immediately
          setState({
            shareIntent: null,
            isLoading: true,
            error: null,
          });
          // Small delay to ensure state is cleared before processing new intent
          // This prevents race conditions where old share intent is still visible
          await new Promise(resolve => setTimeout(resolve, 100));
        } else {
          setState((prev) => ({ ...prev, isLoading: true }));
        }

        const convertedIntent = convertNativeShareIntent(
          nativeShareIntent.shareIntent
        );

        if (convertedIntent) {
          // Save to storage
          const saveIntent = async () => {
            try {
              if (FileSystem.documentDirectory) {
                await FileSystem.writeAsStringAsync(
                  `${FileSystem.documentDirectory}${SHARE_STORAGE_KEY}.json`,
                  JSON.stringify(convertedIntent)
                );
              }
            } catch (error) {
              console.warn("Could not save share intent:", error);
            }
          };
          await saveIntent();

          // If we successfully converted the intent, ignore the native error
          // The native error about absoluteFilePath is not critical - we have the content URI
          console.log(
            "[useShareIntent] Successfully converted native share intent, setting state"
          );
          setState({
            shareIntent: convertedIntent,
            isLoading: false,
            error: null, // Clear error since we have valid share intent
          });
          console.log("[useShareIntent] State set with share intent:", {
            type: convertedIntent.type,
            itemsCount: convertedIntent.items.length,
          });
        } else {
          // If conversion failed, try to provide more helpful error
          const errorMsg = nativeShareIntent.shareIntent
            ? "Could not parse share intent. Please check the console for details."
            : "No share intent data received.";
          console.warn(
            "[useShareIntent] Failed to convert native share intent:",
            errorMsg
          );
          // Only set error if we don't have an existing valid share intent
          setState((prev) => {
            // If we already have a valid share intent, keep it and don't override with error
            if (prev.shareIntent) {
              console.log(
                "[useShareIntent] Keeping existing share intent despite conversion failure"
              );
              return { ...prev, isLoading: false, error: null }; // Clear error if we have share intent
            }
            return {
              shareIntent: null,
              isLoading: false,
              error: errorMsg,
            };
          });
        }
      };

      processConversion();
    } else if (nativeShareIntent.isReady && !nativeShareIntent.hasShareIntent) {
      // Native intent has been reset/cleared
      // Reset the ref so we can detect the next new share
      prevNativeIntentRef.current = null;
      
      // If we already have a share intent in state, don't clear it
      // This can happen when navigating to share screen after native intent resets
      setState((prev) => {
        // If we already have a share intent, keep it and clear any errors
        // Only clear loading state
        if (prev.shareIntent) {
          console.log(
            "[useShareIntent] Native intent cleared but we have state, keeping it and clearing errors"
          );
          return { ...prev, isLoading: false, error: null }; // Clear errors when we have valid share intent
        }
        // Otherwise, just clear loading (don't auto-load from storage on app launch)
        return { ...prev, isLoading: false };
      });
    }

    // Handle native errors - but ignore absoluteFilePath errors since they're non-critical
    // Content URIs work fine with expo-image and other libraries
    if (nativeShareIntent.error) {
      const isAbsolutePathError =
        nativeShareIntent.error.includes("absoluteFilePath") ||
        nativeShareIntent.error.includes("FileNotFoundException");

      // Only set error if:
      // 1. It's not an absoluteFilePath error (those are non-critical warnings)
      // 2. We haven't successfully converted an intent (if we have one, ignore the error)
      if (!isAbsolutePathError) {
        setState((prev) => {
          // Don't override if we have a valid share intent - clear the error instead
          if (prev.shareIntent) {
            console.log(
              "[useShareIntent] Ignoring native error because we have valid share intent"
            );
            return { ...prev, error: null, isLoading: false }; // Clear error if we have share intent
          }
          return {
            ...prev,
            error: nativeShareIntent.error,
            isLoading: false,
          };
        });
      } else {
        // Even for absoluteFilePath errors, clear them if we have a valid share intent
        setState((prev) => {
          if (prev.shareIntent) {
            return { ...prev, error: null }; // Clear non-critical errors if we have share intent
          }
          return prev;
        });
      }
    }
  }, [
    nativeShareIntent.isReady,
    nativeShareIntent.hasShareIntent,
    nativeShareIntent.shareIntent,
    nativeShareIntent.error,
    loadLastShareIntent,
  ]);

  // Also listen for URL-based shares as fallback
  useEffect(() => {
    Linking.getInitialURL()
      .then((url: string | null) => {
        if (url && !nativeShareIntent.hasShareIntent) {
          processShareIntent(url);
        }
      })
      .catch((error: unknown) => {
        console.error("Error getting initial URL:", error);
      });

    const subscription = Linking.addEventListener("url", (event) => {
      if (!nativeShareIntent.hasShareIntent) {
        processShareIntent(event.url);
      }
    });

    return () => {
      subscription.remove();
    };
  }, [processShareIntent, nativeShareIntent.hasShareIntent]);

  const clearShareIntent = useCallback(async () => {
    console.log(
      "[useShareIntent] clearShareIntent called - clearing all share intent data"
    );
    try {
      if (FileSystem.documentDirectory) {
        const fileUri = `${FileSystem.documentDirectory}${SHARE_STORAGE_KEY}.json`;
        await FileSystem.deleteAsync(fileUri, { idempotent: true });
        console.log("[useShareIntent] Deleted share intent storage file");
      }
    } catch (error) {
      console.warn(
        "[useShareIntent] Could not delete share intent file:",
        error
      );
    }
    // Clear native share intent - pass true to reset it immediately
    console.log("[useShareIntent] Resetting native share intent");
    nativeShareIntent.resetShareIntent(true);
    // Reset the ref to allow detecting new shares
    prevNativeIntentRef.current = null;
    // Clear state immediately
    setState({
      shareIntent: null,
      isLoading: false,
      error: null,
    });
    console.log("[useShareIntent] Share intent cleared from state");
  }, [nativeShareIntent]);

  return {
    ...state,
    processShareIntent,
    clearShareIntent,
    reloadShareIntent: loadLastShareIntent,
    // Expose native share intent flag to determine if this is a NEW share vs loaded from storage
    hasNativeShareIntent: nativeShareIntent.hasShareIntent,
  };
}
