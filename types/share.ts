export enum ShareContentType {
  TEXT = "text",
  IMAGE = "image",
  URL = "url",
  FILE = "file",
  MULTIPLE = "multiple",
}

export enum ShareDestination {
  GALLERY = "gallery",
  DOCUMENTS = "documents",
  NOTES = "notes",
  DEFAULT = "share", // Default share screen
}

export interface SharedItem {
  type: ShareContentType;
  content: string; // URI or text content
  mimeType?: string;
  fileName?: string;
  fileSize?: number;
}

export interface ShareIntent {
  type: ShareContentType;
  items: SharedItem[];
  timestamp: number;
}

export interface ShareIntentState {
  shareIntent: ShareIntent | null;
  isLoading: boolean;
  error: string | null;
}
