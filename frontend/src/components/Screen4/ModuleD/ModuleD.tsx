import { useMemo } from 'react';
import * as echarts from 'echarts';
import { ChartWrapper } from '../../Common';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { usePlayClusterPlace, useClusterTrends } from '../../../hooks/useApi';
import type { ClusterTrends } from '../../../types';

const CLUSTER_NAMES = ['武戏高潮型', '文武兼备型', '唱功主打型', '稳扎稳打型', '平淡叙事型', '中规中矩型', '静默深沉型', '文戏巅峰型'];
const CLUSTER_COLORS = ['#6B4226', '#C0783A', '#C4503E', '#B8963A', '#7A8B3A', '#806020', '#3A4A5A', '#A0708A'];
const CLUSTER_ICONS_FILLED = ['●', '◆', '♥', '▲', '■', '★', '⬢', '✦'];
const CLUSTER_ICONS_HOLLOW = ['○', '◇', '♡', '△', '□', '☆', '⬡', '✧'];

function lightenColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0x00FF) + amount);
  const b = Math.min(255, (num & 0x0000FF) + amount);
  return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
}

function addClusterSeries(
  series: echarts.SeriesOption[],
  clusterId: number,
  isCompare: boolean,
  trendsData: ClusterTrends
) {
  const key = `cluster_${clusterId}`;
  const trend = trendsData[key];
  if (!trend) return;

  const actionColor = CLUSTER_COLORS[clusterId];
  const singColor = lightenColor(actionColor, 80);
  const namePrefix = isCompare ? '(对比) ' : '';
  const stackSuffix = isCompare ? '-compare' : '';

  // 行动指数误差带（下层 + 范围）
  const actionLower = trend.action_mean.map((m, i) => Math.max(0, m - trend.action_std[i]));
  const actionBand = trend.action_mean.map((_m, i) => trend.action_std[i] * 2);

  series.push({
    name: '',
    type: 'line',
    data: actionLower,
    smooth: true,
    symbol: 'none',
    lineStyle: { opacity: 0 },
    areaStyle: { opacity: 0 },
    stack: `action-band-${clusterId}${stackSuffix}`,
    silent: true,
    animation: false
  } as echarts.SeriesOption);
  series.push({
    name: '',
    type: 'line',
    data: actionBand,
    smooth: true,
    symbol: 'none',
    lineStyle: { opacity: 0 },
    areaStyle: { color: actionColor, opacity: 0.1 },
    stack: `action-band-${clusterId}${stackSuffix}`,
    silent: true,
    animation: false
  } as echarts.SeriesOption);

  // 唱段密度误差带
  const singLower = trend.sing_mean.map((m, i) => Math.max(0, m - trend.sing_std[i]));
  const singBand = trend.sing_mean.map((_m, i) => trend.sing_std[i] * 2);

  series.push({
    name: '',
    type: 'line',
    data: singLower,
    smooth: true,
    symbol: 'none',
    lineStyle: { opacity: 0 },
    areaStyle: { opacity: 0 },
    stack: `sing-band-${clusterId}${stackSuffix}`,
    silent: true,
    animation: false
  } as echarts.SeriesOption);
  series.push({
    name: '',
    type: 'line',
    data: singBand,
    smooth: true,
    symbol: 'none',
    lineStyle: { opacity: 0 },
    areaStyle: { color: singColor, opacity: 0.1 },
    stack: `sing-band-${clusterId}${stackSuffix}`,
    silent: true,
    animation: false
  } as echarts.SeriesOption);

  // 行动指数均值线
  series.push({
    name: `${namePrefix}行动指数`,
    type: 'line',
    data: trend.action_mean,
    smooth: true,
    symbol: 'none',
    lineStyle: { color: actionColor, width: 2.5 },
    itemStyle: { color: actionColor }
  } as echarts.SeriesOption);

  // 唱段密度均值线
  series.push({
    name: `${namePrefix}唱段密度`,
    type: 'line',
    data: trend.sing_mean,
    smooth: true,
    symbol: 'none',
    lineStyle: { color: singColor, width: 2.5, type: 'dashed' },
    itemStyle: { color: singColor }
  } as echarts.SeriesOption);
}

const snapshotData = [
  {
    cluster: 0,
    name: '武戏高潮型',
    type: '纯动作戏',
    text: '武戏燃情，势如破竹。'
  },
  {
    cluster: 1,
    name: '文武兼备型',
    type: '武戏为主，带文唱',
    text: '文武兼济，张弛有度。'
  },
  {
    cluster: 2,
    name: '唱功主打型',
    type: '核心唱段戏',
    text: '长腔贯日，余音绕梁。'
  },
  {
    cluster: 3,
    name: '稳扎稳打型',
    type: '动作平稳戏',
    text: '稳若磐石，动静相宜。'
  },
  {
    cluster: 4,
    name: '平淡叙事型',
    type: '常见戏',
    text: '似水流年，淡然处之。'
  },
  {
    cluster: 5,
    name: '中规中矩型',
    type: '标准叙事',
    text: '中正平和，娓娓道来。'
  },
  {
    cluster: 6,
    name: '静默深沉型',
    type: '情绪内敛戏',
    text: '空谷幽兰，大音希声。'
  },
  {
    cluster: 7,
    name: '文戏巅峰型',
    type: '大段唱腔戏',
    text: '声震屋瓦，以情动人。'
  }
];

export function ModuleD() {
  const { selectedPlayId, comparePlayId } = useGlobalState();
  const { data: placeData } = usePlayClusterPlace();
  const { data: clusterTrends } = useClusterTrends();

  const currentClusterId = useMemo(() => {
    if (!selectedPlayId || !placeData) return null;
    const play = placeData.find(p => p.play_id === selectedPlayId);
    return play?.final_cluster ?? null;
  }, [selectedPlayId, placeData]);

  const compareClusterId = useMemo(() => {
    if (!comparePlayId || !placeData) return null;
    const play = placeData.find(p => p.play_id === comparePlayId);
    return play?.final_cluster ?? null;
  }, [comparePlayId, placeData]);

  const prototypeOption = useMemo<echarts.EChartsOption>(() => {
    const labels = Array.from({ length: 10 }, (_, i) => (i + 1).toString());
    const clusterId = currentClusterId ?? 0;
    const series: echarts.SeriesOption[] = [];

    if (clusterTrends) {
      addClusterSeries(series, clusterId, false, clusterTrends);
      if (compareClusterId !== null && compareClusterId !== clusterId) {
        addClusterSeries(series, compareClusterId, true, clusterTrends);
      }
    }

    const hasCompare = compareClusterId !== null && compareClusterId !== clusterId;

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
      backgroundColor: 'transparent',
      animationDuration: 1500,
      animationEasing: 'cubicOut',
      tooltip: {
        trigger: 'axis',
        triggerOn: 'mousemove',
        backgroundColor: 'rgba(245, 230, 211, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 12 },
        formatter: (params: any) => {
          const arr = Array.isArray(params) ? params : [params];
          let result = `<strong>时间点: ${arr[0]?.axisValue ?? '-'}</strong><br/>`;
          arr.forEach((item: any) => {
            if (item.seriesName) {
              result += `${item.marker} ${item.seriesName}: ${(item.value ?? 0).toFixed(3)}<br/>`;
            }
          });
          return result;
        }
      },
      legend: {
        show: true,
        top: 0,
        left: 0,
        data: hasCompare
          ? ['行动指数', '唱段密度', '(虚线对比) 行动指数', '(虚线对比) 唱段密度']
          : ['行动指数', '唱段密度'],
        textStyle: { color: '#5D3A1A', fontSize: 11, fontFamily: 'KaiTi, STKaiti, serif' },
        itemWidth: 16,
        itemHeight: 10
      },
      grid: {
        left: 30,
        right: 10,
        top: hasCompare ? 40 : 25,
        bottom: 35
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 11, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        axisTick: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        splitLine: { show: false }
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: yMax,
        axisLine: { show: false },
        axisLabel: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 11, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        splitLine: { lineStyle: { color: 'rgba(205, 133, 63, 0.2)' } }
      },
      series
    };
  }, [currentClusterId, compareClusterId, clusterTrends]);

  return (
    <div style={{
      width: '100%',
      height: '100%',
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
        }}>戏韵八境</span>
      </h3>

      <div style={{ display: 'flex', gap: '14px', flex: 1, minHeight: 0 }}>
        {/* 类别平均原型曲线 */}
        <div style={{ flex: 0.45, display: 'flex', flexDirection: 'column', minWidth: '240px' }}>
          <div style={{ fontSize: '13px', color: '#5D3A1A', marginBottom: '4px', fontFamily: 'KaiTi, STKaiti, serif' }}>
            类别平均原型曲线
            <span style={{ fontSize: '12px', color: currentClusterId !== null ? CLUSTER_COLORS[currentClusterId] : '#8B7355', marginLeft: '8px', fontWeight: 'bold' }}>
              {currentClusterId !== null ? CLUSTER_NAMES[currentClusterId] : '默认'}
            </span>
            {compareClusterId !== null && compareClusterId !== currentClusterId && (
              <span style={{ fontSize: '12px', color: CLUSTER_COLORS[compareClusterId], marginLeft: '8px', fontWeight: 'bold' }}>
                vs {CLUSTER_NAMES[compareClusterId]}
              </span>
            )}
          </div>
          <div style={{ flex: 1, minHeight: '205px' }}>
            <ChartWrapper option={prototypeOption} />
          </div>
        </div>

        {/* 文本快照 */}
        <div style={{ flex: 0.6, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div style={{ fontSize: '13px', color: '#5D3A1A', marginBottom: '5px', fontFamily: 'KaiTi, STKaiti, serif' }}>
            文本快照
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', flex: 1, minHeight: 0 }}>
            {snapshotData.map((item, i) => {
              const isPrimary = item.cluster === currentClusterId;
              const isCompare = item.cluster === compareClusterId;
              const isHighlighted = isPrimary || isCompare;
              const primaryColor = currentClusterId !== null ? CLUSTER_COLORS[currentClusterId] : '#D4AF37';
              const compareColor = compareClusterId !== null ? CLUSTER_COLORS[compareClusterId] : '#4682B4';
              const borderColor = isPrimary ? primaryColor : (isCompare ? compareColor : CLUSTER_COLORS[item.cluster]);
              return (
                <div
                  key={i}
                  style={{
                    background: isHighlighted ? 'rgba(245, 222, 179, 0.95)' : 'rgba(250, 245, 238, 0.95)',
                    borderRadius: '8px',
                    padding: '10px',
                    borderLeft: `4px solid ${CLUSTER_COLORS[item.cluster]}`,
                    display: 'flex',
                    flexDirection: 'column',
                    minHeight: '90px',
                    borderTop: isHighlighted ? `2px solid ${borderColor}` : 'none',
                    borderRight: isHighlighted ? `2px solid ${borderColor}` : 'none',
                    borderBottom: isHighlighted ? `2px solid ${borderColor}` : 'none',
                    boxShadow: isHighlighted ? `0 0 12px ${borderColor}40` : 'none',
                    position: 'relative'
                  }}
                >
                  <div style={{
                    fontSize: '13px',
                    fontWeight: 'bold',
                    color: '#3D2914',
                    fontFamily: 'KaiTi, STKaiti, serif',
                    marginBottom: '6px',
                    paddingBottom: '4px',
                    borderBottom: `1px solid ${CLUSTER_COLORS[item.cluster]}30`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span>{item.name}</span>
                    <span style={{
                      fontSize: '16px',
                      color: isPrimary ? primaryColor : (isCompare ? compareColor : CLUSTER_COLORS[item.cluster]),
                      fontWeight: 'bold'
                    }}>
                      {isHighlighted ? CLUSTER_ICONS_FILLED[item.cluster] : CLUSTER_ICONS_HOLLOW[item.cluster]}
                    </span>
                  </div>
                  <div style={{
                    fontSize: '12px',
                    color: '#5D3A1A',
                    fontFamily: 'KaiTi, STKaiti, serif',
                    lineHeight: '1.6',
                    wordBreak: 'break-all'
                  }}
                  dangerouslySetInnerHTML={{ __html: item.text }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
