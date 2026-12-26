export interface Play {
  id: string;
  name: string;
  author: string;
  year: string;
}

export interface PlaysResponse {
  plays: Play[];
}

export interface SankeyNode {
  name: string;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
}

export interface SankeyData {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export interface SankeyPeriodGenreThemeLink extends SankeyLink {
  play_ids: string[];
}

export interface SankeyPeriodGenreThemeData {
  nodes: SankeyNode[];
  links: SankeyPeriodGenreThemeLink[];
}

export interface RoleRelationAnalysis {
  relation_categories: string[];
  category_colors: Record<string, string>;
  themes: string[];
  narrative_modes: string[];
  total_plays: number;
  relation_totals: Record<string, number>;
  play_relation_cats: Record<string, Record<string, number>>;
  play_themes: Record<string, string[]>;
  play_narrative: Record<string, string | null>;
  sankey: SankeyPeriodGenreThemeData;
  triad: {
    nodes: { name: string; group: string; value: number }[];
    edges: { source: string; target: string; value: number }[];
  };
  heatmap: {
    topic: { x: number; y: number; value: number }[];
    narrative: { x: number; y: number; value: number }[];
    topic_raw: { x: number; y: number; count: number; play_ids: string[] }[];
    narrative_raw: { x: number; y: number; count: number; play_ids: string[] }[];
  };
}

export interface NetworkNode {
  id: string;
  group: string;
  degree: number;
}

export interface NetworkEdge {
  source: string;
  target: string;
  weight: number;
}

export interface CharacterNetwork {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}

export interface ThemeNetwork {
  nodes: NetworkNode[];
  edges: NetworkEdge[];
}

export interface Stage {
  start: number;
  end: number;
  label: string;
}

export interface NarrativeCurve {
  play_id: string;
  play_name: string;
  progress: number[];
  tension: number[];
  stages: Stage[];
  emotion_polarity: number[];
  action_density: number[];
}

export interface RoleThemeStage {
  play_id: string;
  play_name: string;
  stages: string[];
  roles: string[];
  main_themes: Record<string, string[]>;
  matrix: number[][];
}

export interface ThemeRiver {
  play_id: string;
  play_name: string;
  progress: number[];
  themes: Record<string, number[]>;
  theme_colors: Record<string, string>;
}

export interface PlayClusterPlaceItem {
  play_id: string;
  play_name: string;
  final_cluster: number;
  scatter_x: number;
  scatter_y: number;
  was_originally_noise: boolean;
}

export interface PlayClusterDevelopItem {
  filename: string;
  play_name: string;
  play_id: number;
  total_rows: number;
  n_sections: number;
  sing_ratio: number;
  speak_ratio: number;
  action_ratio: number;
  n_ban_types: number;
  sheng_ratio: number;
  dan_ratio: number;
  jing_ratio: number;
  chou_ratio: number;
  avg_sing_len: number;
  action_curve: number[];
  sing_curve: number[];
  peak_action_event?: string;
  raw_cluster: number;
  final_cluster: number;
  is_noise_reassigned: boolean;
  assignment_confidence: number;
  scatter_x: number;
  scatter_y: number;
}

export interface ClusterTrendItem {
  count: number;
  action_mean: number[];
  action_std: number[];
  sing_mean: number[];
  sing_std: number[];
}

export interface ClusterTrends {
  [clusterKey: string]: ClusterTrendItem;
}

export interface PlayInfoItem {
  script_id: string;
  play_id: number;
  title: string;
  primary_genre: string;
  primary_theme: string;
  genre_tags: string[];
  theme_tags: string[];
  story_period: string;
}

export interface GlobalState {
  selectedPlayId: string;
  selectedStage: number | null;
  highlightedRole: string | null;
  highlightedTheme: string | null;
  highlightedRoleType: string | null;
}

export * from './module3';