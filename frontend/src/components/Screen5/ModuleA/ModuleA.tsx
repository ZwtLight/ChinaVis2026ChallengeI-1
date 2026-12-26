import { useMemo } from 'react';
import * as echarts from 'echarts';
import { useRoleRelationAnalysis } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { ChartWrapper } from '../../Common';
import type { SankeyPeriodGenreThemeLink } from '../../../types';

const NODE_COLORS: Record<number, string> = {
  0: '#A0522D', // 年代
  1: '#CD853F', // 角色关系（会被覆盖）
  2: '#BC8F8F', // 主题
  3: '#7A8B7A', // 叙事模式
};

export function ModuleA() {
  const { selectedPlayId } = useGlobalState();
  const { data, loading, error } = useRoleRelationAnalysis();

  const { nodes, links, linkPlayMap } = useMemo(() => {
    if (!data) {
      return { nodes: [] as any[], links: [] as SankeyPeriodGenreThemeLink[], linkPlayMap: new Map<number, string[]>() };
    }
    const allLinks = data.sankey.links;
    return {
      nodes: data.sankey.nodes,
      links: allLinks,
      linkPlayMap: new Map(allLinks.map((link, idx) => [idx, link.play_ids || []])),
    };
  }, [data]);

  const option = useMemo<echarts.EChartsOption>(() => {
    if (!data) {
      return {
        backgroundColor: 'transparent',
        series: [{ type: 'sankey', layout: 'none', data: [], links: [] }],
      };
    }

    const activeLinkSet = new Set<number>();
    const activeNodeSet = new Set<string>();

    if (selectedPlayId) {
      links.forEach((link, idx) => {
        const playIds = linkPlayMap.get(idx) || [];
        if (playIds.includes(selectedPlayId)) {
          activeLinkSet.add(idx);
          activeNodeSet.add(link.source);
          activeNodeSet.add(link.target);
        }
      });
    }

    const hasSelection = selectedPlayId && activeLinkSet.size > 0;

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        triggerOn: 'mousemove',
        backgroundColor: 'rgba(246, 233, 216, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: '华文楷体, KaiTi, STKaiti, serif', fontSize: 13 },
        formatter: (params: any) => {
          if (params.dataType === 'edge') {
            return `${params.data.source} → ${params.data.target}<br/>剧本数: <strong>${params.data.value}</strong>`;
          }
          return `<strong>${params.name}</strong>`;
        },
      },
      series: [
        {
          type: 'sankey',
          layout: 'none',
          emphasis: { focus: 'adjacency' },
          nodeAlign: 'left',
          nodeGap: 8,
          nodeWidth: 14,
          left: '2%',
          right: '17%',
          top: '5%',
          bottom: '3%',
          roam: true,
          draggable: false,
          lineStyle: { color: 'gradient', curveness: 0.35, opacity: 0.5 },
          label: {
            position: 'right',
            fontSize: 11,
            color: '#3D2914',
            fontFamily: '华文楷体, KaiTi, STKaiti, serif',
            align: 'left',
            distance: 4,
          },
          data: nodes.map((node: any) => {
            const isActive = !hasSelection || activeNodeSet.has(node.name);
            const layer = (node.layer as number) ?? 0;
            const color =
              layer === 1
                ? data.category_colors[node.name] || NODE_COLORS[1]
                : node.itemStyle?.color || NODE_COLORS[layer] || '#8B7355';
            return {
              name: node.name,
              itemStyle: {
                color,
                opacity: isActive ? 1 : 0.15,
                borderColor: '#CD853F',
                borderWidth: 1,
              },
              label: { color: isActive ? '#3D2914' : '#B0A090' },
            };
          }),
          links: links.map((link, idx) => {
            const isActive = !hasSelection || activeLinkSet.has(idx);
            return {
              source: link.source,
              target: link.target,
              value: link.value,
              lineStyle: { opacity: isActive ? 0.5 : 0.05 },
            };
          }),
        },
      ],
    };
  }, [data, nodes, links, linkPlayMap, selectedPlayId]);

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
      className="custom-scrollbar"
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
          文脉源流
        </span>
      </h3>
      <ChartWrapper option={option} loading={loading} error={error} style={{ flex: 1, minHeight: '180px' }} />
    </div>
  );
}
