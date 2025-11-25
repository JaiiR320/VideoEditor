# REFACTORS

## High Priority
- **Export dialog blocks default filenames** (`frontend/src/components/video-editor/ExportDialog.tsx:268-283`): Export button is disabled when `exportName` is empty even though a default is derived, so users can’t export without typing. Use the derived `effectiveExportName` for validation and submission.
- **Export jobs accept zero/invalid inputs** (`backend/export/export.go:66-143`, `backend/export/bitrate.go:6-18`, `frontend/src/components/video-editor/ExportDialog.tsx:135-144`): StartExport doesn’t guard start/end times or target size; zero-length clips and NaN/negative sizes flow into bitrate math and FFmpeg, producing failures or nonsense bitrates. Validate duration > 0, start < end, targetSizeMB > 0, and output path existence before spawning FFmpeg, and mirror checks in the dialog with inline errors.
- **Config persistence can fail silently after a load error** (`backend/app.go:58-79,176-220`): When config load fails, `configPath` stays empty and saves are still attempted (errors often ignored), so preferences/jobs can be dropped. Ensure `configPath` is set even on load errors and propagate/log save failures at each setter.
- **File watcher errors can crash on startup** (`backend/app.go:37-49,115-134,171-192`): If fsnotify creation fails, Startup still calls `a.videoWatcher.StartWatching`, causing a nil dereference when a home folder exists or is selected. Short-circuit when watcher init fails and surface the error instead of proceeding.

## Medium Priority
- **Platform detection uses `GOOS` env var** (`backend/filesystem/operations.go:14,30,52`): The env var is usually unset, so Windows/macOS fall back to Linux commands. Switch to `runtime.GOOS` (or build tags) for reliable opener selection.
- **Video server never shuts down** (`backend/server/video_server.go:27-44`, `backend/app.go:51-56`): HTTP server goroutine is never stopped, leaving the port bound after app exit. Add a `Stop` method that calls `Shutdown`/`Close` and invoke it from `App.Shutdown`.
- **Export event subscriptions are torn down globally** (`frontend/src/components/jobs-drawer/ExportJobsDrawer.tsx:75-82`): Using `EventsOff` without the subscription handle removes all listeners, potentially breaking other subscribers; the per-subscription cleanup from `EventsOn` is ignored. Capture and call the returned cleanup functions instead.
- **Cache returns internal slice** (`backend/video/cache.go:37-52`): `Get` exposes the shared slice without copying, so callers can mutate cached data outside locks. Return a copy before releasing the read lock or document the slice as read-only.
- **Current file set before existence check** (`backend/app.go:136-145`): `currentFilePath` is set prior to a failed stat, so the video server may point at an invalid path after a failed load. Assign only after validation succeeds.

## Low Priority
- **Timeline drag relies on `event.target` and lacks unmount cleanup** (`frontend/src/hooks/useVideoEditor.ts:102-147`): Drag stops when the cursor leaves the track because `closest(".timeline-track")` fails; document listeners also stay alive if the component unmounts mid-drag. Capture the track element on mousedown, compute positions from it, and remove listeners in a cleanup.
- **Keyboard shortcuts refire effect each render** (`frontend/src/components/video-editor/VideoEditorWorkspace.tsx:14-46`): Dependency on the mutable `videoEditor` object reattaches listeners every render, adding overhead and risking stale closures. Memoize handlers or depend only on stable callbacks.
- **Unused/redundant pieces** (`backend/video/watcher.go:18,124-145`, `frontend/src/components/video-drawer/VideoLibraryDrawer.tsx:111-113`): `watchedFolders` is populated but never read; the `useMemo` around `videos` is a no-op. Remove or use them to reduce noise.
- **Inconsistent import style despite aliases** (`frontend/src/components/video-drawer/VideoLibraryDrawer.tsx:4-12`, `frontend/src/components/video-editor/ExportDialog.tsx:13-18`, `frontend/src/components/jobs-drawer/ExportJobsDrawer.tsx:4-6`): Long relative `wailsjs` imports bypass configured aliases, making moves brittle. Standardize on aliased imports.

## Suggested Fix Patterns
- Export name gating:
```tsx
const name = exportName || defaultExportName;
<button disabled={!exportPath || !name} onClick={() => StartExport(currentVideoPath, exportPath, name, startTime, endTime, targetSizeMB)} />
```
- Backend export validation:
```go
if outputPath == "" || targetSizeMB <= 0 {
    return "", fmt.Errorf("export path and target size are required")
}
if endTime <= startTime {
    return "", fmt.Errorf("clip duration must be greater than zero")
}
duration := endTime - startTime
bitrate := CalculateBitrate(targetSizeMB, duration)
```
