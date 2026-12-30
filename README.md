# window

[Windows x64 installer · 0.1.2 alpha](https://github.com/feath3red/window/raw/main/window-Setup-x64.exe)

English desktop browser built around the installed Microsoft Edge WebView2 Evergreen Runtime and .NET Framework 4.8. The installer is unsigned. Close previous versions before updating. The installer uses a temporary WebView2 session and lets you choose whether to create a desktop shortcut. App files live in %LOCALAPPDATA%/WindowBrowser/App and profile data lives separately in Data. Updates keep the previous app directory as App-*. To uninstall, close window and remove the shortcut and app directories. Deleting Data also destroys your vault.

## First launch

Build For Motion and window are drawn stroke by stroke from Macintosh Skeletal Filled outlines. Select Get started, then choose your theme, tab placement and search engine. Replay the introduction from Settings or open Welcome to window from Tools. Settings accepts local display fonts up to 10 MB for headings and clocks. The handwriting follows fixed paths.

Choose Customize, close the panel and drag widgets. Resize with the lower right handle. Click to edit, pin or duplicate. Use Layers to access overlapping elements. Save named layouts before experimenting. Images are limited to 5 MB each and the entire serialized configuration to 30 million characters.

Ctrl+T, Ctrl+W, Ctrl+L, Ctrl+K, Ctrl+D, Ctrl+H, Ctrl+J and Ctrl+Shift+N. The address bar accepts /history, /settings, /incognito and simple arithmetic. Open two pages and choose the second under Split View in Tools. The address bar refers to the left pane.

## Build

Run ./build.ps1 in PowerShell with .NET SDK 8 and the .NET Framework 4.8 Developer Pack installed. The script downloads the WebView2 SDK from NuGet. Browser.cs hosts the shell, setup window and isolated site views. Setup.cs unpacks the setup runtime. dist/ui contains HTML, CSS, JS and assets. See lucide.txt for icon licensing.

## Alpha limitations

Cross-compiled and UI tested in Chromium. Native Windows setup and WebView2 integration still need testing. Use test data only. The manual local vault uses AES-GCM and PBKDF2-SHA256 with no security audit, autofill or recovery. Do not store sensitive passwords, cards or CVV. Other profile settings and local history are unencrypted. Hibernation discards page state and in-page history. Set the unload interval to 0 to disable it.

Private windows use InPrivate and do not conceal your IP. Downloads remain on disk. Tracker filtering uses a limited list. No cloud sync, VPN, custom DoH, fingerprint masking, extensions store or dedicated phishing protection. Site permissions are denied. Releases are checked via GitHub, with manual installation.
