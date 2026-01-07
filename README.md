# Instagram Video Parser Extension

A lightweight Chrome extension for parsing Instagram **video** URLs and redirecting them to the GrabClip web tool for further processing.

This project is designed for technical users and developers who need a simple way to extract Instagram video information for downstream handling.

---

## ✨ Features

- Detects Instagram **video** URLs (posts and reels)
- Adds a quick action button **only on video content**
- Extracts required media information for video parsing
- Redirects video URLs to the GrabClip web tool for further processing
- No data storage, no background tracking

---

## 🛠 How It Works

1. Open an Instagram **video** post or reel page.
2. The extension injects an action button next to the video player.
3. Click the button to extract the video media information.
4. A new browser tab opens and redirects the request to the GrabClip web tool.

The GrabClip web page then handles further processing of the video URL.

---

## 🔐 Permissions

This extension requires the `webRequest` API to properly detect and parse Instagram video media requests.

In some cases, Instagram video parsing requires access to the current session context.
For this purpose, the extension may temporarily access session-related request data.

**The extension does NOT store, log, transmit, or persist the user's session ID.**

All session-related data is used **only in memory** and **only for video parsing purposes**.
No personal data is collected or saved.

---

## ⚠️ Limitations

- This extension supports **video content only**.
- Image posts, carousels, and other non-video media types are not supported.
- The action button will only appear on pages containing playable video content.

---

## 🌐 Integration

Parsed video requests are redirected to the GrabClip web tool for further handling:

https://grabclip.com/instagram

---

## 📦 Installation

This extension is **not distributed via the Chrome Web Store**.

To install locally:

1. Clone this repository:
   ```bash
   git clone https://github.com/your-username/instagram-video-parser-extension.git
    ```
2. Open Chrome and navigate to:
    ```bash
    chrome://extensions
    ```
3. Enable Developer mode

4. Click Load unpacked

5. Select the project directory

## 📄 License

This project is licensed under the MIT License. 

## ⚠️ Disclaimer

This project is not affiliated with, endorsed by, or sponsored by Instagram, Meta, or any related entities.

This extension is intended for educational and technical demonstration purposes only.
Users are solely responsible for ensuring compliance with applicable laws and the
terms of service of the platforms they interact with.
