
export enum AppStatus {
  IDLE,
  ANALYZING,
  FETCHING_INFO,
  GENERATING_AUDIO,
  READY,
  ERROR,
}

export interface GroundingSource {
  web?: {
    uri: string;
    title: string;
  };
}
