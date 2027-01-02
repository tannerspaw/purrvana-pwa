# Purrvana for GitHub Pages

## Publish

1. Extract the ZIP. Upload its **contents** to the root of your separate Pages repository. Keep `index.html`, `characters.json`, `sw.js` and the `Characters` folder together.
2. In **Settings → Pages**, choose **Deploy from a branch**, select the branch containing the files, choose **/ (root)** and save.
3. Keep the default Jekyll build enabled. Remove any existing `.nojekyll` from the destination. Jekyll turns the template in `characters.json` into the list of published files.
4. After deployment, open the HTTPS site in a WebGL-enabled browser. Use the browser's Install app option, or Share → Add to Home Screen on iPhone and iPad.

## Publish a character

Add a single self-contained `.glb` or `.vrm` per character directly inside `Characters/`. For example, `Characters/Maple.glb` appears as **Maple** under **Settings → Character**. Use simple names without a leading dot or underscore. Commit the files and wait for Pages to rebuild. Reopen the app online to refresh the list. No manual list edits or service worker changes are needed for characters.

- Keep each model under 25 MB. Embed PNG or JPEG textures. Avoid external resources, Draco, Meshopt and KTX2.
- Pose GLBs seated with Y up and facing +Z. Optional nodes named Breath, Head and Tail animate with the scene.
- Humanoid VRM posing is experimental. Check the posture and clothing before publishing.
- Tanner is built in. To retire another character, delete its model from the hosting repository and redeploy. Existing offline copies may persist until the browser reconnects or clears its storage.

If characters are missing, visit `characters.json` at the published URL. It should show a JSON array with the model paths. Visible Liquid tags mean the host skipped Jekyll. A plain file server does not render the template.

## Back up and restore YouTube links

In **Settings → YouTube links**, choose **Backup** to download a JSON file with your custom links and any saved titles and channel names. Built-in tracks are excluded.

Choose **Restore** to merge a backup from this PWA or [Purrvana](https://github.com/tannerspaw/purrvana) into the current browser library. Both apps use the `purrvana-youtube` version 1 format. Restore skips duplicate videos and keeps existing tracks. Invalid files and files larger than 5 MB leave the library unchanged.

## Offline use and updates

Let the first online visit finish downloading the app. Open each desired character while online to cache it. Browsers can reclaim storage. The built-in track uses Ogg Opus and requires browser codec support. YouTube links need an internet connection. Saved links and character preferences stay in the browser.

For changes to app code or built-in assets, increment the version in `sw.js` and redeploy. The app checks on launch, when brought back into view, on reconnect and every 30 minutes while visible. A new version reloads automatically when the app is idle. Opening Settings refreshes the character list independently.

## Credits

Adapted from tannerspaw/purrvana at 711a7d9. Original Tanner HTML by @1Tr0l4U. Includes Three.js, GLTFLoader and @pixiv/three-vrm. Original audio credits are retained in the player and source. Verify redistribution rights for artwork, audio and models before publishing.
