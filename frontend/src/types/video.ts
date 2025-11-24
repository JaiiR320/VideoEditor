import { video } from "../../wailsjs/go/models";

/**
 * Video data that includes both the playback URL and the file path
 */
export interface Video extends video.FileData {
  /** The file system path to the video file */
  path: string;
}
