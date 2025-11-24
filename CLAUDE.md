# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

VideoEditor is a desktop video editing application built with **Wails v2** (Go + React). It allows users to trim videos, export them to specific file sizes, and manage video libraries. The app uses FFmpeg for video processing and provides a local HTTP server for video playback.

## Tech Stack

- **Backend**: Go 1.23 with Wails v2.11.0
- **Frontend**: React 19 + TypeScript + Vite
- **UI Framework**: Tailwind CSS v4 + shadcn/ui (built on Radix UI primitives)
- **Package Manager**: pnpm
- **Video Processing**: FFmpeg (external dependency, must be installed)

## Development Commands

### Running the Application
```bash
# Development mode with hot reload
wails dev

# The dev server also runs on http://localhost:34115 for browser-based testing
```

### Frontend Development
```bash
cd frontend

# Install dependencies
pnpm install

# Run Vite dev server (standalone, without Wails)
pnpm dev

# Type check and build
pnpm build

# Lint
pnpm lint
```

### Building for Production
```bash
# Build redistributable binary
wails build
```

## Architecture

### Backend (Go)

**Entry Point**: `main.go` - Creates the Wails app and binds the `App` struct  
**Core Logic**: `app.go` - Contains all backend functionality

#### Key Backend Components:

1. **Config Management** (`~/.config/VideoEditor/config.json`):
   - Stores home folder path, export folder, export jobs, and user preferences
   - Automatically loaded on startup and saved when modified
   - Uses `loadConfig()` and `saveConfig()` methods

2. **Video Server** (Port 9876):
   - Local HTTP server serving videos and thumbnails
   - `/video` - Streams the currently loaded video with range request support
   - `/thumbnail/?path=<video_path>` - Generates/serves cached thumbnails (320x180 JPEG)
   - Started in `startVideoServer()` on app startup

3. **Video Caching**:
   - In-memory cache for video file lists from home folder
   - Cache invalidated when home folder changes
   - `GetVideosFromHomeFolder()` uses cache, `RefreshVideoList()` forces reload

4. **Thumbnail Generation**:
   - FFmpeg generates thumbnails at 1 second mark
   - Cached in `~/.cache/VideoEditor/thumbnails/` (MD5-based filenames)
   - Reduces bandwidth from MB to KB per thumbnail

5. **Export System**:
   - Asynchronous export jobs using goroutines
   - Job state persisted in config file
   - Emits Wails events: `export:progress` and `export:complete`
   - Bitrate calculated to hit target file size (with 10% overhead buffer)
   - Uses FFmpeg with libx264 video codec and AAC audio

#### Wails-Exposed Methods:
All public methods on the `App` struct are automatically exposed to the frontend:
- `OpenVideoFile()`, `LoadVideoFromPath()`
- `GetVideosFromHomeFolder()`, `RefreshVideoList()`
- `SelectHomeFolder()`, `GetHomeFolder()`
- `SelectExportFolder()`, `GetExportFolder()`
- `StartExport()`, `GetExportJobs()`, `CancelExport()`
- `GetExportPreferences()`, `SaveExportPreferences()`
- `OpenExportedVideo()`, `ShowExportInFolder()`

### Frontend (React + TypeScript)

**Entry Point**: `frontend/src/main.tsx` → `App.tsx`

#### Directory Structure:
```
frontend/src/
├── components/
│   ├── video-editor/     # Main feature components
│   ├── ui/               # shadcn/ui components (Radix primitives)
│   └── icons/            # SVG icon components
├── contexts/             # React Context providers
├── hooks/                # Custom React hooks
├── lib/                  # Utility functions (formatters, cn utils)
└── types/                # TypeScript type definitions
```

#### Architecture Patterns:

1. **Context API for Global State**:
   - `VideoContext` (`contexts/VideoContext.tsx`) - Manages currently selected video
   - Provides `currentVideo` and `setCurrentVideo` to all components
   - Wrapped around entire app in `App.tsx`

2. **Custom Hooks**:
   - `useVideo()` - Access video context
   - `useVideoEditor()` - Encapsulates all video editing state (timeline, playback, trim points)

3. **Component Organization**:
   - **Container Pattern**: Components like `VideoLibraryDrawer` manage state and business logic
   - **Presenter Pattern**: Components like `VideoList` are purely presentational
   - **Self-Contained Features**: Each major feature (library, export jobs, workspace) is a separate component

4. **Wails Integration**:
   - Import Go methods from `wailsjs/go/main/App`
   - Go methods return promises: `await GetHomeFolder()`
   - Event listeners: `EventsOn(eventName, callback)` and `EventsOff(eventName, callback)`
   - Events used: `export:progress`, `export:complete`

#### Key Frontend Components:

- **App.tsx**: Main shell, manages home folder and drawer visibility
- **VideoEditorWorkspace.tsx**: Main editing UI (player + timeline)
- **VideoLibraryDrawer.tsx**: Video list sidebar with caching logic
- **ExportJobsDrawer.tsx**: Export jobs panel with event-driven updates
- **VideoPlayer.tsx**: Video playback with controls
- **Timeline.tsx**: Visual timeline with trim point markers
- **ExportDialog.tsx**: Export configuration modal

### Event-Driven Architecture

The app uses **Wails events** for real-time communication:

**Backend emits:**
- `export:progress` - Job status updates (pending, processing, completed, failed)
- `export:complete` - Final completion with actual file size

**Frontend subscribes:**
- `ExportJobsDrawer` listens to both events and updates UI incrementally
- No polling - 100% event-driven export monitoring

## Important Implementation Details

### Video Caching Strategy
- First call to `GetVideosFromHomeFolder()` loads from disk and caches in memory
- Subsequent calls return cached data instantly
- Cache cleared when home folder changes
- Manual refresh available via `RefreshVideoList()`

### Export Bitrate Calculation
- Target size reduced by 10% to account for container overhead
- Audio bitrate fixed at 128kbps
- Remaining bitrate allocated to video
- Ensures final file stays under user's target size

### FFmpeg Requirements
- Must be installed and available in system PATH
- Used for video export and thumbnail generation
- Commands use: `-ss` (seek), `-t` (duration), `-b:v` (video bitrate), `-b:a` (audio bitrate)

### Config File Persistence
All user preferences persist across app restarts:
- Home folder selection
- Export folder selection
- Export jobs (even incomplete ones)
- Export preset preferences

## ESLint Configuration

The project uses flat config (`eslint.config.js`) with:
- TypeScript ESLint
- React Hooks plugin
- React Refresh plugin (configured to allow context exports)

**Note**: `react-refresh/only-export-components` allows exporting contexts alongside providers via `allowExportNames`.

## Wails Bindings

Wails automatically generates TypeScript bindings in `frontend/wailsjs/`:
- **DO NOT** edit these files manually
- Regenerated on `wails dev` or `wails build`
- Import Go methods: `import { MethodName } from '../wailsjs/go/main/App'`

## Testing the App

1. Ensure FFmpeg is installed: `ffmpeg -version`
2. Run `wails dev`
3. Select a home folder containing video files
4. Load a video from the library
5. Set trim points on timeline
6. Export with target file size
7. Monitor export progress in jobs drawer

## Common Pitfalls

- **FFmpeg not in PATH**: Export and thumbnails will fail silently
- **Video server port conflict**: If port 9876 is in use, video playback will fail
- **Cache not invalidating**: Call `RefreshVideoList()` to force reload
- **Event listener cleanup**: Always use `EventsOff()` in React cleanup (`useEffect` return)
- **Context usage**: Components accessing video state should use `useVideo()` hook, not props

## File Locations

- User config: `~/.config/VideoEditor/config.json`
- Thumbnail cache: `~/.cache/VideoEditor/thumbnails/`
- Video server: `http://127.0.0.1:9876`
