import { useEffect, useMemo, useState } from 'react';
import * as echarts from 'echarts';
import { useRoleRelationAnalysis, useAllPlayClusterDevelop } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { ChartWrapper } from '../../Common';



type HeatmapMode = 'topic' | 'narrative';

function averageCurves(plays: { action_curve: number[]; sing_curve: number[] }[]) {
  const len = 10;
  const action = new Array(len).fill(0);
  const sing = new Array(len).fill(0);
  const valid = plays.filter((p) => Array.isArray(p.action_curve) && Array.isArray(p.sing_curve));
  if (valid.length === 0) return { action, sing };
  valid.forEach((p) => {
    for (let i = 0; i < len; i++) {
      action[i] += p.action_curve[i] ?? 0;
      sing[i] += p.sing_curve[i] ?? 0;
    }
  });
  return {
    action: action.map((v) => v / valid.length),
    sing: sing.map((v) => v / valid.length),
  };
}

function curveDeviation(
  actionA: number[],
  actionB: number[],
  singA: number[],
  singB: number[]
) {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const da = (actionA[i] ?? 0) - (actionB[i] ?? 0);
    const ds = (singA[i] ?? 0) - (singB[i] ?? 0);
    sum += da * da + ds * ds;
  }
  return sum / 10;
}

export function ModuleCLower() {
  
  const { data, loading: relationLoading, error: relationError } = useRoleRelationAnalysis();
  const { data: developData, loading: developLoading, error: developError } = useAllPlayClusterDevelop();
  const [mode, setMode] = useState<HeatmapMode>('topic');
  const {
    selectedPlayId,
    selectedRelationCategory,
    setSelectedRelationCategory,
    selectedHeatmapY,
    setSelectedHeatmapY,
  } = useGlobalState();

  

  const developMap = useMemo(() => {
    if (!developData) return new Map<string, { action_curve: number[]; sing_curve: number[] }>();
    return new Map(
      developData.map((d) => [
        String(d.play_id),
        { action_curve: d.action_curve, sing_curve: d.sing_curve },
      ])
    );
  }, [developData]);

  // 每个格子的平均行动/唱段曲线
  const cellCurves = useMemo(() => {
    const res = new Map<string, { action: number[]; sing: number[] }>();
    if (!data || developMap.size === 0) return res;
    const raw = mode === 'topic' ? data.heatmap.topic_raw : data.heatmap.narrative_raw;
    raw.forEach((cell) => {
      const plays = cell.play_ids
        .map((pid) => developMap.get(pid))
        .filter(Boolean) as { action_curve: number[]; sing_curve: number[] }[];
      res.set(`${cell.x}|${cell.y}`, averageCurves(plays));
    });
    return res;
  }, [data, developMap, mode]);

  // 有选中剧本时，自动计算偏差最小的格子并高亮
  useEffect(() => {
    if (!selectedPlayId || !data || developMap.size === 0) {
      return;
    }
    const play = developMap.get(selectedPlayId);
    if (!play) {
      return;
    }
    const raw = mode === 'topic' ? data.heatmap.topic_raw : data.heatmap.narrative_raw;
    let bestX = -1;
    let bestY = -1;
    let minDev = Infinity;
    raw.forEach((cell) => {
      const avg = cellCurves.get(`${cell.x}|${cell.y}`);
      if (!avg) return;
      const dev = curveDeviation(play.action_curve, avg.action, play.sing_curve, avg.sing);
      if (dev < minDev) {
        minDev = dev;
        bestX = cell.x;
        bestY = cell.y;
      }
    });
    if (bestX >= 0 && bestY >= 0) {
      setSelectedRelationCategory(data.relation_categories[bestX]);
      setSelectedHeatmapY(
        mode === 'topic' ? data.themes[bestY] : data.narrative_modes[bestY]
      );
    }
  }, [selectedPlayId, data, mode, cellCurves, developMap, setSelectedRelationCategory, setSelectedHeatmapY]);

  const { categories, yLabels, heatmapData, rawMap, selectedX, selectedY } = useMemo(() => {
    if (!data) {
      return {
        categories: [] as string[],
        yLabels: [] as string[],
        heatmapData: [] as any[],
        rawMap: new Map<string, { count: number; play_ids: string[] }>(),
        selectedX: -1,
        selectedY: -1,
      };
    }

    const categories = data.relation_categories;
    const yLabels = mode === 'topic' ? data.themes : data.narrative_modes;
    const raw = mode === 'topic' ? data.heatmap.topic : data.heatmap.narrative;
    const rawCounts = mode === 'topic' ? data.heatmap.topic_raw : data.heatmap.narrative_raw;
    const map = new Map<string, { count: number; play_ids: string[] }>();
    rawCounts.forEach((item) => map.set(`${item.x}|${item.y}`, { count: item.count, play_ids: item.play_ids }));

    const selX = categories.indexOf(selectedRelationCategory);
    const selY = yLabels.indexOf(selectedHeatmapY);
    const dataArr = raw.map((item) => {
      const isSelected = item.x === selX && item.y === selY;
      return {
        value: [item.x, item.y, item.value],
        itemStyle: isSelected
          ? {
              borderColor: '#F4F4AF',
              borderWidth: 3,
            }
          : undefined,
      };
    });

    return {
      categories,
      yLabels,
      heatmapData: dataArr,
      rawMap: map,
      selectedX: selX,
      selectedY: selY,
    };
  }, [data, mode, selectedRelationCategory, selectedHeatmapY]);

  const option = useMemo<echarts.EChartsOption>(() => {
    if (!data || categories.length === 0) {
      return {
        backgroundColor: 'transparent',
        series: [{ type: 'heatmap', data: [] }],
      };
    }

    return {
      backgroundColor: 'transparent',
      tooltip: {
        position: 'top',
        backgroundColor: 'rgba(246, 233, 216, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: {
          color: '#3D2914',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
          fontSize: 13,
        },
        formatter: (params: any) => {
          const cat = categories[params.value[0]];
          const yLabel = yLabels[params.value[1]];
          const raw = rawMap.get(`${params.value[0]}|${params.value[1]}`);
          return `${cat} · ${yLabel}<br/>归一化占比: <strong>${params.value[2].toFixed(1)}%</strong><br/>剧本数: ${raw?.count ?? 0}`;
        },
      },
      grid: {
        left: '20%',
        right: '5%',
        top: '5%',
        bottom: '21%',
      },
      xAxis: {
        type: 'category',
        data: categories,
        splitArea: { show: true },
        axisLabel: {
          fontSize: 12,
          color: 'rgba(61, 41, 20, 0.5)',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
          interval: 0,
          rotate: 15,
        },
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisTick: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      },
      yAxis: {
        type: 'category',
        data: yLabels,
        splitArea: { show: true },
        axisLabel: {
          fontSize: 12,
          color: 'rgba(61, 41, 20, 0.5)',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
        },
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisTick: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
      },
      visualMap: {
        min: 5,
        max: 25,
        calculable: true,
        orient: 'horizontal',
        left: '25%',
        bottom: '3%',
        itemWidth: 20,
        itemHeight: 200,
        textStyle: {
          color: '#3D2914',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
        },
        inRange: {
          color: ['#F6E9D8', '#DEB887', '#CD853F', '#A0522D', '#6B4226'],
        },
      },
      series: [
        {
          type: 'heatmap',
          data: heatmapData,
          label: {
            show: true,
            fontSize: 10,
            color: '#3D2914',
            fontFamily: '华文楷体, KaiTi, STKaiti, serif',
            formatter: (params: any) => `${params.value[2].toFixed(0)}%`,
          },
          emphasis: {
            itemStyle: {
              shadowBlur: 8,
              shadowColor: 'rgba(139, 69, 19, 0.5)',
            },
          },
        },
      ],
    };
  }, [data, categories, yLabels, heatmapData, rawMap]);

  const handleChartClick = (params: any) => {
    const x = params.value?.[0] ?? params.data?.value?.[0];
    const y = params.value?.[1] ?? params.data?.value?.[1];
    if (typeof x === 'number' && typeof y === 'number') {
      setSelectedRelationCategory(categories[x]);
      setSelectedHeatmapY(yLabels[y]);
    }
  };

  const handleModeChange = (next: HeatmapMode) => {
    setMode(next);
    if (!data) return;
    const yLabels = next === 'topic' ? data.themes : data.narrative_modes;
    if (!yLabels.includes(selectedHeatmapY)) {
      setSelectedHeatmapY(yLabels[0]);
    }
  };

  const selectionLabel = selectedX >= 0 && selectedY >= 0
    ? `${categories[selectedX]} · ${yLabels[selectedY]}`
    : '默认：冲突对抗 · 神异教化';

  const loading = relationLoading || developLoading;
  const error = relationError || developError;

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        padding: '8px',
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: '#F6E9D8',
        borderRadius: '8px',
        border: 'none',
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
          <span style={{ paddingBottom: '4px', borderBottom: '2.5px solid #CD853F', display: 'inline-block' }}>
            映照万象
          </span>
        </h3>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={() => handleModeChange('topic')}
            style={{
              padding: '4px 10px',
              fontSize: '12px',
              border: '1px solid #CD853F',
              borderRadius: '4px',
              cursor: 'pointer',
              background: mode === 'topic' ? '#8B4513' : 'transparent',
              color: mode === 'topic' ? '#F6E9D8' : '#5D3A1A',
              fontFamily: '华文楷体, KaiTi, STKaiti, serif',
            }}
          >
            主题
          </button>
          <button
            onClick={() => handleModeChange('narrative')}
            style={{
              padding: '4px 10px',
              fontSize: '12px',
              border: '1px solid #CD853F',
              borderRadius: '4px',
              cursor: 'pointer',
              background: mode === 'narrative' ? '#8B4513' : 'transparent',
              color: mode === 'narrative' ? '#F6E9D8' : '#5D3A1A',
              fontFamily: '华文楷体, KaiTi, STKaiti, serif',
            }}
          >
            叙事模式
          </button>
        </div>
      </div>
      <div
        style={{
          fontSize: '12px',
          color: '#5D3A1A',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
          marginBottom: '4px',
          minHeight: '18px',
        }}
      >
        当前选中：{selectionLabel}
      </div>
      <ChartWrapper
        option={option}
        loading={loading}
        error={error}
        onChartClick={handleChartClick}
        style={{ flex: 1, minHeight: '160px' }}
      />
    </div>
  );
}
