# Share Intent Quick Reference

A quick checklist and code snippets for implementing share intent in future projects.

## Quick Setup Checklist

- [ ] Install: `expo-share-intent`, `expo-file-system`, `expo-linking`, `patch-package`
- [ ] Add `postinstall` script to `package.json`: `"postinstall": "patch-package"`
- [ ] Configure `app.json` with `expo-share-intent` plugin
- [ ] Set unique app `scheme` in `app.json`
- [ ] Copy files: `types/share.ts`, `hooks/use-share-intent.ts`, `app/share.tsx`
- [ ] Update `app/_layout.tsx` with `ShareIntentHandler` and share route
- [ ] Prebuild: `npx expo prebuild --clean`
- [ ] **iOS Only:** Update `ios/ShareExtension/ShareExtension-Info.plist` activation rule (see IOS_SHARE_SETUP.md)
- [ ] Verify `AndroidManifest.xml` has intent filters (Android)
- [ ] Build: `npx expo run:android` or `npx expo run:ios`

## Essential Code Snippets

### app.json Configuration

```json
{
  "expo": {
    "scheme": "your-app-scheme",
    "plugins": [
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

### Using Share Intent in Components

```typescript
import { useShareIntent } from "@/hooks/use-share-intent";

function MyComponent() {
  const { shareIntent, isLoading, error, clearShareIntent } = useShareIntent();

  // Check if there's a share intent
  if (shareIntent) {
    console.log("Shared items:", shareIntent.items);
    // Process shared content
  }

  // Clear share intent
  const handleClear = () => {
    clearShareIntent();
  };
}
```

### Navigation Pattern

```typescript
// Navigate to share screen
router.push("/share");

// Navigate home from share screen (clears intent first)
clearShareIntent();
router.replace("/(tabs)");
```

## Key Points to Remember

1. **Requires Development Build**: Share Intent doesn't work in Expo Go
2. **Clear on Navigate**: Always clear share intent when user navigates away
3. **Prevent Re-Navigation**: Check if user just left share screen before navigating
4. **State Persistence**: Share intent is saved to storage, load when needed
5. **Content URIs**: Android uses `content://` URIs, copy to app directory for access

## Common Issues & Quick Fixes

| Issue                 | Solution                                                      |
| --------------------- | ------------------------------------------------------------- |
| App not in share menu | **iOS:** Update activation rule in `ShareExtension-Info.plist`<br>**Android:** Rebuild: `npx expo prebuild --clean && npx expo run:android` |
| iOS: Only appears for URLs | Update `NSExtensionActivationRule` to include images, files, text (see IOS_SHARE_SETUP.md) |
| Empty share screen    | Check logs, ensure `loadLastShareIntent()` is called          |
| Navigation loop       | Clear intent in `handleGoHome()` and detect navigation away   |
| Content URI errors    | Use `expo-file-system/legacy` and copy files to app directory |

## File Locations Reference

- **Types**: `types/share.ts`
- **Hook**: `hooks/use-share-intent.ts`
- **Screen**: `app/share.tsx`
- **Handler**: `app/_layout.tsx` (ShareIntentHandler component)
- **Config**: `app.json`, `android/app/src/main/AndroidManifest.xml`
