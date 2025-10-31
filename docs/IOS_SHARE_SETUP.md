# iOS Share Extension Setup Guide

This guide covers the native steps needed for your app to appear in the iOS share menu.

## Quick Overview

The `expo-share-intent` plugin **automatically** creates and configures a Share Extension for iOS. However, you need to build the native iOS project first.

## Step-by-Step Instructions

### 1. Generate iOS Native Project

Since `expo-share-intent` requires native code, you must first generate the iOS project:

```bash
# Clean and generate iOS native code
npx expo prebuild --clean --platform ios
```

This will:

- Create the `ios/` directory with your Xcode project
- Automatically configure the Share Extension
- Set up all necessary configuration files

### 2. Build and Run the App

```bash
# Build and run on iOS device/simulator
npx expo run:ios
```

**⚠️ Important:** Share Extensions do NOT work in Expo Go. You must use a development build.

### 3. Verify Share Extension Creation

After prebuild, check that the Share Extension was created:

1. Open `ios/` folder in Xcode:

   ```bash
   open ios/*.xcworkspace
   ```

2. In Xcode, you should see:
   - Your main app target (e.g., `docshare`)
   - A Share Extension target (e.g., `ShareExtension` - the name you specified in `app.json`)

### 4. ⚠️ IMPORTANT: Update Share Extension Activation Rule

**Critical Step:** The `expo-share-intent` plugin creates a Share Extension with a default activation rule that only supports web URLs. To make your extension appear for images, text, and files, you **must** update the activation rule.

**After running `npx expo prebuild`, edit `ios/ShareExtension/ShareExtension-Info.plist`:**

Find the `NSExtensionActivationRule` dictionary and update it to:

```xml
<key>NSExtensionActivationRule</key>
<dict>
  <key>NSExtensionActivationSupportsImageWithMaxCount</key>
  <integer>50</integer>
  <key>NSExtensionActivationSupportsMovieWithMaxCount</key>
  <integer>50</integer>
  <key>NSExtensionActivationSupportsFileWithMaxCount</key>
  <integer>50</integer>
  <key>NSExtensionActivationSupportsWebURLWithMaxCount</key>
  <integer>1</integer>
  <key>NSExtensionActivationSupportsWebPageWithMaxCount</key>
  <integer>1</integer>
  <key>NSExtensionActivationSupportsText</key>
  <true/>
</dict>
```

This ensures your extension appears in the share menu for:
- ✅ Images (up to 50)
- ✅ Videos (up to 50)
- ✅ Files (up to 50)
- ✅ URLs and web pages
- ✅ Text content

**Note:** If you run `npx expo prebuild --clean` again, this file will be regenerated and you'll need to update the activation rule again. Consider keeping a backup or adding this to a post-prebuild script.

### 5. Verify Configuration (If Needed)

The plugin should have automatically configured everything, but you can verify:

#### Check `ios/ShareExtension/Info.plist`:

The `NSExtension` dictionary should be configured with:

- `NSExtensionPointIdentifier`: `com.apple.share-services`
- `NSExtensionPrincipalClass`: Should point to the Share Extension view controller
- `NSExtensionActivationRule`: Should support the content types you specified (text, url, image, file)

#### Check Bundle Identifier:

- Main app: `com.aamultani.docshare` (or your bundle ID)
- Share Extension: `com.aamultani.docshare.share-extension` (should be `<main-app-id>.share-extension`)

### 6. Enable App Groups (If Needed)

If you need to share data between the main app and Share Extension (optional, but recommended):

1. In Xcode, select your **main app target**
2. Go to **Signing & Capabilities** tab
3. Click **+ Capability** → Add **App Groups**
4. Add a group: `group.com.aamultani.docshare` (or your own)

5. Repeat for the **Share Extension target** with the same App Group name

**Note:** This is already configured by the `expo-share-intent` plugin with the App Group `group.com.aamultani.docshare` (or your configured group).

### 7. Test the Share Extension

1. Build and install the app on a physical device (Share Extensions work best on real devices)
2. Open Safari (or any app with share functionality)
3. Share a URL, image, or text
4. Your app should appear in the share menu

## Troubleshooting

### App Doesn't Appear in Share Menu

**Check 1: Verify Share Extension exists**

```bash
# Check if ShareExtension folder exists
ls -la ios/ShareExtension/
```

**Check 2: Verify Info.plist configuration**

- Open `ios/ShareExtension/ShareExtension-Info.plist` (or view as source code)
- Ensure `NSExtensionPointIdentifier` is set to `com.apple.share-services`
- **CRITICAL:** Verify `NSExtensionActivationRule` includes support for images, files, and text (not just web URLs)
- The activation rule should have:
  - `NSExtensionActivationSupportsImageWithMaxCount`
  - `NSExtensionActivationSupportsFileWithMaxCount`
  - `NSExtensionActivationSupportsText`
  
  If these are missing, your extension will only appear for web URLs. See step 4 above.

**Check 3: Clean and rebuild**

```bash
cd ios
xcodebuild clean
cd ..
npx expo run:ios
```

**Check 4: Check device logs**

- In Xcode, open **Window** → **Devices and Simulators**
- Select your device → View logs
- Look for any Share Extension errors

### Share Extension Crashes

1. **Check entitlements:**

   - Ensure App Groups are configured correctly
   - Check that bundle identifiers match

2. **Verify permissions:**

   - Check `Info.plist` for required usage descriptions
   - Your `app.json` already includes photo library permissions

3. **Check logs:**
   ```bash
   # View device logs
   xcrun simctl spawn booted log stream --predicate 'processImagePath contains "ShareExtension"'
   ```

### Common Issues

**Issue:** "No module named 'ShareExtension'"

- **Solution:** Run `npx expo prebuild --clean` again

**Issue:** Extension appears but doesn't work

- **Solution:** Ensure you're using a development build, not Expo Go

**Issue:** Share Extension target missing

- **Solution:** The plugin should create it automatically. Try:
  ```bash
  npx expo prebuild --clean --platform ios
  ```

## Configuration Reference

Your current `app.json` configuration:

```json
{
  "expo": {
    "scheme": "docshare",
    "ios": {
      "infoPlist": {
        "NSPhotoLibraryUsageDescription": "This app needs access to your photo library to receive shared images.",
        "NSPhotoLibraryAddUsageDescription": "This app needs access to save images to your photo library."
      }
    },
    "plugins": [
      [
        "expo-share-intent",
        {
          "ios": {
            "shareExtensionName": "ShareExtension"
          },
          "contentTypes": ["text", "url", "image", "file"]
        }
      ]
    ]
  }
}
```

This configuration tells the plugin to:

- Create a Share Extension named "ShareExtension"
- Support text, URLs, images, and files
- Use "docshare" as the app scheme

## Additional Resources

- [expo-share-intent GitHub](https://github.com/achorein/expo-share-intent)
- [Apple Share Extension Documentation](https://developer.apple.com/documentation/social)
- [iOS App Extensions Guide](https://developer.apple.com/library/archive/documentation/General/Conceptual/ExtensibilityPG/)

## Summary Checklist

- [ ] Run `npx expo prebuild --clean --platform ios`
- [ ] **Update `ios/ShareExtension/ShareExtension-Info.plist` activation rule** (see step 4)
- [ ] Verify Share Extension target exists in Xcode
- [ ] Build with `npx expo run:ios` (not Expo Go)
- [ ] Test sharing from Safari to your app
- [ ] Test sharing an image from Photos app
- [ ] Test sharing text from Notes app
- [ ] Verify app appears in share menu for all content types

## Next Steps

Once the Share Extension is working:

1. Test sharing different content types (images, text, URLs, files)
2. Verify your `useShareIntent` hook receives the data correctly
3. Test navigation to your share screen

If you encounter any issues, check the troubleshooting section above or review the Xcode project logs.
