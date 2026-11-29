export type ScenarioType = "empty" | "occupied" | "items_only";
export type TableStatus = "GREEN" | "RED" | "BLUE";
export type AIMode = "gemini" | "cache_only" | "yolo";
export type DemoPreset = "default" | "library_blue_demo" | "below_threshold_demo";

export interface DetectionBox {
  label: string;
  /** [y_min, x_min, y_max, x_max] normalized to 0-1000 */
  box_2d: [number, number, number, number];
}

export interface VisionResult {
  person_detected: boolean;
  items: string[];
  scene_summary: string;
  detections: DetectionBox[];
  cache_hit: boolean;
  engine: string;
  latency_ms: number;
}

export interface TableState {
  table_id: string;
  zone: string;
  label: string;
  scenario: ScenarioType;
  status: TableStatus;
  unattended_minutes: number;
  threshold_blocked: boolean;
  image_url: string;
  image_sha256: string;
  vision: VisionResult;
  analyzing: boolean;
  last_updated: string;
}

export interface ZoneStats {
  zone: string;
  display_name: string;
  total_tables: number;
  green_count: number;
  red_count: number;
  blue_count: number;
  occupancy_ratio: number;
  occupancy_threshold: number;
  unattended_limit_minutes: number;
  action_button_label: string;
}

export interface StaffActionLog {
  id: number;
  table_id: string;
  zone: string;
  action_label: string;
  unattended_minutes: number;
  detected_items: string[];
  sim_time: string;
  created_at: string;
}

export interface ClockState {
  sim_minutes: number;
  formatted_time: string;
  paused: boolean;
  minutes_per_second: number;
}

export interface VisionStatusInfo {
  requested_mode: AIMode;
  active_engine: string;
  gemini_configured: boolean;
  gemini_model: string;
  api_key_masked: string | null;
  cache_entries: int;
  api_calls_made: number;
  cache_hits: number;
  queue_size: number;
  last_error: string | null;
}

type int = number;

export interface SimulationSnapshot {
  zones: Record<string, ZoneStats>;
  tables: TableState[];
  clock: ClockState;
  vision_status: VisionStatusInfo;
  recent_logs: StaffActionLog[];
}
