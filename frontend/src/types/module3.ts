export interface Module3PlayRecord {
  index: number;
  originalIndex: number;
  playId: string;
  scriptId: string;
  playName: string;
  genre: string;
  period: string;
  confidence: number;
  cluster: string;
  themeTags: string[];
  themeScores: Record<string, number>;
  originalFilename: string;
  sourceSummary: string;
  periodEvidence: string;
  periodReasoning: string;
}

export interface Module3RiverMode {
  title: string;
  labels: string[];
  base: number[];
  phaseLabels: string[][];
  marks: { label: string; index: number }[];
  dividers: string[];
  metric?: string;
  counts?: number[];
  totals?: number[];
  meta: Record<string, { keywords: string; values: number[] }>;
}

export interface Module3MultiPanel {
  id: string;
  name: string;
  icon: string;
  color?: string;
  labels: string[];
  records: (Module3PlayRecord | null)[];
  binCounts: number[];
  base: number[];
  data: Record<string, number[]>;
  sourceCount: number;
  description: string;
}

export interface Module3AnalysisData {
  cooccurrence: [string, string, number][];
  multi: Module3MultiPanel[];
  playRecords: Module3PlayRecord[];
  riverModes: {
    era: Module3RiverMode;
  };
  analysisSummary: {
    total: number;
    periodCounts: number[];
    genreCounts: Record<string, number>;
    source: string;
  };
}
