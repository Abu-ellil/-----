@echo off
echo 🔧 Fixing TurboModuleRegistry and react-native-maps issues...

echo 🛑 Stopping Metro bundler...
npx react-native kill

echo 🧹 Clearing Metro cache...
npx react-native start --reset-cache

echo ✅ Done! Please restart your app or run:
echo    npx expo start
echo.
echo If you still see the error, try:
echo    npx expo install --fix
echo    npx expo start --clear

pause