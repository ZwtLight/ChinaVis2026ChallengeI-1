import { useState, useEffect, useCallback } from 'react';
import type {
  PlaysResponse,
  SankeyData,
  SankeyPeriodGenreThemeData,
  RoleRelationAnalysis,
  CharacterNetwork,
  ThemeNetwork,
  NarrativeCurve,
  RoleThemeStage,
  ThemeRiver,
  PlayClusterPlaceItem,
  PlayClusterDevelopItem,
  ClusterTrends,
  PlayInfoItem,
  Module3AnalysisData
} from '../types';

const API_BASE = '/api';

async function fetchJSON<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
}

export function loadModule1(signal: AbortSignal) {
  return fetchJSON<unknown>(`${API_BASE}/module1_data`, { cache: 'no-store', signal });
}

export interface NetworkData {
  plays: Array<{ id: string; name: string; nodes: unknown[]; edges: unknown[] }>;
}

export function useModule2Network() {
  const [data, setData] = useState<NetworkData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchJSON<NetworkData>(`${API_BASE}/module2_network`, { signal })
      .then(result => {
        if (!result.plays?.length) throw new Error('暂无剧目关系数据');
        if (!signal.aborted) setData(result);
      })
      .catch(err => { if (!signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, []);
  return { data, error };
}

export function usePlays() {
  const [data, setData] = useState<PlaysResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<PlaysResponse>(`${API_BASE}/plays`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useSankeyData(playId: string) {
  const [data, setData] = useState<SankeyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<SankeyData>(`${API_BASE}/sankey_data?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  return { data, loading, error };
}

export function useSankeyPeriodGenreTheme() {
  const [data, setData] = useState<SankeyPeriodGenreThemeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<SankeyPeriodGenreThemeData>(`${API_BASE}/sankey_period_genre_theme`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useRoleRelationAnalysis() {
  const [data, setData] = useState<RoleRelationAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<RoleRelationAnalysis>(`${API_BASE}/role_relation_analysis`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useCharacterNetwork(playId: string) {
  const [data, setData] = useState<CharacterNetwork | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<CharacterNetwork>(`${API_BASE}/character_network?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  return { data, loading, error };
}

export function useThemeNetwork(playId: string) {
  const [data, setData] = useState<ThemeNetwork | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<ThemeNetwork>(`${API_BASE}/theme_network?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  return { data, loading, error };
}

export function useNarrativeCurve(playId: string | null) {
  const [data, setData] = useState<NarrativeCurve | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(() => {
    if (playId === null) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    fetchJSON<NarrativeCurve>(`${API_BASE}/narrative_curve?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
}

export function useRoleThemeStage(playId: string) {
  const [data, setData] = useState<RoleThemeStage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(() => {
    setLoading(true);
    fetchJSON<RoleThemeStage>(`${API_BASE}/role_theme_stage?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
}

export function useThemeRiver(playId: string) {
  const [data, setData] = useState<ThemeRiver | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(() => {
    setLoading(true);
    fetchJSON<ThemeRiver>(`${API_BASE}/theme_river?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, loading, error, refetch };
}

export function usePlayClusterPlace() {
  const [data, setData] = useState<PlayClusterPlaceItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<PlayClusterPlaceItem[]>(`${API_BASE}/play_cluster_place`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function usePlayClusterDevelop(playId: string | null) {
  const [data, setData] = useState<PlayClusterDevelopItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!playId) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    fetchJSON<PlayClusterDevelopItem>(`${API_BASE}/play_cluster_develop?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  return { data, loading, error };
}

export function useAllPlayClusterDevelop() {
  const [data, setData] = useState<PlayClusterDevelopItem[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<PlayClusterDevelopItem[]>(`${API_BASE}/play_cluster_develop`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function useClusterTrends() {
  const [data, setData] = useState<ClusterTrends | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<ClusterTrends>(`${API_BASE}/cluster_trends`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}

export function usePlayInfo(playId: string | null) {
  const [data, setData] = useState<PlayInfoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!playId) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    fetchJSON<PlayInfoItem>(`${API_BASE}/play_info?play_id=${playId}`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [playId]);

  return { data, loading, error };
}

export function useModule3ThemeAnalysis() {
  const [data, setData] = useState<Module3AnalysisData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchJSON<Module3AnalysisData>(`${API_BASE}/module3_theme_analysis`)
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return { data, loading, error };
}