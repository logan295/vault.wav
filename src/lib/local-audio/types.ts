export type LocalVolume = {
  id: string;
  name: string;
  selected: boolean;
  rekordboxDetected?: boolean;
};

export type RekordboxCue = {
  kind: "memory" | "hot";
  slot: number | null;
  timeMs: number;
  loopEndMs: number | null;
  label: string | null;
  colorHex: string | null;
};

export type RekordboxMetadata = {
  trackId: number;
  analysisPath: string | null;
  bpm: number | null;
  musicalKey: string | null;
  beatCount: number;
  firstBeatMs: number | null;
  cues: RekordboxCue[];
  playlistNames: string[];
  analysisVersion?: number;
};

export type LocalTrack = {
  performance?: {laserShow?:import("./laser-timeline").LaserTimeline;bpm?:number;musicalKey?:string;firstBeatSecs?:number;cue?:number;hotCues?:(number|null)[];hotCueLabels?:(string|null)[];analyzedAt?:string;updatedAt?:string};
  id: string;
  volumeId: string;
  sourceName: string;
  relativePath: string;
  title: string;
  artist: string | null;
  album: string | null;
  hasArtwork?: boolean;
  artworkVersion?: string;
  soundcloudUrl?: string;
  soundcloudArtist?: string;
  durationSecs: number | null;
  sampleRate: number | null;
  bitDepth: number | null;
  bitrateKbps: number | null;
  channels: number | null;
  codec: string | null;
  bpm?: number | null;
  musicalKey?: string | null;
  rekordbox?: RekordboxMetadata | null;
  fileSize: number;
  modifiedAtMs: number;
  available: boolean;
};

export type LocalLibraryIndex = {
  version: 1 | 2 | 3;
  selectedVolumeIds: string[];
  excludedVolumeIds?: string[];
  tracks: Omit<LocalTrack, "available">[];
  scannedAt: string | null;
};

export type LocalPlaylist = {
  description?: string;
  coverColor?: string;
  coverId?: string | null;
  usbVolumeName?: string;
  usbConnected?: boolean;
  id: string;
  name: string;
  trackIds: string[];
  createdAt: string;
  updatedAt: string;
};
