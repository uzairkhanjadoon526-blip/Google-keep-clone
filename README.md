# Daily Task Tracker

A clean, beginner friendly to do list app built with HTML, CSS, and JavaScript.

## Features

- Add tasks with the form or Enter key
- Mark tasks complete
- Delete individual tasks
- Filter by all, open, or done
- Clear all completed tasks
- Save tasks in the browser with localStorage
- Responsive layout for phones and desktops
- Build an Android APK automatically with GitHub Actions

## Run locally

Open `www/index.html` in a browser. No installation or build step is required.

## Build the Android APK

Every push to the `main` branch starts the **Build Android APK** workflow on GitHub. You can also start it manually from the repository's **Actions** tab.

When the workflow finishes:

1. Open the workflow run.
2. Scroll to **Artifacts**.
3. Download `daily-task-tracker-debug-apk`.
4. Extract the ZIP and install `app-debug.apk` on an Android phone.

The APK is a debug build for personal testing. It is not signed for Play Store release.

## Publish to GitHub

This project is published at:

https://github.com/uzairkhanjadoon526-blip/daily-task-tracker
