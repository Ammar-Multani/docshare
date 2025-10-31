# Share Intent Implementation Guide

This document explains how to implement share intent support in an Expo React Native app using Expo Router, allowing the app to receive images, text, URLs, and files from external applications.

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Installation & Setup](#installation--setup)
4. [Configuration](#configuration)
5. [Implementation Details](#implementation-details)
6. [File Structure](#file-structure)
7. [Usage Guide](#usage-guide)
8. [Troubleshooting](#troubleshooting)

## Overview

Share Intent allows your app to receive content (images, text, URLs, files) shared from other applications. When a user shares content and selects your app, it can:

- Receive and process the shared content
- Navigate to a dedicated screen to display the shared content
- Handle multiple content types (text, images, URLs, files)
- Work on both Android and iOS

## Prerequisites

- Expo SDK 54+
- Expo Router v6
- React Native development environment
- Android Studio / Xcode for native builds
- Physical device or emulator (Share Intent doesn't work in Expo Go)

## Installation & Setup

### 1. Install Required Dependencies

```bash
npx expo install expo-share-intent expo-file-system expo-linking expo-router patch-package
```

### 2. Add Post-Install Script

The `expo-share-intent` package requires patches to native modules. Add this to your `package.json`:

```json
{
  "scripts": {
    "postinstall": "patch-package"
  },
  "devDependencies": {
    "patch-package": "^8.0.1"
  }
}
```

### 3. Configure app.json

Add the `expo-share-intent` plugin to your `app.json`:

```json
{
  "expo": {
    "scheme": "your-app-scheme",
    "plugins": [
      "expo-router",
      [
        "expo-share-intent",
        {
          "ios": {
            "shareExtensionName": "ShareExtension"
          },
          "android": {
            "scheme": "your-app-scheme"
          },
          "contentTypes": ["text", "url", "image", "file"]
        }
      ]
    ]
  }
}
```

**Important Notes:**

- Replace `"your-app-scheme"` with your unique app scheme (e.g., `"docshare"`)
- The scheme must match in both the `expo.scheme` field and the plugin configuration
- iOS requires a share extension name (can be any name like "ShareExtension")

### 4. Prebuild and Run

Since `expo-share-intent` requires native code modifications, you must:

```bash
# Clean and rebuild native projects
npx expo prebuild --clean

# Run on device/emulator
npx expo run:android
# or
npx expo run:ios
```

**⚠️ Important:** Share Intent functionality does NOT work in Expo Go. You must use a development build.

## Configuration

### Android Configuration

After prebuild, manually verify/update `android/app/src/main/AndroidManifest.xml`:

```xml
<activity
  android:name=".MainActivity"
  android:exported="true"
  android:launchMode="singleTask"
  ...>

  <!-- Default launcher intent -->
  <intent-filter>
    <action android:name="android.intent.action.MAIN"/>
    <category android:name="android.intent.category.LAUNCHER"/>
  </intent-filter>

  <!-- Deep linking -->
  <intent-filter>
    <action android:name="android.intent.action.VIEW"/>
    <category android:name="android.intent.category.DEFAULT"/>
    <category android:name="android.intent.category.BROWSABLE"/>
    <data android:scheme="your-app-scheme"/>
  </intent-filter>

  <!-- Share Intent: Text -->
  <intent-filter>
    <action android:name="android.intent.action.SEND"/>
    <data android:mimeType="text/plain"/>
    <category android:name="android.intent.category.DEFAULT"/>
  </intent-filter>

  <!-- Share Intent: Images -->
  <intent-filter>
    <action android:name="android.intent.action.SEND"/>
    <data android:mimeType="image/*"/>
    <category android:name="android.intent.category.DEFAULT"/>
  </intent-filter>

  <!-- Share Intent: All Files -->
  <intent-filter>
    <action android:name="android.intent.action.SEND"/>
    <data android:mimeType="*/*"/>
    <category android:name="android.intent.category.DEFAULT"/>
  </intent-filter>

  <!-- Share Intent: Multiple Images -->
  <intent-filter>
    <action android:name="android.intent.action.SEND_MULTIPLE"/>
    <data android:mimeType="image/*"/>
    <category android:name="android.intent.category.DEFAULT"/>
  </intent-filter>

  <!-- Share Intent: Multiple Files -->
  <intent-filter>
    <action android:name="android.intent.action.SEND_MULTIPLE"/>
    <data android:mimeType="*/*"/>
    <category android:name="android.intent.category.DEFAULT"/>
  </intent-filter>
</activity>
```

### iOS Configuration

For iOS, ensure your `app.json` includes:

```json
{
  "expo": {
    "ios": {
      "infoPlist": {
        "NSPhotoLibraryUsageDescription": "This app needs access to your photo library to receive shared images.",
        "NSPhotoLibraryAddUsageDescription": "This app needs access to save images to your photo library."
      }
    }
  }
}
```

#### iOS Native Steps

The `expo-share-intent` plugin automatically creates a Share Extension, but you need to:

1. **Generate iOS native project:**
   ```bash
   npx expo prebuild --clean --platform ios
   ```

2. **Build and run (not Expo Go):**
   ```bash
   npx expo run:ios
   ```

3. **⚠️ CRITICAL: Update Share Extension Activation Rule**
   
   After prebuild, you **must** edit `ios/ShareExtension/ShareExtension-Info.plist` to update the activation rule. The default only supports web URLs. Update `NSExtensionActivationRule` to include:
   - `NSExtensionActivationSupportsImageWithMaxCount` (50)
   - `NSExtensionActivationSupportsFileWithMaxCount` (50)
   - `NSExtensionActivationSupportsText` (true)
   
   Without this, your extension will only appear for web URLs, not images, files, or text.

4. **Verify in Xcode:**
   - Open `ios/*.xcworkspace` in Xcode
   - Check that a `ShareExtension` target exists
   - Verify `ShareExtension-Info.plist` has `NSExtensionPointIdentifier` set to `com.apple.share-services`
   - Verify the activation rule includes support for images, files, and text

5. **Test:**
   - Build on a physical device (recommended)
   - Share content from Safari, Photos, or Notes
   - Your app should appear in the share menu for all content types

**⚠️ Important:** Share Extensions require a development build. They do NOT work in Expo Go.

For detailed iOS setup instructions including the activation rule fix, see [IOS_SHARE_SETUP.md](./IOS_SHARE_SETUP.md).

## Implementation Details

### Architecture Overview

```
┌─────────────────┐
│  External App   │
│   (Shares File) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ expo-share-     │
│ intent (Native) │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ useShareIntent  │
│    Hook         │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│ ShareIntent     │
│   Handler       │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   Share Screen  │
└─────────────────┘
```

### Key Components

#### 1. Type Definitions (`types/share.ts`)

Defines the data structures for share intents:

```typescript
export enum ShareContentType {
  TEXT = "text",
  IMAGE = "image",
  URL = "url",
  FILE = "file",
  MULTIPLE = "multiple",
}

export interface SharedItem {
  type: ShareContentType;
  content: string; // URI or text content
  mimeType?: string;
  fileName?: string;
  fileSize?: number;
}

export interface ShareIntent {
  type: ShareContentType;
  items: SharedItem[];
  timestamp: number;
}
```

#### 2. Share Intent Hook (`hooks/use-share-intent.ts`)

**Key Features:**

- Connects to native `expo-share-intent` module
- Converts native share data to app's format
- Handles file copying for persistent access
- Manages state (loading, error, share intent)
- Persists share intent to storage
- Provides `clearShareIntent()` to reset state

**Important Functions:**

- `convertNativeShareIntent()`: Transforms native format to app format
- `processSharedFile()`: Copies `content://` URIs to app directory
- `loadLastShareIntent()`: Loads share intent from storage
- `clearShareIntent()`: Clears both state and native module

#### 3. Share Intent Handler (`app/_layout.tsx`)

**Purpose:** Automatically navigates to share screen when share intent is detected.

**Key Logic:**

- Only navigates when there's a **NEW native share intent** (not from storage)
- Ensures tabs are in the stack before navigating to share
- Prevents re-navigation when user explicitly navigates away
- Detects when user leaves share screen and clears intent

**Navigation Strategy:**

- If not on tabs: Navigate to tabs first, then push to share
- If on tabs: Push directly to share screen
- Uses `router.push()` to keep tabs in the stack for back navigation

#### 4. Share Screen (`app/share.tsx`)

**Purpose:** Displays the received shared content.

**Features:**

- Shows loading state while processing
- Displays images with preview
- Shows text content
- Displays URLs (clickable)
- Shows file information
- Provides "Go Home" button to navigate back
- Provides "Clear" button to delete shared content
- Automatically loads from storage if state is missing

**Navigation:**

- Uses `router.replace("/(tabs)")` to navigate home
- Clears share intent before navigation to prevent re-navigation loop

### State Management Flow

1. **Share Received** → Native module captures share intent
2. **Hook Processes** → `useShareIntent` converts and saves to state
3. **Handler Detects** → `ShareIntentHandler` sees valid share intent
4. **Navigation** → Navigates to `/share` screen
5. **Display** → Share screen loads and displays content
6. **User Actions** → User views content, then navigates home
7. **Clear** → Share intent is cleared to prevent re-navigation

### Preventing Re-Navigation Loop

The key challenge is preventing the app from automatically navigating back to the share screen after the user explicitly navigates away. Our solution:

1. **Clear on Navigate:** `handleGoHome()` clears share intent before navigating
2. **Detect Navigation Away:** `ShareIntentHandler` detects when user leaves share screen
3. **Prevent Re-Navigation:** If user just left share screen, clear intent and don't navigate

## File Structure

```
your-app/
├── app/
│   ├── _layout.tsx          # Root layout with ShareIntentHandler
│   ├── share.tsx            # Share screen component
│   └── (tabs)/
│       └── index.tsx        # Home screen
├── hooks/
│   └── use-share-intent.ts   # Share intent hook
├── types/
│   └── share.ts              # Type definitions
├── app.json                  # Expo configuration
├── package.json              # Dependencies
└── android/
    └── app/
        └── src/
            └── main/
                └── AndroidManifest.xml  # Android intent filters
```

## Usage Guide

### Basic Implementation

1. **Copy Required Files:**

   - `types/share.ts` - Type definitions
   - `hooks/use-share-intent.ts` - Share intent hook
   - `app/share.tsx` - Share screen
   - Update `app/_layout.tsx` - Add ShareIntentHandler and share route

2. **Configure Your App:**

   - Update `app.json` with your app scheme
   - Run `npx expo prebuild --clean`
   - Verify `AndroidManifest.xml` has intent filters

3. **Test the Implementation:**
   - Build and run on device: `npx expo run:android` or `npx expo run:ios`
   - Share an image from Gallery/Photos app
   - Your app should appear in share menu
   - Selecting your app should navigate to share screen

### Customization

#### Change Share Screen Layout

Edit `app/share.tsx` to customize:

- UI design and styling
- Content display format
- Additional actions (save, share, etc.)

#### Add Additional Content Types

In `hooks/use-share-intent.ts`, update `convertNativeShareIntent()` to handle:

- Videos
- PDFs
- Custom file types

#### Change Navigation Behavior

In `app/_layout.tsx`, modify `ShareIntentHandler`:

- Change navigation method (push vs replace)
- Add delay before navigation
- Navigate to different screens based on content type

### Accessing Share Intent in Other Components

```typescript
import { useShareIntent } from '@/hooks/use-share-intent';

function MyComponent() {
  const { shareIntent, isLoading, error } = useShareIntent();

  if (shareIntent) {
    // Access shared content
    console.log('Shared items:', shareIntent.items);
  }

  return (
    // Your component JSX
  );
}
```

## Troubleshooting

### App Doesn't Appear in Share Menu

**Solutions:**

1. ✅ Ensure you're using a development build (not Expo Go)
2. ✅ Verify `app.json` has the `expo-share-intent` plugin configured
3. ✅ Check `AndroidManifest.xml` has all required intent filters
4. ✅ Rebuild the app: `npx expo prebuild --clean && npx expo run:android`
5. ✅ Uninstall and reinstall the app to refresh intent filters

### Share Screen Shows Empty/No Content

**Solutions:**

1. ✅ Check console logs for conversion errors
2. ✅ Verify file permissions are set correctly
3. ✅ Ensure `expo-file-system` is properly installed
4. ✅ Check that `loadLastShareIntent()` is being called
5. ✅ Verify native share intent has data (check logs)

### Navigation Issues / Re-Navigation Loop

**Solutions:**

1. ✅ Ensure `clearShareIntent()` is called when navigating away
2. ✅ Check that `ShareIntentHandler` detects navigation away correctly
3. ✅ Verify `hasNativeShareIntent` check prevents storage-loaded intents from triggering navigation
4. ✅ Check logs for "just left share screen" detection

### Content URI Access Issues (Android)

**Solutions:**

1. ✅ Use `expo-file-system/legacy` for `FileSystem.documentDirectory`
2. ✅ Copy `content://` URIs to app directory for persistent access
3. ✅ Use `expo-image` for displaying images (handles content URIs well)
4. ✅ Check file permissions in `AndroidManifest.xml`

### iOS Share Extension Not Working

**Solutions:**

1. ✅ Verify `shareExtensionName` is set in plugin config
2. ✅ Check iOS capabilities are enabled in Xcode
3. ✅ Rebuild iOS project: `cd ios && pod install && cd .. && npx expo run:ios`
4. ✅ Test on physical device (simulator may have limitations)

## Key Learnings

### What Works Well

1. **Using expo-share-intent package:** Provides native integration out of the box
2. **State persistence:** Saving to storage allows content to persist after native module resets
3. **File copying:** Copying `content://` URIs to app directory ensures persistent access
4. **Navigation with back button:** Using `router.push()` keeps navigation stack intact

### Common Pitfalls to Avoid

1. **Don't auto-load from storage on app launch** - Only load when needed (e.g., on share screen)
2. **Clear share intent when navigating away** - Prevents re-navigation loops
3. **Check for native share intent, not just storage** - Only auto-navigate for NEW shares
4. **Handle errors gracefully** - Some native errors (like `absoluteFilePath`) are non-critical
5. **Test on real devices** - Share intent doesn't work in Expo Go

## Example: Quick Setup for New Project

```bash
# 1. Install dependencies
npx expo install expo-share-intent expo-file-system expo-linking patch-package

# 2. Add to package.json
npm pkg set scripts.postinstall="patch-package"

# 3. Copy these files:
# - types/share.ts
# - hooks/use-share-intent.ts
# - app/share.tsx
# - Update app/_layout.tsx

# 4. Configure app.json
# Add expo-share-intent plugin with your scheme

# 5. Prebuild and run
npx expo prebuild --clean
npx expo run:android
```

## Summary

This implementation provides a complete share intent solution that:

- ✅ Works on Android and iOS
- ✅ Handles text, images, URLs, and files
- ✅ Navigates automatically to share screen
- ✅ Prevents navigation loops
- ✅ Provides clean navigation back to app
- ✅ Persists share content for viewing

The key to success is properly clearing the share intent when the user navigates away, preventing the handler from creating a re-navigation loop.
