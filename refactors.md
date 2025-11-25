# VideoEditor Refactoring Opportunities

This document tracks potential code simplifications, duplications, and unnecessary complexities identified during codebase analysis.

**Last Updated:** 2025-01-24

---

## DEAD CODE ~~(To Remove Immediately)~~ ✅ COMPLETED

All dead code has been removed! Summary of changes:
- **Frontend**: Removed 3 unused hook functions, removed unused export callback chain (~46 lines)
- **Backend**: Removed Greet(), OpenVideoFile(), and CancelExport() methods (~54 lines)
- **Total**: ~100 lines of dead code removed across 5 files
- **Status**: Both frontend and backend compile successfully

<details>
<summary>View completed dead code removals</summary>

### Frontend

#### 1. Unused Hook Functions in `useVideoEditor`
**File**: `frontend/src/hooks/useVideoEditor.ts`

- **`handleStop()`** (lines 60-66)
  - Never called from any component
  - Was used for the Stop button that was recently removed
  
- **`handleSeekToStart()`** (lines 85-90)
  - Defined and exported but never called
  
- **`handleSeekToEnd()`** (lines 91-96)
  - Defined and exported but never called

**Action**: Remove these functions from:
- Function definitions
- TypeScript `VideoEditor` interface (lines 11-14)
- Return object (lines 229-238)

**Impact**: Removes ~21 lines of dead code

---

#### 2. Unused Export Complete Callback
**Files**: 
- `frontend/src/components/video-editor/VideoEditorWorkspace.tsx` (lines 63-69)
- `frontend/src/components/video-editor/ExportDialog.tsx` (prop definition line 30, usage line 96)

**Issue**: The `handleExportComplete` callback calls `GetExportJobs()` but doesn't use the result. Export updates are already handled by `ExportJobsDrawer` listening to `export:progress` and `export:complete` events.

**Code to remove**:
```typescript
// VideoEditorWorkspace.tsx - lines 63-69
const handleExportComplete = async () => {
  try {
    await GetExportJobs();
  } catch (error) {
    console.error("Failed to refresh export jobs:", error);
  }
};
```

**Action**: 
- Remove `onExportComplete` prop from `ExportDialog` interface
- Remove `handleExportComplete` function from `VideoEditorWorkspace`
- Remove prop passing in JSX

**Impact**: Simplifies data flow, removes redundant callback

---

### Backend

#### 3. Unused `Greet()` Method
**File**: `backend/app.go` (lines 168-170)

```go
func (a *App) Greet(name string) string {
	return fmt.Sprintf("Hello %s, It's show time!", name)
}
```

**Issue**: Never called from frontend. Search results: 0 matches in all `.tsx` files

**Action**: Delete entire method

**Impact**: Removes boilerplate code

---

#### 4. Unused `OpenVideoFile()` Method
**File**: `backend/app.go` (lines 120-149)

```go
func (a *App) OpenVideoFile() (*video.FileData, error) {
	filePath, err := runtime.OpenFileDialog(...)
	// ... 30 lines of code ...
}
```

**Issue**: Never called from frontend. Frontend uses `LoadVideoFromPath()` instead after selecting from library.

**Action**: Delete entire method

**Impact**: Removes ~30 lines of dead code

---

#### 5. Unused/Broken `CancelExport()` Method
**File**: `backend/export/export.go` (lines 115-124)

```go
func (m *Manager) CancelExport(jobID string) error {
	m.mutex.Lock()
	defer m.mutex.Unlock()

	if job, exists := m.jobs[jobID]; exists {
		job.Status = "cancelled"
		return nil
	}
	return fmt.Errorf("job not found")
}
```

**Issues**:
1. Never called from frontend (0 matches for `CancelExport` in `.tsx` files)
2. Doesn't actually stop the FFmpeg process - just sets status
3. Export goroutine continues running

**Action**: Remove method entirely (or note for future proper implementation)

**Impact**: Removes misleading API surface

</details>

---

## CODE DUPLICATION

### Frontend

#### 6. ~~Drag Handler Duplication in `useVideoEditor`~~ ✅ **COMPLETED**
**File**: `frontend/src/hooks/useVideoEditor.ts`

~~**Issue**: Three nearly identical functions with ~84 lines of duplicated logic:~~
- ~~`handleStartDrag()` (lines 112-149)~~
- ~~`handleEndDrag()` (lines 151-188)~~
- ~~`handlePlayheadDrag()` (lines 190-220)~~

**Pattern repeated 3 times**:
```typescript
const handleMouseMove = (moveEvent: MouseEvent) => {
  const timeline = (moveEvent.target as HTMLElement).closest(".timeline-track");
  if (!timeline || !videoRef.current) return;
  const rect = timeline.getBoundingClientRect();
  const moveX = moveEvent.clientX - rect.left;
  const percentage = Math.max(0, Math.min(1, moveX / rect.width));
  const newTime = percentage * duration;
  // Only this part differs per handler
};

const handleMouseUp = () => {
  document.removeEventListener("mousemove", handleMouseMove);
  document.removeEventListener("mouseup", handleMouseUp);
};

document.addEventListener("mousemove", handleMouseMove);
document.addEventListener("mouseup", handleMouseUp);
```

~~**Refactor**: Extract factory function~~

**Solution Implemented**:
```typescript
// Curried arrow function - returns a drag handler for the specified type
const createDragHandler = (dragType: "start" | "end" | "playhead") => (
  e: React.MouseEvent<HTMLDivElement>,
) => {
  e.stopPropagation();
  if (!videoRef.current) return;

  const handleMouseMove = (moveEvent: MouseEvent) => {
    // Shared timeline calculation logic
    const timeline = (moveEvent.target as HTMLElement).closest(".timeline-track");
    if (!timeline || !videoRef.current) return;

    const rect = timeline.getBoundingClientRect();
    const moveX = moveEvent.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, moveX / rect.width));
    const newTime = percentage * duration;

    // Type-specific behavior via switch
    switch (dragType) {
      case "start":
        if (newTime < endTime) {
          setStartTime(newTime);
          videoRef.current.currentTime = newTime;
        }
        break;
      case "end":
        if (newTime > startTime) {
          setEndTime(newTime);
          videoRef.current.currentTime = newTime;
        }
        break;
      case "playhead":
        videoRef.current.currentTime = newTime;
        break;
    }
  };

  const handleMouseUp = () => {
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  };

  document.addEventListener("mousemove", handleMouseMove);
  document.addEventListener("mouseup", handleMouseUp);
};

// Create handlers using factory
const handleStartDrag = createDragHandler("start");
const handleEndDrag = createDragHandler("end");
const handlePlayheadDrag = createDragHandler("playhead");
```

**Result**: ✅ Reduced ~84 lines to ~50 lines (34 lines removed, cleaner curried function pattern)

---

#### 7. ~~Hardcoded Export Preset Buttons~~ ✅ **COMPLETED**
**File**: `frontend/src/components/video-editor/ExportDialog.tsx`

~~**Issue**: Three nearly identical button elements for presets with only label differences~~

~~**Current**: Hardcoded buttons for "10 MB", "25 MB", "Custom"~~

**Solution Implemented**: Use config array:
```typescript
const EXPORT_PRESETS = [
  { id: "10mb" as const, label: "10 MB" },
  { id: "25mb" as const, label: "25 MB" },
  { id: "custom" as const, label: "Custom" },
];

{EXPORT_PRESETS.map((p) => (
  <button
    key={p.id}
    type="button"
    onClick={() => handlePresetChange(p.id)}
    className={`w-full px-3 py-2 rounded-md text-sm font-medium transition-colors ${
      preset === p.id
        ? "bg-blue-600 text-white hover:bg-blue-500"
        : "bg-slate-700 text-white hover:bg-slate-600 border border-slate-600"
    }`}
  >
    {p.label}
  </button>
))}
```

**Result**: ✅ Easier to add/modify presets, reduced ~26 lines to ~13 lines

---

### Backend

#### 8. ~~Video Extensions Duplicated 3 Times~~ ✅ **COMPLETED**
**Files Modified**: 
- Created: `backend/video/formats.go` (new shared constants file)
- Updated: `backend/video/cache.go`
- Updated: `backend/video/watcher.go`
- Updated: `backend/server/video_server.go`

~~**Issue**: Same video extension map defined in 3 different places:~~
```go
videoExtensions := map[string]bool{
	".mp4": true, ".avi": true, ".mov": true, ".mkv": true,
	".webm": true, ".flv": true, ".wmv": true, ".m4v": true,
}
```

**Solution Implemented**:

Created `backend/video/formats.go`:
```go
package video

import "strings"

var SupportedFormats = map[string]string{
	".mp4":  "video/mp4",
	".avi":  "video/x-msvideo",
	".mov":  "video/quicktime",
	".mkv":  "video/x-matroska",
	".webm": "video/webm",
	".flv":  "video/x-flv",
	".wmv":  "video/x-ms-wmv",
	".m4v":  "video/mp4",
}

func IsVideoFile(ext string) bool {
	_, exists := SupportedFormats[strings.ToLower(ext)]
	return exists
}

func GetMimeType(ext string) string {
	if mime, ok := SupportedFormats[strings.ToLower(ext)]; ok {
		return mime
	}
	return "video/mp4"
}
```

**Updated files**:
- `cache.go`: Now uses `IsVideoFile(ext)` instead of local map
- `watcher.go`: Now uses `IsVideoFile(ext)` instead of local map
- `video_server.go`: Now uses `video.GetMimeType(ext)` instead of local getMimeType()

**Result**: ✅ Single source of truth, removed 3 duplicate maps (~24 lines removed)

---

## REDUNDANT/UNNECESSARY COMPLEXITY

### Frontend

#### 9. ~~Redundant State in ExportDialog~~ ✅ **COMPLETED**
**File**: `frontend/src/components/video-editor/ExportDialog.tsx`

~~**Issue**: Duplicate default name calculation:~~
- ~~Lines 34-39: `useMemo` calculates `defaultExportName`~~
- ~~Lines 53-59: `useEffect` recalculates and overrides it every time dialog opens~~

**Solution Implemented**: 
- Removed `useMemo` entirely
- Consolidated into single `useEffect` that calculates name when dialog opens
- Removed unused `useMemo` import
- Simpler state initialization

**Result**: ✅ Cleaner logic, removed duplicate calculation (~10 lines simplified)

---

#### 10. ~~Over-Memoization in VideoList~~ ✅ **COMPLETED**
**File**: `frontend/src/components/video-editor/VideoList.tsx`

~~**Issue**: Component wrapped with `memo()` but receives `loading` prop that changes frequently, negating memoization benefits~~

**Solution Implemented**: 
- Removed `memo()` wrapper
- Removed `memo` import
- Converted from `const Component = memo(...)` to direct `export function`
- More honest about re-render behavior

**Result**: ✅ Simpler code, removed unnecessary abstraction (~4 lines removed)

---

#### 11. ~~Redundant Inline Styles~~ ✅ **COMPLETED**
**File**: `frontend/src/components/video-editor/VideoPlayer.tsx`

~~**Issue**: Both inline styles and Tailwind classes specify same thing:~~
```tsx
className="... opacity-100"
style={{ opacity: 1 }}  // ← Redundant
```

**Solution Implemented**: 
- Removed both `style={{ opacity: 1 }}` attributes
- Kept Tailwind `opacity-100` classes
- Consistent styling approach

**Result**: ✅ Cleaner JSX, removed redundant styles (~2 lines removed)

---

### Backend

#### 12. ~~Thin Wrapper File: `preferences.go`~~ ✅ **COMPLETED**
**File**: `backend/export/preferences.go` (entire file - DELETED)

~~**Issue**: Contains only 2 simple wrapper functions that add no value:~~
- ~~`GetPreferences()` - returns default if nil, otherwise returns config value~~
- ~~`SavePreferences()` - sets config struct fields~~

**Solution Implemented**:
- Deleted `backend/export/preferences.go`
- Inlined logic directly into `GetExportPreferences()` and `SaveExportPreferences()` methods in `backend/app.go`
- Removed unnecessary call chain: Frontend → `app.go` methods → ~~`preferences.go` functions~~ → config struct

**Result**: ✅ Removed thin wrapper file, eliminated indirection (~25 lines removed)

---

#### 13. ~~Thin Wrapper File: `loader.go`~~ ✅ **COMPLETED**
**File**: `backend/video/loader.go` (entire file - DELETED)

~~**Issue**: Contains single function `LoadFromPath()` that just does a stat check and returns hardcoded values~~

**Solution Implemented**:
- Deleted `backend/video/loader.go`
- Inlined `LoadFromPath()` logic directly into `LoadVideoFromPath()` method in `backend/app.go`
- Moved `FileData` type definition to `backend/video/cache.go` (more appropriate location alongside `File` type)
- Removed unnecessary function call indirection

**Result**: ✅ Removed thin wrapper file, simplified code structure (~25 lines removed)

---

#### 14. Unused Internal Method: `GetJobsMap()`
**File**: `backend/export/export.go` (lines 32-38)

**Issue**: Only called once from `app.go` when syncing jobs to config

**Refactor**: Either inline or pass jobs directly to save callback

---

## POTENTIAL ISSUES

### Frontend

#### 15. Component Over-Separation
**Files**: 
- `ExportJobsDrawer.tsx` + `ExportJobsPanel.tsx`
- `VideoLibraryDrawer.tsx` + `VideoList.tsx`

**Issue**: Container/presenter pattern where presenter is never reused elsewhere

**Current flow**: 
- Drawer component handles all state, events, backend calls
- Panel/List component only receives props and renders
- Single one-way data flow

**Consideration**: Merge into single components?

**Trade-off**: Simpler structure vs. architectural pattern consistency

---

### Backend

#### 16. No Thumbnail Cache Cleanup
**File**: `backend/thumbnail/generator.go`

**Issue**: Thumbnails cached forever with no TTL or size limits
- Cache directory can grow unbounded
- Orphaned thumbnails when videos deleted
- No cleanup strategy

**Potential fix**: Add cleanup in `backend/video/watcher.go` file removal handler to delete corresponding thumbnails

---

#### 17. Silent Error Handling in Video Cache
**File**: `backend/video/cache.go` (line 77)

**Issue**: File stat errors silently skipped without logging:
```go
info, err := entry.Info()
if err != nil {
	continue  // ← Silent skip
}
```

**Fix**: Add logging:
```go
if err != nil {
	fmt.Printf("⚠ Warning: Failed to stat video file %s: %v\n", entry.Name(), err)
	continue
}
```

---

#### 18. Potential Race Condition in Watcher
**File**: `backend/video/watcher.go` (lines 43-48)

**Issue**: `w.homeFolder` could become stale if `StopWatching()` called during `watchFileEvents()` processing

**Potential fix**: Pass folder path to callback instead of reading from struct field

---

## SUMMARY BY PRIORITY

### ~~Immediate (Dead Code Removal)~~ ✅ COMPLETED
~~1. Remove 3 unused hook functions (`handleStop`, `handleSeekToStart`, `handleSeekToEnd`)~~
~~2. Remove unused export complete callback chain~~
~~3. Remove `Greet()` backend method~~
~~4. Remove `OpenVideoFile()` backend method~~
~~5. Remove `CancelExport()` backend method~~

**Status**: ✅ All completed - ~100 lines removed

---

### High Priority (Duplication) ✅ **ALL COMPLETED**
~~6. Extract drag handler factory function~~ ✅ **COMPLETED**
~~7. Consolidate video extensions into single file~~ ✅ **COMPLETED**
~~8. Refactor export preset buttons to use config array~~ ✅ **COMPLETED**

**Estimated effort**: ~1.5 hours
**Status**: 3/3 completed ✅

---

### Medium Priority (Unnecessary Complexity) ✅ **ALL COMPLETED**
~~9. Fix ExportDialog duplicate state/effects~~ ✅ **COMPLETED**
~~10. Remove over-memoization from VideoList~~ ✅ **COMPLETED**
~~11. Remove redundant inline styles~~ ✅ **COMPLETED**
~~12. Inline `preferences.go` into app.go~~ ✅ **COMPLETED**
~~13. Inline `loader.go` into app.go~~ ✅ **COMPLETED**

**Estimated effort**: ~1 hour
**Status**: 5/5 completed ✅

---

### Low Priority (Consider for Future) - TODO
14. GetJobsMap() usage
15. Merge drawer/panel components (architectural decision)
16. Add thumbnail cache cleanup
17. Add error logging
18. Fix watcher race condition

**Estimated effort**: ~2 hours
**Status**: Not started

---

## COMPLETION STATUS

- ✅ **Dead Code Removal**: COMPLETE (5/5 items, ~100 lines removed)
- ✅ **High Priority Duplication**: COMPLETE (3/3 items, ~71 lines removed)
- ✅ **Medium Priority Complexity**: COMPLETE (5/5 items, ~66 lines simplified)
- ⏳ **Low Priority Issues**: Not started (4 items, ~2 hours estimated)

**Total Completed**: 13/17 items (~237 lines removed/simplified)
**Total Remaining**: 4 refactoring opportunities (~2 hours estimated effort)

---

## FILES MODIFIED

### Dead Code Removal (Completed ✅)

**Frontend**:
- [x] `frontend/src/hooks/useVideoEditor.ts` - Removed 3 unused functions (~27 lines)
- [x] `frontend/src/components/video-editor/VideoEditorWorkspace.tsx` - Removed unused callback (~12 lines)
- [x] `frontend/src/components/video-editor/ExportDialog.tsx` - Removed callback prop (~7 lines)

**Backend**:
- [x] `backend/app.go` - Removed Greet(), OpenVideoFile(), CancelExport() wrapper (~43 lines)
- [x] `backend/export/export.go` - Removed CancelExport() method (~11 lines)

**Verification**: Both frontend (`pnpm build`) and backend (`go build`) compile successfully ✅

---

### Medium Priority Complexity (Completed ✅)

**Frontend**:
- [x] `frontend/src/components/video-editor/ExportDialog.tsx` - Fixed duplicate state/effects (~10 lines)
- [x] `frontend/src/components/video-editor/VideoList.tsx` - Removed over-memoization (~4 lines)
- [x] `frontend/src/components/video-editor/VideoPlayer.tsx` - Removed redundant inline styles (~2 lines)

**Backend**:
- [x] `backend/app.go` - Inlined preferences.go and loader.go logic (~20 lines added)
- [x] `backend/export/preferences.go` - **DELETED** (~25 lines removed)
- [x] `backend/video/loader.go` - **DELETED** (~25 lines removed)
- [x] `backend/video/cache.go` - Added FileData type definition (~6 lines)

**Verification**: Backend builds successfully (`go build`) ✅
