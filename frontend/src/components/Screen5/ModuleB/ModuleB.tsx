import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as echarts from 'echarts';
import { useRoleRelationAnalysis } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { ChartWrapper } from '../../Common';



const RELATION_COLOR = '#B06A5A';

const CORES = {
  category: { name: '角色关系', color: RELATION_COLOR, group: '角色关系' },
  theme: { name: '主题表达', color: '#7BA896', group: '主题' },
  narrative: { name: '叙事模式', color: '#D4B878', group: '叙事模式' },
};

// 周围二级圆颜色比中心圆淡
const SUB_COLORS = {
  category: '#D49A8A',
  theme: '#A8C8B8',
  narrative: '#E8D8A8',
};

const EDGE_LIGHT = '#E2C2A0';
const EDGE_DARK = '#6B4226';

function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const bigint = parseInt(clean, 16);
  return { r: (bigint >> 16) & 255, g: (bigint >> 8) & 255, b: bigint & 255 };
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function edgeColorByStrength(t: number) {
  const start = hexToRgb(EDGE_LIGHT);
  const end = hexToRgb(EDGE_DARK);
  return rgbToHex(
    Math.round(start.r + (end.r - start.r) * t),
    Math.round(start.g + (end.g - start.g) * t),
    Math.round(start.b + (end.b - start.b) * t)
  );
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function distributeAroundCore(
  names: string[],
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
) {
  const count = names.length;
  if (count === 0) return [];
  return names.map((name, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const angle = startAngle + t * (endAngle - startAngle);
    return { name, ...polarToCartesian(cx, cy, r, angle) };
  });
}

export function ModuleB() {
  const { selectedPlayId, highlightedTheme, setHighlightedTheme } = useGlobalState();
  const { data, loading, error } = useRoleRelationAnalysis();

  const wrapRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const update = () => {
      if (wrapRef.current) {
        const { clientWidth, clientHeight } = wrapRef.current;
        setDims((prev) =>
          prev.width === clientWidth && prev.height === clientHeight
            ? prev
            : { width: clientWidth, height: clientHeight }
        );
      }
    };
    update();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && wrapRef.current) {
      ro = new ResizeObserver(update);
      ro.observe(wrapRef.current);
    } else {
      window.addEventListener('resize', update);
    }
    return () => {
      if (ro && wrapRef.current) ro.disconnect();
      else window.removeEventListener('resize', update);
    };
  }, []);

  const { nodes, edges } = useMemo(() => {
    if (!data || dims.width === 0 || dims.height === 0) {
      return { nodes: [] as any[], edges: [] as any[] };
    }

    const relationNames = data.relation_categories;
    const themeNames = data.themes;
    const narrativeNames = data.narrative_modes;

    const triadEdgeMap = new Map<string, number>();
    data.triad.edges.forEach((e) => {
      triadEdgeMap.set(`${e.source}|${e.target}`, e.value);
    });

    const valueForNode = (name: string, group: string) => {
      if (group === '角色关系') {
        return data.relation_totals[name] || 0;
      }
      let sum = 0;
      data.triad.edges.forEach((e) => {
        if (e.source === name || e.target === name) sum += e.value;
      });
      return sum;
    };

    const coreCategory = { x: dims.width * 0.5, y: dims.height * 0.18 };
    const coreTheme = { x: dims.width * 0.22, y: dims.height * 0.78 };
    const coreNarrative = { x: dims.width * 0.78, y: dims.height * 0.78 };

    const orbitR = Math.min(dims.width, dims.height) * 0.22;

    const relationSubs = distributeAroundCore(relationNames, coreCategory.x, coreCategory.y, orbitR, -60, 240);
    const themeSubs = distributeAroundCore(themeNames, coreTheme.x, coreTheme.y, orbitR, 120, 420);
    const narrativeSubs = distributeAroundCore(narrativeNames, coreNarrative.x, coreNarrative.y, orbitR, -120, 120);

    const makeSubNode = (name: string, group: string, color: string, x: number, y: number) => {
      const nodeValue = valueForNode(name, group);
      const isSelectedTheme = group === '主题' && highlightedTheme === name;
      return {
        name,
        category: group,
        x,
        y,
        value: nodeValue,
        symbolSize: Math.min(34, 14 + Math.sqrt(nodeValue) * 1.6),
        itemStyle: {
          color,
          borderColor: isSelectedTheme ? '#8B4513' : '#CD853F',
          borderWidth: isSelectedTheme ? 3 : 1,
          shadowBlur: isSelectedTheme ? 10 : 0,
          shadowColor: 'rgba(139, 69, 19, 0.4)',
        },
        label: {
          show: true,
          fontSize: 11,
          color: '#3D2914',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
        },
      };
    };

    const coreNodes = [
      {
        name: CORES.category.name,
        category: CORES.category.group,
        x: coreCategory.x,
        y: coreCategory.y,
        value: relationNames.reduce((s, n) => s + (data.relation_totals[n] || 0), 0),
        symbolSize: 50,
        itemStyle: { color: CORES.category.color, borderColor: '#F6E9D8', borderWidth: 3 },
        label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#3D2914', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        z: 10,
      },
      {
        name: CORES.theme.name,
        category: CORES.theme.group,
        x: coreTheme.x,
        y: coreTheme.y,
        value: themeNames.reduce((s, n) => s + valueForNode(n, '主题'), 0),
        symbolSize: 50,
        itemStyle: { color: CORES.theme.color, borderColor: '#F6E9D8', borderWidth: 3 },
        label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#3D2914', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        z: 10,
      },
      {
        name: CORES.narrative.name,
        category: CORES.narrative.group,
        x: coreNarrative.x,
        y: coreNarrative.y,
        value: narrativeNames.reduce((s, n) => s + valueForNode(n, '叙事模式'), 0),
        symbolSize: 50,
        itemStyle: { color: CORES.narrative.color, borderColor: '#F6E9D8', borderWidth: 3 },
        label: { show: true, fontSize: 14, fontWeight: 'bold', color: '#3D2914', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        z: 10,
      },
    ];

    const subNodes = [
      ...relationSubs.map((p) => makeSubNode(p.name, '角色关系', SUB_COLORS.category, p.x, p.y)),
      ...themeSubs.map((p) => makeSubNode(p.name, '主题', SUB_COLORS.theme, p.x, p.y)),
      ...narrativeSubs.map((p) => makeSubNode(p.name, '叙事模式', SUB_COLORS.narrative, p.x, p.y)),
    ];

    const radialEdges = subNodes.map((node) => ({
      source: node.name,
      target:
        node.category === '角色关系'
          ? CORES.category.name
          : node.category === '主题'
          ? CORES.theme.name
          : CORES.narrative.name,
      value: node.value,
    }));

    const crossEdges = data.triad.edges.map((e) => ({ source: e.source, target: e.target, value: e.value }));

    const allEdges = [...radialEdges, ...crossEdges];
    const maxEdgeValue = Math.max(...allEdges.map((e) => e.value), 1);

    const buildEdge = (edge: { source: string; target: string; value: number }) => {
      const strength = edge.value / maxEdgeValue;
      const isCoreCore =
        edge.source === CORES.category.name ||
        edge.source === CORES.theme.name ||
        edge.source === CORES.narrative.name;
      return {
        source: edge.source,
        target: edge.target,
        value: edge.value,
        lineStyle: {
          width: isCoreCore ? 2 + strength * 10 : 1 + strength * 4,
          color: edgeColorByStrength(strength),
          opacity: 0.6 + strength * 0.35,
          curveness: isCoreCore ? 0.25 : 0.15,
        },
      };
    };

    return { nodes: [...subNodes, ...coreNodes], edges: allEdges.map(buildEdge) };
  }, [data, highlightedTheme, dims]);

  const option = useMemo<echarts.EChartsOption>(() => {
    if (!data || dims.width === 0 || dims.height === 0) {
      return {
        backgroundColor: 'transparent',
        series: [{ type: 'graph', layout: 'none', data: [], edges: [] }],
      };
    }

    const activeNodeSet = new Set<string>();
    if (selectedPlayId) {
      const relationCats = data.play_relation_cats?.[selectedPlayId];
      if (relationCats) Object.keys(relationCats).forEach((cat) => activeNodeSet.add(cat));
      const themes = data.play_themes?.[selectedPlayId];
      if (themes) themes.forEach((t) => activeNodeSet.add(t));
      const narrative = data.play_narrative?.[selectedPlayId];
      if (narrative) activeNodeSet.add(narrative);
    }
    if (highlightedTheme) activeNodeSet.add(highlightedTheme);
    const hasSelection = activeNodeSet.size > 0;


    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(246, 233, 216, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: '华文楷体, KaiTi, STKaiti, serif', fontSize: 13 },
        formatter: (params: any) => {
          if (params.dataType === 'edge') {
            return `${params.data.source} → ${params.data.target}<br/>剧本数: <strong>${params.data.value}</strong>`;
          }
          return `<strong>${params.name}</strong><br/>类型: ${params.data.category || '核心'}<br/>关联剧本数: ${params.data.value}`;
        },
      },
      legend: {
        data: ['角色关系', '主题', '叙事模式'],
        top: 0,
        right: 0,
        itemWidth: 12,
        itemHeight: 12,
        textStyle: { fontSize: 12, color: '#5D3A1A', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
      },
      series: [
        {
          type: 'graph',
          layout: 'none',
          animation: true,
          roam: true,
          draggable: true,
          emphasis: {
            focus: 'adjacency',
            lineStyle: { width: 6, opacity: 0.95 },
            itemStyle: { shadowBlur: 16, shadowColor: 'rgba(139, 69, 19, 0.7)' },
          },
          categories: [
            { name: '角色关系', itemStyle: { color: CORES.category.color } },
            { name: '主题', itemStyle: { color: CORES.theme.color } },
            { name: '叙事模式', itemStyle: { color: CORES.narrative.color } },
          ],
          data: nodes.map((node: any) => {
            const isActive = !hasSelection || activeNodeSet.has(node.name);
            return {
              ...node,
              itemStyle: {
                ...node.itemStyle,
                opacity: isActive ? 1 : 0.12,
                borderColor: isActive ? node.itemStyle.borderColor : 'rgba(205,133,63,0.2)',
              },
              label: { ...node.label, color: isActive ? '#3D2914' : '#B0A090' },
            };
          }),
          edges: edges.map((edge: any) => {
            const sourceActive = !hasSelection || activeNodeSet.has(edge.source);
            const targetActive = !hasSelection || activeNodeSet.has(edge.target);
            const isActive = sourceActive && targetActive;
            return {
              ...edge,
              lineStyle: { ...edge.lineStyle, opacity: isActive ? edge.lineStyle.opacity : 0.06 },
            };
          }),
        },
      ],
    };
  }, [data, nodes, edges, selectedPlayId, highlightedTheme, dims]);

  const handleChartClick = useCallback((params: any) => {
    if (params.dataType === 'node' && params.data?.category === '主题') {
      const name = params.name;
      setHighlightedTheme(name === highlightedTheme ? null : name);
    }
  }, [highlightedTheme, setHighlightedTheme]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background: '#F6E9D8',
        borderRadius: '8px',
        border: 'none',
        padding: '12px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <h3
        style={{
          fontSize: '16px',
          color: '#3D2914',
          margin: '0 0 10px 0',
          fontFamily: '华文楷体, KaiTi, STKaiti, serif',
          fontWeight: 'bold',
        }}
      >
        <span style={{ paddingBottom: '4px', borderBottom: '2.5px solid #CD853F', display: 'inline-block' }}>
          三息共鸣
        </span>
      </h3>
      <div ref={wrapRef} style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <ChartWrapper
          option={option}
          loading={loading}
          error={error}
          style={{ width: '100%', height: '100%' }}
          onChartClick={handleChartClick}
        />
      </div>
    </div>
  );
}
