# Atracktive
A Simple Webview based android Music Player using Capacitor made for a college assignment
The Final Application is built and deployed using android studio

# :clipboard: Requirements
1. Java version 21
2. Android Studio Panda version 4 (2025.3.4 is what i use)
3. Ionic cli (install via npm)

# :hammer_and_wrench: Setup

### Setup base project

Create a new empty project, this must be run inside cmd, not powershell.

```cmd
ionic start Atracktive blank --type react
cd Atracktive
ionic cap add android
ionic cap sync
ionic cap build android
```

### Install Dependencies

```npm
npm install @capacitor-community/sqlite
npm install @capacitor/filesystem
npm install @odion-cloud/capacitor-mediastore --legacy-peer-deps
npx cap sync
```

### Modify plugin
replace the files inside node_modules/@odion-cloud with the files inside modified-plugin/
then

```cmd
ionic cap build android
```
And you're set to go!
