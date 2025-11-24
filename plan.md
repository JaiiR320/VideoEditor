# Video Clip Editor - Project Plan

## Overview
A simple, focused video editor for creating clips from gameplay footage and long videos. Designed for quick trimming and compression to share on Discord or upload to YouTube.

## Core Goal
No fluff - just quick clipping, trimming, and compression to target file sizes.

## Development Phases

### Phase 1 - Foundation
- Folder selection for import/home directory
- Persistent storage of user preferences
- Simple file browser for videos in home folder
- Video preview and playback

### Phase 2 - Clipping
- Timeline UI with trim controls
- Start/end point selection
- Real-time preview of selected clip
- Duration display

### Phase 3 - Export & Compression
- FFmpeg integration
- Compression to target file size
- Platform presets (Discord 8MB/25MB, YouTube, custom)
- Export location and auto-naming

### Phase 4 - Polish
- Quick preset buttons
- Export progress indicator
- Post-export actions (copy path, open folder, etc.)

## Technical Stack
- Wails (Go + React/TypeScript)
- FFmpeg for video processing
- Local HTTP server for video streaming
- JSON config for user preferences
