import { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import * as echarts from 'echarts';
import { ANCIENT_THEME } from '../../lib/echartsTheme';
import { useModule3ThemeAnalysis } from '../../hooks/useApi';
import { createPlayLabel } from '../../lib/playIdentity';
import { useGlobalState } from '../../hooks/useGlobalState';
import type { Module3MultiPanel, Module3PlayRecord, Module3RiverMode } from '../../types';
import './Screen3.css';

const themeOrder = ['忠义家国', '权谋政治', '亲情伦理', '爱情婚姻', '正义审判', '冲突复仇', '命运悲剧', '神异教化'];
const genreOrder = [
  { id: 'mini-history', name: '历史戏', icon: '史', color: '#7A3E3B' },
  { id: 'mini-family', name: '家庭戏', icon: '家', color: '#8A8F5A' },
  { id: 'mini-case', name: '公案戏', icon: '案', color: '#577591' },
  { id: 'mini-love', name: '爱情戏', icon: '爱', color: '#638D8D' },
  { id: 'mini-legend', name: '传奇戏', icon: '传', color: '#465766' },
  { id: 'mini-world', name: '世情戏', icon: '世', color: '#708A70' }
];
const fixedColors: Record<string, string> = {
  '忠义家国': '#8A3C37',
  '权谋政治': '#A07540',
  '亲情伦理': '#9DA054',
  '爱情婚姻': '#529898',
  '正义审判': '#4D7EA3',
  '冲突复仇': '#965D53',
  '命运悲剧': '#7D598C',
  '神异教化': '#3E5D74'
};

interface EvidenceItem {
  theme: string;
  cluster: string;
  scene: string;
  strength: number;
  keywords: string;
  roles: string;
  quote: string;
  summary: string;
  source: string;
  confidence: number;
}

export default function Screen3() {
  const { data } = useModule3ThemeAnalysis();
  const { selectedPlayId } = useGlobalState();
  const playLabel = useMemo(() => createPlayLabel(
    (data?.playRecords ?? []).map(p => ({ id: p.playId, name: p.playName }))
  ), [data]);
  const containerRef = useRef<HTMLDivElement>(null);
  const riverRef = useRef<HTMLDivElement>(null);
  const chordRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const riverChartRef = useRef<echarts.ECharts | null>(null);
  const chordChartRef = useRef<echarts.ECharts | null>(null);
  const miniChartsRef = useRef<{ meta: Module3MultiPanel; chart: echarts.ECharts }[]>([]);
  const [activePlay, setActivePlay] = useState<Module3PlayRecord | null>(null);
  const [evidence, setEvidence] = useState<EvidenceItem | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string | null>(null);
  const [currentMode] = useState('era');

  const dataStore = useMemo(() => {
    if (!data) return null;
    return {
      ...data,
      cooccurrence: data.cooccurrence || [],
      multi: data.multi.map((panel, index) => ({ ...panel, color: panel.color || genreOrder[index]?.color || '#7A3E3B' }))
    };
  }, [data]);

  const findPlayById = useCallback((playId: string) => {
    if (!dataStore) return null;
    const normalized = String(playId).replace(/^0+/, '') || '0';
    return dataStore.playRecords.find(r => r.playId === normalized) ??
           dataStore.playRecords.find(r => r.playName === playId) ??
           null;
  }, [dataStore]);

  const topThemesForRecord = useCallback((record: Module3PlayRecord, count: number) => {
    return themeOrder
      .map(theme => [theme, record.themeScores[theme] || 0] as [string, number])
      .sort((a, b) => b[1] - a[1])
      .slice(0, count);
  }, []);

  const cooccurrenceForRecord = useCallback((record: Module3PlayRecord) => {
    const topThemes = topThemesForRecord(record, 5);
    const edges: [string, string, number][] = [];
    for (let i = 0; i < topThemes.length; i++) {
      for (let j = i + 1; j < topThemes.length; j++) {
        const source = topThemes[i][0];
        const target = topThemes[j][0];
        const value = ((topThemes[i][1] + topThemes[j][1]) / 2) * Math.max(0.2, record.confidence);
        edges.push([source, target, value]);
      }
    }
    const maxValue = Math.max(1, ...edges.map(e => e[2]));
    return edges
      .map(([s, t, v]) => [s, t, Math.round((v / maxValue) * 100) / 100] as [string, string, number])
      .sort((a, b) => b[2] - a[2])
      .slice(0, 12);
  }, [topThemesForRecord]);

  const activeCooccurrence = useMemo(
    () => activePlay ? cooccurrenceForRecord(activePlay) : [],
    [activePlay, cooccurrenceForRecord]
  );

  const panelLabels = useCallback((panel: Module3MultiPanel) => panel.labels || panel.base.map((_, i) => '剧本' + (i + 1)), []);

  const streamTotals = useCallback((valuesByTheme: Record<string, number[]>, labels: string[]) => {
    return labels.map((_, index) => themeOrder.reduce((sum, name) => sum + valuesByTheme[name][index], 0));
  }, []);

  const streamCenter = useCallback((valuesByTheme: Record<string, number[]>, labels: string[]) => {
    const totals = streamTotals(valuesByTheme, labels);
    const positiveThemes = ['忠义家国', '亲情伦理', '爱情婚姻', '神异教化'];
    const tensionThemes = ['权谋政治', '正义审判', '冲突复仇', '命运悲剧'];
    return labels.map((_, index) => {
      const total = totals[index] || 0;
      if (!total) return 0;
      const prev = totals[Math.max(0, index - 1)] || total;
      const next = totals[Math.min(totals.length - 1, index + 1)] || total;
      const positive = positiveThemes.reduce((sum, name) => sum + valuesByTheme[name][index], 0);
      const tension = tensionThemes.reduce((sum, name) => sum + valuesByTheme[name][index], 0);
      const themeBalance = ((positive - tension) / total) * Math.max(...totals) * 0.1;
      const flowSlope = (next - prev) * 0.1;
      return themeBalance + flowSlope;
    });
  }, [streamTotals]);

  const streamBase = useCallback((valuesByTheme: Record<string, number[]>, labels: string[]) => {
    const totals = streamTotals(valuesByTheme, labels);
    const center = streamCenter(valuesByTheme, labels);
    return labels.map((_, index) => center[index] - totals[index] / 2);
  }, [streamTotals, streamCenter]);

  const streamExtent = useCallback((valuesByTheme: Record<string, number[]>, labels: string[]) => {
    const base = streamBase(valuesByTheme, labels);
    const totals = streamTotals(valuesByTheme, labels);
    return Math.max(1, ...labels.flatMap((_, index) => [Math.abs(base[index]), Math.abs(base[index] + totals[index])]));
  }, [streamBase, streamTotals]);

  const roundedAxisMax = useCallback((value: number) => Math.ceil((value * 1.18) / 10) * 10, []);

  const modeAxisMax = useCallback((mode: Module3RiverMode) => {
    const valuesByTheme = Object.fromEntries(themeOrder.map(name => [name, mode.meta[name].values]));
    return roundedAxisMax(streamExtent(valuesByTheme, mode.labels));
  }, [roundedAxisMax, streamExtent]);

  const panelAxisMax = useCallback((panel: Module3MultiPanel) => {
    const labels = panelLabels(panel);
    return roundedAxisMax(streamExtent(panel.data, labels));
  }, [roundedAxisMax, streamExtent, panelLabels]);

  const riverLayerBounds = useCallback((valuesByTheme: Record<string, number[]>, labels: string[]) => {
    const current = streamBase(valuesByTheme, labels);
    const bounds: Record<string, { bottom: number[]; top: number[] }> = {};
    themeOrder.slice().reverse().forEach(name => {
      const bottom = current.slice();
      const top = current.map((value, index) => value + valuesByTheme[name][index]);
      bounds[name] = { bottom, top };
      top.forEach((value, index) => { current[index] = value; });
    });
    return bounds;
  }, [streamBase]);

  const smoothPixelPoints = useCallback((points: number[][], samples = 10) => {
    if (points.length <= 2) return points;
    const result: number[][] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];
      for (let step = 0; step < samples; step++) {
        const t = step / samples;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        result.push([x, y]);
      }
    }
    result.push(points[points.length - 1]);
    return result;
  }, []);

  const makeRiverSeries = useCallback((mode: Module3RiverMode) => {
    const valuesByTheme = Object.fromEntries(themeOrder.map(name => [name, mode.meta[name].values]));
    const bounds = riverLayerBounds(valuesByTheme, mode.labels);
    const activePeriodIndex = activePlay ? mode.labels.indexOf(activePlay.period) : -1;
    const themeSeries = themeOrder.slice().reverse().map(name => ({
      name,
      type: 'custom' as const,
      coordinateSystem: 'cartesian2d' as const,
      clip: true,
      data: mode.labels.map((label, index) => ({ name: label, value: [label, mode.meta[name].values[index]] })),
      renderItem: (params: any, api: any) => {
        if (params.dataIndex !== 0) return { type: 'group' as const, children: [] };
        const topPoints = mode.labels.map((label, index) => api.coord([label, bounds[name].top[index]]));
        const bottomPoints = mode.labels.map((label, index) => api.coord([label, bounds[name].bottom[index]])).reverse();
        const points = smoothPixelPoints(topPoints, 12).concat(smoothPixelPoints(bottomPoints, 12));
        return {
          type: 'polygon' as const,
          shape: { points },
          style: {
            fill: {
              type: 'linear' as const,
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: fixedColors[name] },
                { offset: 1, color: lightenColor(fixedColors[name], 35) }
              ]
            },
            stroke: '#E3C36B',
            lineWidth: 0.45,
            opacity: 0.92,
            shadowBlur: 1.5,
            shadowColor: 'rgba(197,155,69,0.18)'
          },
          emphasis: { style: { opacity: 0.98, lineWidth: 0.8 } }
        };
      },
      emphasis: { focus: 'series' as const }
    }));
    const markerData = mode.labels.map(label => ({ name: label, value: [label, 0] }));
    const markerSeries: any = {
      name: '__marker__',
      type: 'line',
      data: markerData,
      symbol: 'none',
      silent: true,
      tooltip: { show: false },
      lineStyle: { opacity: 0 },
      itemStyle: { opacity: 0 },
      animation: false,
      markLine: {
        silent: true,
        symbol: 'none',
        label: activePlay && activePeriodIndex >= 0 ? {
          show: true,
          formatter: selectedMarkerText(activePlay, playLabel(activePlay.playId, activePlay.playName, 7)),
          position: 'middle',
          distance: [0, -28],
          color: '#24190F',
          fontFamily: 'SimSun',
          fontSize: 12,
          fontWeight: 'bold',
          lineHeight: 15,
          align: 'center',
          verticalAlign: 'top',
          backgroundColor: 'rgba(246, 233, 216, 0.95)',
          borderColor: 'rgba(158,124,76,0.55)',
          borderWidth: 1,
          borderRadius: 5,
          padding: [5, 8],
          shadowBlur: 8,
          shadowColor: 'rgba(18,15,10,0.14)',
          rotate: 0 // <--- 新增这行：顺时针旋转 90 度，让文字和框变为横向
        } : { show: false },
        lineStyle: activePlay
          ? { color: '#A7352A', width: 2.4, type: 'solid', opacity: 0.88 }
          : { color: '#9E7C4C', width: 1, type: 'dashed', opacity: 0.62 },
        data: activePlay && activePeriodIndex >= 0
          ? [{ xAxis: mode.labels[activePeriodIndex] }]
          : mode.labels.map(label => ({ xAxis: label }))
      }
    };
    return [...themeSeries, markerSeries];
  }, [playLabel, activePlay, riverLayerBounds, smoothPixelPoints]);

  const riverTooltip = useCallback((params: any[]) => {
    if (!dataStore) return '';
    const mode = dataStore.riverModes[currentMode as keyof typeof dataStore.riverModes];
    const rank = new Map(themeOrder.map((name, index) => [name, index]));
    const rows = params
      .filter((item: any) => item.seriesName !== '__base__' && item.seriesName !== '__marker__')
      .sort((a: any, b: any) => (rank.get(a.seriesName) || 0) - (rank.get(b.seriesName) || 0));
    const axisName = params[0]?.axisValue || params[0]?.name || '';
    const axisIndex = mode.labels.indexOf(axisName);
    const countLine = mode.counts ? '剧本数量：' + (mode.counts[axisIndex] || 0) + ' 部<br>' : '';
    const totalValue = mode.totals?.[axisIndex] || rows.reduce((sum: number, item: any) => {
      const value = Array.isArray(item.value) ? item.value[1] : item.value;
      return sum + Number(value || 0);
    }, 0);
    return richTooltip('<strong>' + axisName + '</strong><br>' + countLine + '主题规模指数：' + Number(totalValue || 0).toFixed(1) + '/100<br>' + rows.map((item: any) => {
      const start = fixedColors[item.seriesName];
      const end = lightenColor(fixedColors[item.seriesName], 35);
      const value = Array.isArray(item.value) ? item.value[1] : item.value;
      const indexText = '（指数 ' + Number(value || 0).toFixed(1) + '）';
      const marker = '<span style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:linear-gradient(90deg,' + start + ',' + end + ')"></span>';
      return marker + item.seriesName + '：' + Number(value || 0).toFixed(1) + '%' + indexText + '，核心关键词：' + mode.meta[item.seriesName].keywords;
    }).join('<br>'));
  }, [dataStore, currentMode]);

  const riverOption = useCallback((modeKey: string): echarts.EChartsOption => {
    if (!dataStore) return {};
    const mode = dataStore.riverModes[modeKey as keyof typeof dataStore.riverModes];
    const yMax = modeAxisMax(mode);
    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        triggerOn: 'mousemove',
        confine: true,
        backgroundColor: 'rgba(246, 233, 216, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        padding: [8, 10],
        textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 13 },
        axisPointer: { type: 'line', lineStyle: { color: 'rgba(205, 133, 63, 0.6)', type: 'dashed' } },
        formatter: riverTooltip as any,
        position: (pos: any) => [pos[0] + 12, pos[1] + 12]
      },
      grid: { left: 24, right: 110, top: 18, bottom: 25 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: mode.labels,
        axisTick: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, KaiTi, STKaiti, serif', fontSize: 12, margin: 10 }
      },
      yAxis: {
        type: 'value',
        min: -yMax,
        max: yMax,
        interval: yMax,
        splitLine: { show: true, lineStyle: { color: 'rgba(205, 133, 63, 0.15)' } },
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, KaiTi, STKaiti, serif', fontSize: 11 }
      },
      series: [
        ...makeRiverSeries(mode),
        {
          name: '__highlight__',
          type: 'custom',
          coordinateSystem: 'cartesian2d',
          z: 10,
          silent: true,
          data: mode.labels.map((label, index) => ({ name: label, value: [label, 0, index] })),
          renderItem: (params: any, api: any) => {
            const index = params.dataIndex;
            const xStart = api.coord([index - 0.5, 0])[0];
            const xEnd = api.coord([index + 0.5, 0])[0];
            const yStart = api.coord([0, -yMax])[1];
            const yEnd = api.coord([0, yMax])[1];
            const isSelected = selectedPeriod === mode.labels[index];
            return {
              type: 'rect',
              shape: { x: xStart, y: yEnd, width: xEnd - xStart, height: yStart - yEnd },
              style: {
                fill: isSelected ? 'rgba(205, 133, 63, 0.24)' : 'rgba(205, 133, 63, 0.03)'
              },
              emphasis: { style: { fill: 'rgba(205, 133, 63, 0.14)' } },
              select: { style: { fill: 'rgba(205, 133, 63, 0.28)' } }
            };
          },
          emphasis: { focus: 'self' as const },
          animation: false,
          tooltip: { show: false }
        }
      ]
    };
  }, [dataStore, modeAxisMax, riverTooltip, makeRiverSeries, selectedPeriod]);

  const miniOption = useCallback((panel: Module3MultiPanel): echarts.EChartsOption => {
    const yMax = panelAxisMax(panel);
    const labels = panelLabels(panel);
    const bounds = riverLayerBounds(panel.data, labels);
    const layers = themeOrder.slice().reverse().map(name => ({
      name,
      type: 'custom' as const,
      coordinateSystem: 'cartesian2d' as const,
      clip: true,
      z: 2,
      data: labels.map((label, index) => ({ name: label, value: [label, panel.data[name][index]] })),
      renderItem: (params: any, api: any) => {
        if (params.dataIndex !== 0) return { type: 'group' as const, children: [] };
        const topPoints = labels.map((label, index) => api.coord([label, bounds[name].top[index]]));
        const bottomPoints = labels.map((label, index) => api.coord([label, bounds[name].bottom[index]])).reverse();
        const points = smoothPixelPoints(topPoints, 10).concat(smoothPixelPoints(bottomPoints, 10));
        return {
          type: 'polygon' as const,
          shape: { points },
          style: {
            fill: {
              type: 'linear' as const,
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: fixedColors[name] },
                { offset: 1, color: lightenColor(fixedColors[name], 35) }
              ]
            },
            stroke: 'rgba(205, 133, 63, 0.3)',
            lineWidth: 0.38,
            opacity: 0.88
          },
          emphasis: { style: { opacity: 0.98, lineWidth: 0.72 } }
        };
      },
      emphasis: { focus: 'series' as const }
    }));
    const markerSeries: any = {
      name: '__mini_marker__',
      type: 'line',
      data: labels.map(label => ({ name: label, value: [label, 0] })),
      symbol: 'none',
      silent: true,
      tooltip: { show: false },
      lineStyle: { opacity: 0 },
      itemStyle: { opacity: 0 }
    };
    return {
      backgroundColor: 'transparent',
      animationDuration: 600,
      tooltip: { show: false },
      grid: { left: 0, right: 0, top: 6, bottom: 2 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { show: false }
      },
      yAxis: { type: 'value', show: false, min: -yMax, max: yMax },
      series: [...layers, markerSeries]
    };
  }, [panelAxisMax, panelLabels, riverLayerBounds, smoothPixelPoints]);

  const chordOption = useCallback((): echarts.EChartsOption => {
    return {
      backgroundColor: 'transparent',
      tooltip: { show: false },
      series: []
    };
  }, []);

  const chordLayout = useCallback(() => {
    const wrap = chordRef.current;
    const width = wrap?.clientWidth || 420;
    const height = wrap?.clientHeight || 420;
    const sidebarReserve = 178;
    const plotWidth = Math.max(220, width - sidebarReserve);
    const plotLeft = sidebarReserve;
    const center = { x: plotLeft + plotWidth * 0.52, y: height * 0.52 };
    const radius = Math.max(58, Math.min(plotWidth, height) * 0.29);
    const labelRadius = radius * 1.44;
    const angleMap: Record<string, number> = {
      '忠义家国': -90, '权谋政治': -45, '亲情伦理': 0, '爱情婚姻': 45,
      '正义审判': 90, '冲突复仇': 135, '命运悲剧': 180, '神异教化': 225
    };
    const nodes: Record<string, { x: number; y: number; tx: number; ty: number; anchor: string }> = {};
    Object.entries(angleMap).forEach(([name, degree]) => {
      const angle = degree * Math.PI / 180;
      const x = center.x + Math.cos(angle) * radius;
      const y = center.y + Math.sin(angle) * radius;
      const tx = center.x + Math.cos(angle) * labelRadius;
      const ty = center.y + Math.sin(angle) * labelRadius;
      const anchor = Math.cos(angle) > 0.35 ? 'start' : Math.cos(angle) < -0.35 ? 'end' : 'middle';
      nodes[name] = { x, y, tx, ty, anchor };
    });
    return { width, height, plotWidth, plotLeft, sidebarReserve, center, radius, nodes };
  }, []);

  const renderChordSvg = useCallback(() => {
    if (!svgRef.current || !dataStore) return;
    const svg = svgRef.current;
    const layout = chordLayout();
    const width = Math.max(160, layout.width);
    const height = Math.max(160, layout.height);
    const center = layout.center;
    const radius = layout.radius;
    const nodes = layout.nodes;
    const pathFor = (source: string, target: string) => {
      const a = nodes[source];
      const b = nodes[target];
      const c1 = { x: a.x + (center.x - a.x) * 0.5, y: a.y + (center.y - a.y) * 0.45 };
      const c2 = { x: b.x + (center.x - b.x) * 0.5, y: b.y + (center.y - b.y) * 0.45 };
      return 'M ' + a.x + ' ' + a.y + ' C ' + c1.x + ' ' + c1.y + ', ' + c2.x + ' ' + c2.y + ', ' + b.x + ' ' + b.y;
    };
    const edges = activePlay && activeCooccurrence.length ? activeCooccurrence : dataStore.cooccurrence;
    const values = edges.map(d => d[2]);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const mapWidth = (v: number) => maxVal === minVal ? 3 : 2 + ((v - minVal) / (maxVal - minVal)) * 18;
    const mapOpacity = (v: number) => maxVal === minVal ? 0.6 : 0.28 + ((v - minVal) / (maxVal - minVal)) * 0.7;
    const sortedEdges = edges.slice().sort((a, b) => b[2] - a[2]);
    const edgeMarkup = sortedEdges.map(([source, target, value]) => {
      const stroke = mixHex(fixedColors[source], fixedColors[target]);
      return '<path class="chord-edge" data-source="' + source + '" data-target="' + target + '" data-value="' + value + '" d="' + pathFor(source, target) + '" stroke="' + stroke + '" stroke-width="' + mapWidth(value) + '" opacity="' + mapOpacity(value) + '" style="stroke-linecap:round;stroke-linejoin:round;mix-blend-mode:normal"></path>';
    }).join('');
    const guideMarkup = '<circle cx="' + center.x + '" cy="' + center.y + '" r="' + radius + '" fill="rgba(205,133,63,0.06)" stroke="rgba(205,133,63,0.18)" stroke-width="1"></circle>';
    const nodeRadius = Math.max(14, Math.min(25, radius * 0.18));
    const nodeMarkup = themeOrder.map(name =>
      '<g class="chord-node-group" data-theme="' + name + '">' +
      '<circle class="chord-node" cx="' + nodes[name].x + '" cy="' + nodes[name].y + '" r="' + nodeRadius + '" fill="' + fixedColors[name] + '"></circle>' +
      '</g>'
    ).join('');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.style.width = width + 'px';
    svg.style.height = '100%';
    svg.innerHTML = guideMarkup + edgeMarkup + nodeMarkup;
    if (labelsRef.current) {
      labelsRef.current.style.width = width + 'px';
    }
    svg.querySelectorAll('.chord-edge').forEach(edge => {
      edge.addEventListener('click', (event) => {
        event.stopPropagation();
        const source = (edge as HTMLElement).dataset.source || '';
        const target = (edge as HTMLElement).dataset.target || '';
        const value = Number((edge as HTMLElement).dataset.value || 0);
        setEvidence({
          theme: source + ' × ' + target,
          cluster: 'CSV主题共现',
          scene: '跨剧统计',
          strength: value,
          keywords: source + ' / ' + target,
          roles: '真实分类 CSV 剧本集合',
          quote: '主题权重由真实主题标签共现统计得到。',
          summary: '该弦表示两类主题在同一批剧本中的联合权重累计强度。',
          source: 'play_theme_tags.json / story_periods.json',
          confidence: 0.80
        });
      });
      edge.addEventListener('mouseenter', () => {
        const source = (edge as HTMLElement).dataset.source || '';
        const target = (edge as HTMLElement).dataset.target || '';
        svg.querySelectorAll('.chord-edge').forEach(other => {
          const os = (other as HTMLElement).dataset.source || '';
          const ot = (other as HTMLElement).dataset.target || '';
          (other as SVGPathElement).style.opacity = (os === source && ot === target) ? '0.95' : '0.16';
        });
      });
      edge.addEventListener('mouseleave', () => {
        svg.querySelectorAll('.chord-edge').forEach(other => {
          (other as SVGPathElement).style.opacity = '';
        });
      });
    });
    svg.querySelectorAll('.chord-node-group').forEach(group => {
      group.addEventListener('mouseenter', () => {
        const theme = (group as HTMLElement).dataset.theme || '';
        svg.querySelectorAll('.chord-edge').forEach(edge => {
          const source = (edge as HTMLElement).dataset.source || '';
          const target = (edge as HTMLElement).dataset.target || '';
          (edge as SVGPathElement).style.opacity = (source === theme || target === theme) ? '0.95' : '0.16';
        });
        svg.querySelectorAll('.chord-node-group').forEach(other => {
          if (other !== group) {
            const circle = other.querySelector('circle');
            if (circle) circle.style.opacity = '0.35';
          }
        });
      });
      group.addEventListener('mouseleave', () => {
        svg.querySelectorAll('.chord-edge').forEach(edge => {
          (edge as SVGPathElement).style.opacity = '';
        });
        svg.querySelectorAll('.chord-node-group circle').forEach(c => {
          (c as SVGCircleElement).style.opacity = '';
        });
      });
      group.addEventListener('click', (event) => {
        event.stopPropagation();
        const theme = (group as HTMLElement).dataset.theme || '';
        setEvidence(themeEvidence(theme, '主题共现节点', 0.8));
      });
    });
  }, [activePlay, activeCooccurrence, chordLayout, dataStore]);

  const renderChordLabels = useCallback(() => {
    if (!labelsRef.current || !dataStore) return;
    const layout = chordLayout();
    labelsRef.current.innerHTML = themeOrder.map(name => {
      const node = layout.nodes[name];
      let transform = 'translate(-50%, -50%)';
      if (node.anchor === 'start') transform = 'translate(8px, -50%)';
      else if (node.anchor === 'end') transform = 'translate(calc(-100% - 8px), -50%)';
      return '<span class="chord-label" data-theme="' + name + '" style="left:' + node.tx + 'px;top:' + node.ty + 'px;transform:' + transform + ';--label-color:' + fixedColors[name] + '">' + name + '</span>';
    }).join('');
    labelsRef.current.querySelectorAll('.chord-label').forEach(label => {
      label.addEventListener('click', (event) => {
        event.stopPropagation();
        const theme = (label as HTMLElement).dataset.theme || '';
        setEvidence(themeEvidence(theme, '主题共现节点', 0.8));
      });
    });
  }, [chordLayout, dataStore]);

  const updateMiniPanels = useCallback((panels: Module3MultiPanel[]) => {
    miniChartsRef.current.forEach((item, index) => {
      const panel = panels[index];
      if (!panel || !item) return;
      item.meta = panel;
      item.chart.setOption(miniOption(panel), true);
    });
  }, [miniOption]);

  const applySelectedPlayId = useCallback((playId: string) => {
    if (!dataStore) return;
    const record = findPlayById(playId);
    setActivePlay(prev => {
      if (!prev && !record) return prev;
      if (prev && record && prev.playId === record.playId) return prev;
      return record;
    });
  }, [dataStore, findPlayById]);

  useEffect(() => {
    if (!dataStore || !riverRef.current || !chordRef.current) return;
    const river = echarts.init(riverRef.current, ANCIENT_THEME);
    const chord = echarts.init(chordRef.current, ANCIENT_THEME);
    riverChartRef.current = river;
    chordChartRef.current = chord;
    river.setOption(riverOption(currentMode));
    chord.setOption(chordOption());
    const handleRiverCanvasClick = (event: any) => {
      const point = [event.offsetX, event.offsetY];
      if (!river.containPixel({ gridIndex: 0 }, point)) return;
      const coord = river.convertFromPixel({ gridIndex: 0 }, point) as unknown;
      const xValue = Array.isArray(coord) ? coord[0] : coord;
      const mode = dataStore.riverModes[currentMode as keyof typeof dataStore.riverModes];
      const index = typeof xValue === 'number' ? Math.round(xValue) : mode.labels.indexOf(String(xValue));
      const period = mode.labels[index];
      if (period) setSelectedPeriod(prev => prev === period ? null : period);
    };
    river.getZr().on('click', handleRiverCanvasClick);
    renderChordSvg();
    renderChordLabels();
    const minis: { meta: Module3MultiPanel; chart: echarts.ECharts }[] = [];
    dataStore.multi.forEach(panel => {
      const el = document.getElementById(panel.id);
      if (el) {
        minis.push({ meta: panel, chart: echarts.init(el, ANCIENT_THEME) });
      }
    });
    minis.forEach(item => item.chart.setOption(miniOption(item.meta), true));
    miniChartsRef.current = minis;
    const handleResize = () => {
      river.resize();
      chord.resize();
      renderChordSvg();
      renderChordLabels();
      minis.forEach(({ chart }) => chart.resize());
    };
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      river.getZr().off('click', handleRiverCanvasClick);
      river.dispose();
      chord.dispose();
      minis.forEach(({ chart }) => chart.dispose());
      riverChartRef.current = null;
      chordChartRef.current = null;
      miniChartsRef.current = [];
    };
  }, [dataStore, currentMode]);

  useEffect(() => {
    const river = riverChartRef.current;
    if (!dataStore || !river) return;
    river.setOption(riverOption(currentMode));
  }, [dataStore, riverOption, currentMode]);

  useEffect(() => {
    const chord = chordChartRef.current;
    if (chord) chord.setOption(chordOption());
    renderChordSvg();
    renderChordLabels();
  }, [chordOption, renderChordSvg, renderChordLabels]);

  useEffect(() => {
    if (!dataStore) return;
    updateMiniPanels(dataStore.multi);
  }, [dataStore, updateMiniPanels]);

  useEffect(() => {
    if (!dataStore) return;
    applySelectedPlayId(selectedPlayId);
  }, [selectedPlayId, dataStore, applySelectedPlayId]);

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const message = event.data;
      if (message?.type === 'task3:selected-play') {
        applySelectedPlayId(message.playId || '');
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [applySelectedPlayId]);

  const top5Edges = activePlay && activeCooccurrence.length ? activeCooccurrence : (dataStore?.cooccurrence || []);

  return (
    <div ref={containerRef} className="screen3-root">
      <div className="screen3-dashboard">
        <section className="screen3-module screen3-module-a">
          <div className="screen3-card">
            <h3 className="screen3-title"><span>意脉交织</span></h3>
            <div className="screen3-chart-body screen3-chord-wrap">
              <div ref={chordRef} id="chordChart" className="screen3-chord-chart"></div>
              <svg ref={svgRef} id="chordSvg" className="screen3-chord-svg" viewBox="0 0 420 420" preserveAspectRatio="xMidYMid meet"></svg>
              <div ref={labelsRef} id="chordLabels" className="screen3-chord-labels"></div>
              <div className="screen3-chord-sidebar">
                <div className="screen3-chord-note">
                  <div className="screen3-note-title">主题共现强度</div>
                  <div className="screen3-strength-row"><span className="screen3-strength-line" style={{ height: 5 }}></span><span>强</span></div>
                  <div className="screen3-strength-row"><span className="screen3-strength-line" style={{ height: 3, opacity: 0.55 }}></span><span>中</span></div>
                  <div className="screen3-strength-row"><span className="screen3-strength-line" style={{ height: 1.5, opacity: 0.35 }}></span><span>弱</span></div>
                  <div className="screen3-top5">
                    <div className="screen3-note-title">{activePlay ? '《' + playLabel(activePlay.playId, activePlay.playName, 10) + '》Top 5' : '共现强度 Top 5'}</div>
                    <div id="coTop5">
                      {top5Edges.slice(0, 5).map(([a, b, v]) => (
                        <div key={a + b} className="screen3-top-row">
                          <span className="screen3-top-dot" style={{ background: fixedColors[a] }}></span>
                          <span title={a + ' — ' + b + '：' + v.toFixed(2)}>{a} — {b}：{v.toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="screen3-module screen3-module-b">
          <div className="screen3-card">
            <h3 className="screen3-title"><span>戏境六章</span></h3>
            <div id="multiChart" className="screen3-multi-chart">
              {dataStore?.multi.map(panel => (
                <div key={panel.id} className={'screen3-mini-panel' + (activePlay && activePlay.genre === panel.name ? ' is-selected' : '')} style={{ ['--mini-color' as any]: panel.color }}>
                  <div className="screen3-mini-head">
                    <div className="screen3-mini-title-row">
                      <span className="screen3-mini-icon">{panel.icon || panel.name.slice(-1)}</span>
                      <span className="screen3-mini-name">{panel.name}</span>
                      {activePlay && activePlay.genre === panel.name && (
                        <span className="screen3-mini-selected-badge">选中</span>
                      )}
                    </div>
                    <span className="screen3-mini-count">{panel.sourceCount || 0} 部</span>
                  </div>
                  <div id={panel.id} className="screen3-mini-chart-body"></div>
                  <div className="screen3-mini-desc">{panel.description}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="screen3-module screen3-module-c">
          <div className="screen3-card">
            <h3 className="screen3-title"><span>千古戏脉</span></h3>
            <div className="screen3-chart-body screen3-river-wrap">
              <div ref={riverRef} id="riverChart" className="screen3-river-chart"></div>
              <ul id="themeLegend" className="screen3-theme-legend">
                {themeOrder.map(name => (
                  <li key={name}><span className="screen3-dot" style={{ background: fixedColors[name] }}></span><span>{name}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      {createPortal(
        <aside className={'screen3-evidence-panel' + (evidence ? ' is-open' : '')} aria-live="polite" onClick={(e) => e.stopPropagation()}>
          <button className="screen3-evidence-close" type="button" aria-label="关闭" onClick={() => setEvidence(null)}>×</button>
        <h2 className="screen3-evidence-title">主题联结强度</h2>
        {evidence && (<>
          <div className="screen3-evidence-line">
            <span className="screen3-evidence-label">主题</span>
            <span className="screen3-evidence-value screen3-evidence-theme">{evidence.theme}</span>
          </div>
          <div className="screen3-evidence-line">
            <span className="screen3-evidence-label">场景</span>
            <span className="screen3-evidence-value">{evidence.scene}</span>
          </div>
          <div className="screen3-evidence-line">
            <span className="screen3-evidence-label">强度</span>
            <span className="screen3-evidence-value">{evidence.strength.toFixed(2)}</span>
          </div>
          <div className="screen3-intensity-bar">
            <div className="screen3-intensity-fill" style={{ width: Math.max(12, evidence.strength * 100) + '%' }}></div>
          </div>
        </>)}
      </aside>,
        document.body
      )}
    </div>
  );
}

function richTooltip(content: string) {
  return '<div style="font-family:SimSun,serif;color:#24190F;line-height:1.65">' + content + '</div>';
}

function selectedMarkerText(record: Module3PlayRecord, name: string) {
  return '《' + name + '》\n' + record.period;
}

function lightenColor(hex: string, amount: number): string {
  const value = hex.replace('#', '');
  const r = Math.min(255, parseInt(value.slice(0, 2), 16) + amount);
  const g = Math.min(255, parseInt(value.slice(2, 4), 16) + amount);
  const b = Math.min(255, parseInt(value.slice(4, 6), 16) + amount);
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

function hexToRgb(hex: string) {
  const value = hex.replace('#', '');
  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16)
  };
}

function mixHex(a: string, b: string) {
  const first = hexToRgb(a);
  const second = hexToRgb(b);
  return '#' + [first.r, first.g, first.b].map((value, index) => {
    const next = [second.r, second.g, second.b][index];
    return Math.round((value * 0.48) + (next * 0.52)).toString(16).padStart(2, '0');
  }).join('');
}

function themeEvidence(theme: string, scene: string, strength: number): EvidenceItem {
  return {
    theme,
    cluster: 'CSV主题统计',
    scene,
    strength: Math.min(0.99, strength),
    keywords: '分类 CSV 剧本集合',
    roles: '真实分类 CSV 剧本集合',
    quote: '主题结构由 play_theme_tags.json 的主题标签统计得到。',
    summary: theme + '节点汇总了真实主题标签在各体裁、年代中的出现占比。',
    source: 'play_theme_tags.json / story_periods.json',
    confidence: 0.86
  };
}
