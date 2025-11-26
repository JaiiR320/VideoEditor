# REFACTORS

## Low Priority

- **Timeline drag relies on `event.target` and lacks unmount cleanup** (`frontend/src/hooks/useVideoEditor.ts:102-147`): Drag stops when the cursor leaves the track because `closest(".timeline-track")` fails; document listeners also stay alive if the component unmounts mid-drag. Capture the track element on mousedown, compute positions from it, and remove listeners in a cleanup.
- **Keyboard shortcuts refire effect each render** (`frontend/src/components/video-editor/VideoEditorWorkspace.tsx:14-46`): Dependency on the mutable `videoEditor` object reattaches listeners every render, adding overhead and risking stale closures. Memoize handlers or depend only on stable callbacks.
- **Unused/redundant pieces** (`backend/video/watcher.go:18,124-145`, `frontend/src/components/video-drawer/VideoLibraryDrawer.tsx:111-113`): `watchedFolders` is populated but never read; the `useMemo` around `videos` is a no-op. Remove or use them to reduce noise.

## Suggested Fix Patterns

- Export name gating:

```tsx
const name = exportName || defaultExportName;
<button
  disabled={!exportPath || !name}
  onClick={() =>
    StartExport(
      currentVideoPath,
      exportPath,
      name,
      startTime,
      endTime,
      targetSizeMB,
    )
  }
/>;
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
