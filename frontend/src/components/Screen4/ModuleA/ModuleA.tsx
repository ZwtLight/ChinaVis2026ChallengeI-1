import { useMemo } from 'react';
import * as echarts from 'echarts';
import { usePlayClusterDevelop, usePlayClusterPlace, usePlayInfo } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { ChartWrapper } from '../../Common';

const CLUSTER_COLORS = ['#6B4226', '#C0783A', '#C4503E', '#B8963A', '#7A8B3A', '#806020', '#3A4A5A', '#A0708A'];

function lightenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0x00FF) + amount);
  const b = Math.min(255, (num & 0x0000FF) + amount);
  return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
}

function hexToRgba(hex: string, alpha: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = (num >> 16) & 0xFF;
  const g = (num >> 8) & 0xFF;
  const b = num & 0xFF;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function ModuleA() {
  const { selectedPlayId, comparePlayId } = useGlobalState();
  const primaryData = usePlayClusterDevelop(selectedPlayId || null);
  const secondaryData = usePlayClusterDevelop(comparePlayId || null);
  const primaryInfo = usePlayInfo(selectedPlayId || null);
  const secondaryInfo = usePlayInfo(comparePlayId || null);
  const { data: placeData } = usePlayClusterPlace();

  const primaryClusterId = useMemo(() => {
    if (!selectedPlayId || !placeData) return null;
    const play = placeData.find(p => p.play_id === selectedPlayId);
    return play?.final_cluster ?? null;
  }, [selectedPlayId, placeData]);

  const compareClusterId = useMemo(() => {
    if (!comparePlayId || !placeData) return null;
    const play = placeData.find(p => p.play_id === comparePlayId);
    return play?.final_cluster ?? null;
  }, [comparePlayId, placeData]);

  const option = useMemo<echarts.EChartsOption>(() => {
    const data = primaryData.data;
    const data2 = secondaryData.data;

    const baseOption: echarts.EChartsOption = {
      backgroundColor: 'transparent',
      animationDuration: 1000,
      animationEasing: 'cubicOut',
      tooltip: {
        trigger: 'axis',
        triggerOn: 'mousemove',
        backgroundColor: 'rgba(245, 230, 211, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 13 }
      },
      legend: {
        show: true,
        top: 0,
        left: 0,
        textStyle: { color: '#5D3A1A', fontSize: 11, fontFamily: 'KaiTi, STKaiti, serif' },
        itemWidth: 16,
        itemHeight: 10,
        itemGap: 10
      },
      grid: {
        left: 30,
        right: 5,
        top: 40,
        bottom: 35
      },
      xAxis: {
        type: 'category',
        data: data ? data.action_curve.map((_, i) => (i + 1).toString()) : [],
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        axisTick: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        splitLine: { show: false }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 1,
        axisLine: { show: false },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        splitLine: { lineStyle: { color: 'rgba(205, 133, 63, 0.2)' } }
      },
      series: []
    };

    if (!data) return baseOption;

    const primaryActionColor = primaryClusterId !== null ? CLUSTER_COLORS[primaryClusterId] : '#8B4513';
    const primarySingColor = primaryClusterId !== null ? lightenColor(primaryActionColor, 80) : '#CD853F';

    // 计算行动指数最高点索引
    let maxActionIndex = 0;
    let maxActionValue = -Infinity;
    data.action_curve.forEach((v, i) => {
      if (v > maxActionValue) { maxActionValue = v; maxActionIndex = i; }
    });
    let maxCompareActionIndex = -1;
    let maxCompareActionValue = -Infinity;
    if (data2) {
      data2.action_curve.forEach((v, i) => {
        if (v > maxCompareActionValue) { maxCompareActionValue = v; maxCompareActionIndex = i; }
      });
    }

    const truncateEvent = (text: string) => text.length > 30 ? text.slice(0, 30) + '…' : text;
    const primaryEvent = truncateEvent(data.peak_action_event || '暂无事件');
    const compareEvent = truncateEvent(data2?.peak_action_event || '暂无事件');

    const series: echarts.SeriesOption[] = [
      {
        name: '行动指数',
        type: 'line',
        data: data.action_curve,
        smooth: true,
        symbol: 'none',
        lineStyle: { color: primaryActionColor, width: 2.5 },
        itemStyle: { color: primaryActionColor },
        areaStyle: { color: primaryActionColor + '14' },
        markPoint: {
          symbol: 'pin',
          symbolSize: 32,
          symbolOffset: [0, -6],
          label: { show: false },
          itemStyle: { color: '#A0522D', borderColor: '#fff', borderWidth: 1 },
          tooltip: {
            show: true,
            backgroundColor: 'rgba(245, 230, 211, 0.98)',
            borderColor: '#CD853F',
            borderWidth: 1,
            textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 13 },
            formatter: () => `<strong style="color:#A0522D;">高峰代表事件/台词: ${primaryEvent}</strong>`
          },
          data: [{ type: 'max', name: '峰值' }]
        }
      },
      {
        name: '唱段密度',
        type: 'line',
        data: data.sing_curve,
        smooth: true,
        symbol: 'none',
        lineStyle: { color: primarySingColor, width: 2.5 },
        itemStyle: { color: primarySingColor },
        areaStyle: { color: primarySingColor + '14' }
      }
    ];

    if (data2) {
      const compareActionColor = compareClusterId !== null ? CLUSTER_COLORS[compareClusterId] : '#4682B4';
      const compareSingColor = compareClusterId !== null ? lightenColor(compareActionColor, 80) : '#9370DB';

      series.push(
        {
          name: '行动指数(虚线对比)',
          type: 'line',
          data: data2.action_curve,
          smooth: true,
          symbol: 'none',
          lineStyle: { color: compareActionColor, width: 2.5, type: 'dashed' as const },
          itemStyle: { color: compareActionColor },
          markPoint: {
            symbol: 'pin',
            symbolSize: 32,
            symbolOffset: [0, -6],
            label: { show: false },
            itemStyle: { color: '#A0522D', borderColor: '#fff', borderWidth: 1 },
            tooltip: {
              show: true,
              backgroundColor: 'rgba(245, 230, 211, 0.98)',
              borderColor: '#CD853F',
              borderWidth: 1,
              textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 13 },
              formatter: () => `<strong style="color:#A0522D;">高峰代表事件/台词: ${compareEvent}</strong>`
            },
            data: [{ type: 'max', name: '对比峰值' }]
          }
        },
        {
          name: '唱段密度(虚线对比)',
          type: 'line',
          data: data2.sing_curve,
          smooth: true,
          symbol: 'none',
          lineStyle: { color: compareSingColor, width: 2.5, type: 'dashed' as const },
          itemStyle: { color: compareSingColor }
        }
      );
    }

    let maxVal = 0;
    series.forEach(s => {
      if (Array.isArray(s.data)) {
        (s.data as number[]).forEach(v => {
          if (typeof v === 'number' && !isNaN(v) && v > maxVal) maxVal = v;
        });
      }
    });
    const yMax = Math.max(0.5, Math.ceil(maxVal * 10) / 10);

    return {
      ...baseOption,
      xAxis: {
        type: 'category',
        data: data.action_curve.map((_, i) => (i + 1).toString()),
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        axisTick: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        splitLine: { show: false }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: yMax,
        axisLine: { show: false },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        splitLine: { lineStyle: { color: 'rgba(205, 133, 63, 0.2)' } }
      },
      tooltip: {
        trigger: 'axis',
        triggerOn: 'mousemove',
        backgroundColor: 'rgba(245, 230, 211, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 13 },
        formatter: (params: any) => {
          const time = params[0]?.axisValue ?? '-';
          let result = `<strong>时间点: ${time}</strong><br/>`;
          params.forEach((item: any) => {
            result += `${item.marker} ${item.seriesName}: ${item.value?.toFixed(3) || '-'}<br/>`;
          });
          // 若当前时间点是行动指数最高点，追加事件提示
          const dataIndex = params[0]?.dataIndex ?? -1;
          if (dataIndex === maxActionIndex) {
            result += `<br/><strong style="color:#A0522D;">高峰代表事件/台词: ${primaryEvent}</strong>`;
          }
          if (data2 && dataIndex === maxCompareActionIndex) {
            result += `<br/><strong style="color:#A0522D;">对比高峰代表事件/台词: ${compareEvent}</strong>`;
          }
          return result;
        }
      },
      series
    };
  }, [primaryData.data, secondaryData.data, primaryClusterId, compareClusterId]);

  const isLoading = primaryData.loading || (comparePlayId ? secondaryData.loading : false);
  const errorMsg = primaryData.error || secondaryData.error;

  // 剧本标签：类型与主题（每个词一个框，按聚类着色）
  const plates = useMemo(() => {
    const tags: { text: string; bgColor: string; borderColor: string }[] = [];
    const primaryColor = primaryClusterId !== null ? CLUSTER_COLORS[primaryClusterId] : null;
    const compareColor = compareClusterId !== null ? CLUSTER_COLORS[compareClusterId] : null;
    const compareLightened = compareColor ? lightenColor(compareColor, 80) : null;

    if (primaryInfo.data && primaryColor) {
      primaryInfo.data.genre_tags.forEach((tag) => {
        if (tag) tags.push({ text: tag, bgColor: hexToRgba(primaryColor, 0.5), borderColor: primaryColor });
      });
      primaryInfo.data.theme_tags.forEach((tag) => {
        if (tag) tags.push({ text: tag, bgColor: hexToRgba(primaryColor, 0.5), borderColor: primaryColor });
      });
    }
    if (secondaryInfo.data && compareLightened) {
      secondaryInfo.data.genre_tags.forEach((tag) => {
        if (tag) tags.push({ text: tag, bgColor: hexToRgba(compareLightened, 0.5), borderColor: compareLightened });
      });
      secondaryInfo.data.theme_tags.forEach((tag) => {
        if (tag) tags.push({ text: tag, bgColor: hexToRgba(compareLightened, 0.5), borderColor: compareLightened });
      });
    }
    return tags;
  }, [primaryInfo.data, secondaryInfo.data, primaryClusterId, compareClusterId]);

  return (
    <div style={{
      width: '100%',
      height: '102%',
      background: '#F6E9D8',
      borderRadius: '8px',
      border: 'none',
      padding: '14px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <h3 style={{
        fontSize: '16px',
        color: '#3D2914',
        margin: '0 0 10px 0',
        fontFamily: 'KaiTi, STKaiti, serif',
        fontWeight: 'bold'
      }}>
        <span style={{
          paddingBottom: '4px',
          borderBottom: '2.5px solid #CD853F',
          display: 'inline-block'
        }}>戏脉律动</span>
      </h3>

      <div style={{ flex: 1, minHeight: '200px' }}>
        <ChartWrapper
          loading={isLoading}
          error={errorMsg}
          option={option}
        />
      </div>

      <div className="plate-tags">
        {plates.map((p, i) => (
          <span key={i} className="plate-tag" style={{
            fontSize: '13px',
            padding: '4px 14px',
            backgroundColor: p.bgColor,
            border: `1.5px solid ${p.borderColor}`,
            color: '#3D2914',
            borderRadius: '4px'
          }}>{p.text}</span>
        ))}
      </div>
    </div>
  );
}
