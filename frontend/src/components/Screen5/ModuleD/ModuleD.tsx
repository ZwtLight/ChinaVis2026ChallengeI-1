import { useMemo } from 'react';
import * as echarts from 'echarts';
import { useAllPlayClusterDevelop, useRoleRelationAnalysis } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { ChartWrapper } from '../../Common';



const RELATION_COLOR = '#B06A5A';
// 当前剧本曲线使用低饱和青蓝色系
const CURRENT_ACTION_COLOR = '#5F7F78';
const CURRENT_SING_COLOR = '#7FA099';
const SET_SING_COLOR = '#D4A574';

const X_LABELS = Array.from({ length: 10 }, (_, i) => `${(i + 1) * 10}%`);

function computeStats(plays: { action_curve: number[]; sing_curve: number[] }[]) {
  const len = 10;
  const empty = new Array(len).fill(0);
  const valid = plays.filter(p => Array.isArray(p.action_curve) && Array.isArray(p.sing_curve));
  if (valid.length === 0) {
    return {
      actionMean: empty, actionStd: empty,
      singMean: empty, singStd: empty,
    };
  }
  const actionMean = new Array(len).fill(0);
  const singMean = new Array(len).fill(0);
  valid.forEach((p) => {
    for (let i = 0; i < len; i++) {
      actionMean[i] += p.action_curve[i] ?? 0;
      singMean[i] += p.sing_curve[i] ?? 0;
    }
  });
  for (let i = 0; i < len; i++) {
    actionMean[i] /= valid.length;
    singMean[i] /= valid.length;
  }
  const actionStd = new Array(len).fill(0);
  const singStd = new Array(len).fill(0);
  valid.forEach((p) => {
    for (let i = 0; i < len; i++) {
      const da = (p.action_curve[i] ?? 0) - actionMean[i];
      const ds = (p.sing_curve[i] ?? 0) - singMean[i];
      actionStd[i] += da * da;
      singStd[i] += ds * ds;
    }
  });
  for (let i = 0; i < len; i++) {
    actionStd[i] = Math.sqrt(actionStd[i] / valid.length);
    singStd[i] = Math.sqrt(singStd[i] / valid.length);
  }
  return { actionMean, actionStd, singMean, singStd };
}

export function ModuleD() {
  
  const { playLabel, selectedPlayId, selectedRelationCategory, selectedHeatmapY } = useGlobalState();
  const { data: developData, loading: developLoading, error: developError } = useAllPlayClusterDevelop();
  const { data: relationData, loading: relationLoading, error: relationError } = useRoleRelationAnalysis();

  const developMap = useMemo(() => {
    if (!developData) return new Map<string, { action_curve: number[]; sing_curve: number[]; play_name: string }>();
    return new Map(
      developData.map((d) => [
        String(d.play_id),
        { action_curve: d.action_curve, sing_curve: d.sing_curve, play_name: d.play_name },
      ])
    );
  }, [developData]);

  const selectedSet = useMemo(() => {
    if (!relationData) return { label: '默认：冲突对抗 · 神异教化', playIds: [] as string[] };
    const catIdx = relationData.relation_categories.indexOf(selectedRelationCategory);
    const isTheme = relationData.themes.includes(selectedHeatmapY);
    const yLabels = isTheme ? relationData.themes : relationData.narrative_modes;
    const yIdx = yLabels.indexOf(selectedHeatmapY);

    let playIds: string[] = [];
    if (catIdx >= 0 && yIdx >= 0) {
      const raw = isTheme ? relationData.heatmap.topic_raw : relationData.heatmap.narrative_raw;
      const cell = raw.find((r) => r.x === catIdx && r.y === yIdx);
      playIds = cell?.play_ids ?? [];
    }

    // fallback to default 冲突对抗 + 神异教化 if current selection has no plays
    if (playIds.length === 0 && (selectedRelationCategory !== '冲突对抗' || selectedHeatmapY !== '神异教化')) {
      const defaultCatIdx = relationData.relation_categories.indexOf('冲突对抗');
      const defaultYIdx = relationData.themes.indexOf('神异教化');
      if (defaultCatIdx >= 0 && defaultYIdx >= 0) {
        const cell = relationData.heatmap.topic_raw.find(
          (r) => r.x === defaultCatIdx && r.y === defaultYIdx
        );
        playIds = cell?.play_ids ?? [];
        return { label: '默认：冲突对抗 · 神异教化', playIds };
      }
    }

    return { label: `${selectedRelationCategory} · ${selectedHeatmapY}`, playIds };
  }, [relationData, selectedRelationCategory, selectedHeatmapY]);

  

  const { currentAction, currentSing, setAction, setSing, setActionStd, setSingStd } = useMemo(() => {
    const empty = new Array(10).fill(0);
    let currentAction = empty;
    let currentSing = empty;
    if (selectedPlayId && developMap.has(selectedPlayId)) {
      const p = developMap.get(selectedPlayId)!;
      currentAction = p.action_curve;
      currentSing = p.sing_curve;
    }

    const setPlays = selectedSet.playIds
      .map((pid) => developMap.get(pid))
      .filter(Boolean) as { action_curve: number[]; sing_curve: number[] }[];
    const stats = computeStats(setPlays);
    
    return {
      currentAction,
      currentSing,
      setAction: stats.actionMean,
      setSing: stats.singMean,
      setActionStd: stats.actionStd,
      setSingStd: stats.singStd,
    };
  }, [developMap, selectedPlayId, selectedSet]);

  const option = useMemo<echarts.EChartsOption>(() => {
    const series: echarts.SeriesOption[] = [];

    if (selectedPlayId && developMap.has(selectedPlayId)) {
      const playName = playLabel(selectedPlayId, developMap.get(selectedPlayId)?.play_name ?? '当前剧本');
      series.push({
        name: `${playName}·行动指数`,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: CURRENT_ACTION_COLOR, width: 3 },
        itemStyle: { color: CURRENT_ACTION_COLOR },
        animationDuration: 1500,
        animationEasing: 'cubicOut',
        data: currentAction,
      });
      series.push({
        name: `${playName}·唱段密度`,
        type: 'line',
        smooth: true,
        symbol: 'none',
        lineStyle: { color: CURRENT_SING_COLOR, width: 3, type: 'dashed' },
        itemStyle: { color: CURRENT_SING_COLOR },
        animationDuration: 1500,
        animationEasing: 'cubicOut',
        data: currentSing,
      });
    }

        // 行动指数置信区间（均值 ± 标准差）
    const actionLower = setAction.map((m, i) => Math.max(0, m - setActionStd[i]));
    const actionBand = setAction.map((_m, i) => setActionStd[i] * 2);
    series.push({
      name: '',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { opacity: 0 },
      areaStyle: { opacity: 0 },
      stack: 'action-band',
      data: actionLower,
      silent: true,
      animation: false,
      tooltip: { show: false },
    });
    series.push({
      name: '',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { opacity: 0 },
      areaStyle: { color: RELATION_COLOR, opacity: 0.22 },
      stack: 'action-band',
      data: actionBand,
      silent: true,
      animation: false,
      tooltip: { show: false },
    });

    // 唱段密度置信区间
    const singLower = setSing.map((m, i) => Math.max(0, m - setSingStd[i]));
    const singBand = setSing.map((_m, i) => setSingStd[i] * 2);
    series.push({
      name: '',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { opacity: 0 },
      areaStyle: { opacity: 0 },
      stack: 'sing-band',
      data: singLower,
      silent: true,
      animation: false,
      tooltip: { show: false },
    });
    series.push({
      name: '',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { opacity: 0 },
      areaStyle: { color: SET_SING_COLOR, opacity: 0.22 },
      stack: 'sing-band',
      data: singBand,
      silent: true,
      animation: false,
      tooltip: { show: false },
    });
    

    series.push({
      name: '选中集·行动指数均值',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { color: RELATION_COLOR, width: 3 },
      itemStyle: { color: RELATION_COLOR },
      animationDuration: 1500,
      animationEasing: 'cubicOut',
      data: setAction,
    });
    series.push({
      name: '选中集·唱段密度均值',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { color: SET_SING_COLOR, width: 3, type: 'dashed' },
      itemStyle: { color: SET_SING_COLOR },
      animationDuration: 1500,
      animationEasing: 'cubicOut',
      data: setSing,
    });

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        backgroundColor: 'rgba(245, 230, 211, 0.98)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontSize: 13, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        axisPointer: {
          type: 'cross',
          label: { backgroundColor: '#8B7355', color: '#F6E9D8', fontSize: 12 },
        },
        formatter: (params: any) => {
          if (!params || params.length === 0) return '';
          const idx = params[0].dataIndex;
          let result = `<span style="font-weight:bold;">进度: ${X_LABELS[idx]}</span><br/>`;
          params.forEach((param: any) => {
            if (!param.seriesName) return;
            result += `<span style="display:inline-block;margin-right:5px;border-radius:8px;width:8px;height:8px;background-color:${param.color};"></span>${param.seriesName}: ${(param.value * 100).toFixed(1)}%<br/>`;
          });
          return result;
        },
      },
      legend: {
        data: series.map((s) => s.name as string).filter((name) => name !== ''),
        type: 'scroll',
        left: 10,
        right: 10,
        bottom: 35,
        textStyle: { fontSize: 11, color: '#5D3A1A', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        itemWidth: 12,
        itemHeight: 8,
      },
      grid: {
        left: 40,
        right: 15,
        top: 10,
        bottom: 80,
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: X_LABELS,
        name: '剧情进度',
        nameLocation: 'middle',
        nameGap: 22,
        nameTextStyle: { color: '#3D2914', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        axisLabel: {
          fontSize: 11,
          color: '#3D2914',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
        },
        axisLine: { lineStyle: { color: '#8B7355' } },
        axisTick: { show: false },
        splitLine: { show: false },
      },
      yAxis: {
        type: 'value',
        name: '强度',
        nameTextStyle: { color: '#3D2914', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        min: 0,
        max: (() => {
          const allValues = [
            ...currentAction,
            ...currentSing,
            ...setAction,
            ...setSing,
          ];
          const rawMax = allValues.length ? Math.max(...allValues) : 0.1;
          return Math.max(0.1, Math.ceil(rawMax * 10) / 10);
        })(),
        axisLabel: {
          fontSize: 11,
          color: '#3D2914',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
          formatter: (v: number) => `${(v * 100).toFixed(0)}%`,
        },
        axisLine: { lineStyle: { color: '#8B7355' } },
        axisTick: { show: false },
        splitLine: { lineStyle: { type: 'dashed', color: 'rgba(205, 133, 63, 0.3)' } },
      },
      series,
    };
  }, [currentAction, currentSing, setAction, setSing, setActionStd, setSingStd, selectedPlayId, developMap, playLabel]);

  const loading = developLoading || relationLoading;
  const error = developError || relationError;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#F6E9D8',
        borderRadius: '8px',
        border: 'none',
        padding: '8px',
        boxSizing: 'border-box',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '6px',
        }}
      >
        <h3
          style={{
            fontSize: '16px',
            color: '#3D2914',
            margin: 0,
            fontFamily: '华文楷体, KaiTi, STKaiti, serif',
            fontWeight: 'bold',
          }}
        >
          <span
            style={{
              paddingBottom: '4px',
              borderBottom: '2.5px solid #CD853F',
              display: 'inline-block',
            }}
          >
            意脉长河
          </span>
        </h3>
        <div
          style={{
            fontSize: '12px',
            color: '#5D3A1A',
            fontFamily: '华文楷体, KaiTi, STKaiti, serif',
          }}
        >
          {selectedSet.label}
        </div>
      </div>
      <ChartWrapper loading={loading} error={error} option={option} style={{ flex: 1 }} />
    </div>
  );
}
