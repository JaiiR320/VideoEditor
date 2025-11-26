# Timeline Feature Enhancements

This document outlines planned features to improve the Timeline component's usability and functionality.

---

## 1. Keyboard Shortcuts

Add comprehensive keyboard controls for faster, more efficient video editing without relying on mouse interactions.

### Core Playback Controls
- **Space**: Play/pause video
- **K**: Pause (alternative to Space)
- **J**: Rewind/play backwards (press multiple times for faster speeds: -1x, -2x, -4x)
- **L**: Fast forward (press multiple times for faster speeds: 1x, 2x, 4x)
- **Left/Right Arrow**: Frame-by-frame navigation (1 frame back/forward)
- **Shift + Left/Right Arrow**: Jump 1 second back/forward
- **Home**: Jump to start of video
- **End**: Jump to end of video

### Marker/Trim Controls
- **I**: Set In point (start marker at current playhead position)
- **O**: Set Out point (end marker at current playhead position)
- **X**: Clear both In/Out points (select entire video)
- **Shift + I**: Jump playhead to In point
- **Shift + O**: Jump playhead to Out point
- **[**: Nudge In point backward by 1 frame
- **]**: Nudge In point forward by 1 frame
- **Shift + [**: Nudge Out point backward by 1 frame
- **Shift + ]**: Nudge Out point forward by 1 frame

### Timeline Navigation
- **+/=**: Zoom in on timeline
- **-**: Zoom out on timeline
- **Ctrl/Cmd + 0**: Reset zoom to fit entire video
- **Ctrl/Cmd + Z**: Undo last action
- **Ctrl/Cmd + Shift + Z**: Redo action

### Implementation Notes
- Use global event listeners on the timeline container (when focused)
- Prevent default browser behavior for captured keys
- Display keyboard shortcut hints in a help modal (accessible via **?** key)
- Consider adding visual feedback when shortcuts are used (e.g., brief highlight on markers)

---

## 2. Zoom Controls

Enable horizontal zooming of the timeline for precise editing, especially on longer videos.

### Features
- **Zoom Level State**: Track current zoom level (1x = full video visible, 10x = very zoomed in)
- **Zoom Methods**:
  - Mouse wheel + Ctrl/Cmd modifier
  - Keyboard shortcuts (+/- keys)
  - Optional: Zoom slider UI control (percentage indicator)
- **Zoom Behavior**:
  - Zoom centered on playhead position (keeps current time in view)
  - Smooth zoom transitions with animation
  - Constrain zoom range (min: 1x, max: 100x or based on frame precision)
- **Pan/Scroll**:
  - When zoomed in, timeline becomes scrollable (horizontal overflow)
  - Auto-scroll to keep playhead visible during playback
  - Middle mouse button drag to pan (optional)
  - Scroll bars or custom draggable viewport

### UI Components
- Zoom level indicator (e.g., "10x" or "1000%")
- "Fit to Timeline" button (reset to 1x zoom)
- Optional: Minimap overview (shows zoomed region in context of full video)

### Implementation Considerations
- Update marker positions and timeline track width based on zoom
- Maintain precise pixel-to-time calculations
- Ensure drag interactions still work when zoomed
- Consider caching thumbnail/waveform data at different zoom levels

---

## 3. Time Ruler with Tick Marks

Add a visual time ruler above the timeline track with dynamic tick marks for better temporal orientation.

### Features
- **Primary Time Marks**: Labeled timestamps at regular intervals
  - Format: `00:00`, `00:05`, `00:10`, etc.
  - Adjust density based on zoom level and video duration
- **Secondary Tick Marks**: Smaller unlabeled ticks between primary marks
  - Helps identify fractional seconds
  - Visible at higher zoom levels
- **Dynamic Scaling**:
  - Short videos (< 1 min): Show every second
  - Medium videos (1-10 min): Show every 5 seconds
  - Long videos (> 10 min): Show every 30 seconds or 1 minute
  - Zoomed in: Show frames or sub-second increments
- **Visual Design**:
  - Ruler sits above the timeline track
  - Subtle gray tick marks with darker text labels
  - Align precisely with timeline positions
  - Optional: Grid lines that extend vertically through timeline

### Implementation Notes
- Calculate tick interval dynamically: `interval = Math.max(1, Math.floor(duration / 10))`
- Use canvas for performance if many ticks are rendered
- Ensure tick marks align with pixel positions of timeline elements
- Consider showing frame numbers in addition to timestamps at high zoom

---

## 4. Thumbnail Strip Preview

Display a strip of video thumbnails along the timeline for visual navigation and content identification.

### Features
- **Thumbnail Generation**:
  - Extract frames at regular intervals (every 5-10 seconds, or based on timeline width)
  - Use FFmpeg via backend API: `ffmpeg -ss <timestamp> -i <video> -vframes 1 -s 160x90 <output.jpg>`
  - Cache thumbnails in `~/.cache/VideoEditor/timeline-thumbs/<video_hash>/`
  - Generate thumbnails on-demand as user scrolls/zooms
- **Display Layout**:
  - Show thumbnails as background of timeline track (behind markers/playhead)
  - Seamless strip with no gaps (tiles horizontally)
  - Scale thumbnails to fit timeline height (maintain aspect ratio with letterboxing)
  - Adjust thumbnail density based on zoom level (more visible when zoomed in)
- **Progressive Loading**:
  - Show placeholder (gray box or spinner) while thumbnails generate
  - Load visible thumbnails first, then surrounding ones
  - Lazy load as user pans/scrolls
- **Visual Integration**:
  - Semi-transparent overlay so markers remain clearly visible
  - Darken unselected regions (outside start/end markers)
  - Optional: Blur or desaturate non-selected regions

### Backend API Addition
Create new Go method in `backend/app.go`:
```go
func (a *App) GenerateTimelineThumbnails(videoPath string, interval int) ([]string, error)
```
- Returns array of thumbnail file paths
- `interval`: seconds between thumbnails
- Uses same caching strategy as main thumbnail generator
- Batch generation with progress events

### Performance Considerations
- Limit thumbnail count (max 50-100 per video)
- Use web workers for image loading (keep UI responsive)
- Consider WebP format for smaller file sizes
- Implement virtual scrolling if rendering hundreds of thumbnails

### User Experience
- Hover over timeline to show larger preview thumbnail at cursor position (tooltip-style)
- Click thumbnail to jump playhead to that position
- Refresh thumbnails if video file changes (detect via fsnotify)

---

## Implementation Priority

Recommended order of implementation based on complexity and impact:

1. **Keyboard Shortcuts** (High impact, medium complexity)
   - Improves workflow immediately
   - Relatively straightforward event handling

2. **Time Ruler with Tick Marks** (High impact, low-medium complexity)
   - Significant visual improvement
   - Pure frontend implementation

3. **Zoom Controls** (High impact, medium-high complexity)
   - Essential for precise editing
   - Requires state management and scroll handling

4. **Thumbnail Strip** (High impact, high complexity)
   - Biggest visual enhancement
   - Requires backend API, caching, and async loading
   - Consider as v2 feature after core functionality is solid

---

## Future Enhancements

Additional ideas to consider after core features are implemented:
- Snap-to behavior (markers snap to each other when close)
- Audio waveform overlay (visualize audio levels)
- Marker presets (quick "last 30 seconds", "first minute" buttons)
- Undo/redo stack for marker adjustments
- Timeline minimap for long videos
- Multiple markers/chapter support
