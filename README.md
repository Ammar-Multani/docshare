# DocShare App

A React Native app built with Expo that supports receiving shared content (images, text, URLs, files) from external applications.

## Features

- ✅ Receive shared content from external apps
- ✅ Support for images, text, URLs, and files
- ✅ Works on Android and iOS
- ✅ Automatic navigation to share screen
- ✅ Clean navigation back to app

## Documentation

For detailed implementation guide on share intent functionality, see:

- **[Share Intent Implementation Guide](./docs/SHARE_INTENT_IMPLEMENTATION.md)** - Complete documentation
- **[Quick Reference](./docs/SHARE_INTENT_QUICK_REFERENCE.md)** - Quick setup checklist and snippets
- **[iOS Share Extension Setup](./docs/IOS_SHARE_SETUP.md)** - Native iOS configuration steps

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npx expo start

# Run on Android (requires development build for share intent)
npx expo run:android

# Run on iOS (requires development build for share intent)
npx expo run:ios
```

**Note:** Share Intent functionality requires a development build and does not work in Expo Go.

## Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **app-example** directory and create a blank **app** directory where you can start developing.

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
