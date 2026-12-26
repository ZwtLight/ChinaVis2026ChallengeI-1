import { useMemo, useState } from 'react';
import * as echarts from 'echarts';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { usePlayClusterPlace } from '../../../hooks/useApi';
import { ChartWrapper } from '../../Common';

export const CLUSTER_NAMES = ['武戏高潮型', '文武兼备型', '唱功主打型', '稳扎稳打型', '平淡叙事型', '中规中矩型', '静默深沉型', '文戏巅峰型'];
export const CLUSTER_COLORS = ['#6B4226', '#C0783A', '#C4503E', '#B8963A', '#7A8B3A', '#806020', '#3A4A5A', '#A0708A'];
export function ModuleB() {
  const { playLabel, selectedPlayId, setSelectedPlayId, comparePlayId, setComparePlayId } = useGlobalState();
  const { data: placeData, loading, error } = usePlayClusterPlace();
  const [hoveredCluster, setHoveredCluster] = useState<number | null>(null);

  const currentPlay = useMemo(() => {
    if (!selectedPlayId || !placeData) return null;
    return placeData.find(p => p.play_id === selectedPlayId) || null;
  }, [selectedPlayId, placeData]);

  const currentClusterId = useMemo(() => {
    return currentPlay?.final_cluster ?? null;
  }, [currentPlay]);

  const comparePlay = useMemo(() => {
    if (!comparePlayId || !placeData) return null;
    return placeData.find(p => p.play_id === comparePlayId) || null;
  }, [comparePlayId, placeData]);

  const compareClusterId = useMemo(() => {
    return comparePlay?.final_cluster ?? null;
  }, [comparePlay]);

  // 散点图配置
  const scatterOption = useMemo<echarts.EChartsOption>(() => {
    if (!placeData || placeData.length === 0) return {};

    const clusterData: Record<number, any[]> = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };
    placeData.forEach(play => {
      clusterData[play.final_cluster].push({
        value: [play.scatter_x, play.scatter_y],
        id: play.play_id,
        name: playLabel(play.play_id, play.play_name)
      });
    });

    const series = CLUSTER_NAMES.map((name, i) => ({
      name,
      type: 'scatter' as const,
      data: clusterData[i],
      symbolSize: hoveredCluster !== null && hoveredCluster !== i ? 5 : 6,
      itemStyle: {
        color: CLUSTER_COLORS[i],
        opacity: hoveredCluster !== null && hoveredCluster !== i ? 0.25 : 0.65,
        borderColor: '#fff',
        borderWidth: 1
      },
      emphasis: {
        itemStyle: {
          borderColor: '#8B4513',
          borderWidth: 2,
          shadowBlur: 10,
          shadowColor: 'rgba(139, 69, 19, 0.5)'
        }
      }
    }));

    // 高亮第一个选中的剧本（使用原始类别颜色）
    if (currentPlay) {
      const color = CLUSTER_COLORS[currentPlay.final_cluster];
      series.push({
        name: '当前剧本',
        type: 'scatter' as const,
        data: [{ value: [currentPlay.scatter_x, currentPlay.scatter_y], id: currentPlay.play_id }],
        symbolSize: 16,
        itemStyle: {
          color,
          borderColor: '#3D2914',
          borderWidth: 3,
          opacity: 1
        },
        emphasis: {
          itemStyle: {
            borderColor: '#3D2914',
            borderWidth: 4,
            shadowBlur: 14,
            shadowColor: `${color}99`
          }
        }
      });
    }

    // 高亮第二个选中的剧本（使用原始类别颜色）
    if (comparePlay) {
      const color = CLUSTER_COLORS[comparePlay.final_cluster];
      series.push({
        name: '对比剧本',
        type: 'scatter' as const,
        data: [{ value: [comparePlay.scatter_x, comparePlay.scatter_y], id: comparePlay.play_id }],
        symbolSize: 16,
        itemStyle: {
          color,
          borderColor: '#3D2914',
          borderWidth: 3,
          opacity: 1
        },
        emphasis: {
          itemStyle: {
            borderColor: '#3D2914',
            borderWidth: 4,
            shadowBlur: 14,
            shadowColor: `${color}99`
          }
        }
      });
    }

    const xs = placeData.map(d => d.scatter_x);
    const ys = placeData.map(d => d.scatter_y);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys);
    const xPad = (xMax - xMin) * 0.05;
    const yPad = (yMax - yMin) * 0.05;

    return {
      backgroundColor: 'transparent',
      animationDuration: 800,
      animationEasing: 'cubicOut',
      tooltip: {
        trigger: 'item',
        triggerOn: 'mousemove',
        backgroundColor: 'rgba(245, 230, 211, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: 'KaiTi, STKaiti, serif', fontSize: 13 },
        formatter: (params: any) => {
          if (params.seriesName === '当前剧本' && currentPlay) {
            return `<strong>${playLabel(currentPlay.play_id, currentPlay.play_name)}</strong><br/>当前选中<br/>聚类: ${CLUSTER_NAMES[currentPlay.final_cluster]}`;
          }
          if (params.seriesName === '对比剧本' && comparePlay) {
            return `<strong>${playLabel(comparePlay.play_id, comparePlay.play_name)}</strong><br/>对比选中<br/>聚类: ${CLUSTER_NAMES[comparePlay.final_cluster]}`;
          }
          const data = params.data;
          return `<strong>${data.name}</strong><br/>聚类: ${params.seriesName}`;
        }
      },
      legend: {
        show: false
      },
      grid: {
        left: 25,
        right: 15,
        top: 15,
        bottom: 35
      },
      xAxis: {
        type: 'value',
        min: xMin - xPad,
        max: xMax + xPad,
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { show: false },
        splitLine: { lineStyle: { color: 'rgba(205, 133, 63, 0.1)' } },
        name: 'UMAP 维度 1',
        nameTextStyle: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' }
      },
      yAxis: {
        type: 'value',
        min: yMin - yPad,
        max: yMax + yPad,
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { show: false },
        splitLine: { lineStyle: { color: 'rgba(205, 133, 63, 0.2)' } },
        name: 'UMAP 维度 2',
        nameTextStyle: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' }
      },
      dataZoom: [
        { type: 'inside', xAxisIndex: 0, filterMode: 'empty' },
        { type: 'inside', yAxisIndex: 0, filterMode: 'empty' }
      ],
      series
    };
  }, [placeData, currentPlay, comparePlay, hoveredCluster, playLabel]);

  const handleChartClick = (params: any) => {
    const clickedId = params.data?.id;
    if (!clickedId) return;

    if (clickedId === selectedPlayId) {
      setSelectedPlayId('');
      return;
    }

    if (clickedId === comparePlayId) {
      setComparePlayId(null);
      return;
    }

    if (!selectedPlayId) {
      setSelectedPlayId(clickedId);
      return;
    }

    if (!comparePlayId) {
      setComparePlayId(clickedId);
      return;
    }

    setComparePlayId(clickedId);
  };

  return (
    <div style={{
      width: '100%',
      height: '110%',
      background: '#F6E9D8',
      borderRadius: '8px',
      border: 'none',
      padding: '14px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{ marginBottom: '8px' }}>
        <h3 style={{
          fontSize: '16px',
          color: '#3D2914',
          margin: 0,
          fontFamily: 'KaiTi, STKaiti, serif',
          fontWeight: 'bold'
        }}>
          <span style={{
            paddingBottom: '4px',
            borderBottom: '2.5px solid #CD853F',
            display: 'inline-block'
          }}>众芳谱系</span>
        </h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '6px' }}>
          <div className="legend-row">
            {CLUSTER_NAMES.map((name, i) => (
              <span
                key={i}
                className="item"
                style={{ cursor: 'pointer', fontSize: '11px' }}
                onMouseEnter={() => setHoveredCluster(i)}
                onMouseLeave={() => setHoveredCluster(null)}
              >
                {/* 以下为修改的部分：添加了 border: 'none', outline: 'none', boxShadow: 'none', borderRadius: '50%' 以去掉阴影轮廓 */}
                <span className="dot" style={{ background: CLUSTER_COLORS[i], width: '12px', height: '12px', borderRadius: '50%', border: 'none', outline: 'none', boxShadow: 'none' }}></span>
                {name}
              </span>
            ))}
          </div>

        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
        {/* 散点图 */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: '0 0 85.8%', minHeight: '100px' }}>
            <ChartWrapper
              loading={loading}
              error={error}
              option={scatterOption}
              onChartClick={handleChartClick}
            />
          </div>

          <div className="cluster-hint" style={{ fontSize: '12px', marginTop: '0px' }}>
            {!currentPlay && !comparePlay ? (
              <span style={{ color: '#8B7355' }}>
                请点击散点图中的点选择剧本（最多可选2个进行对比，再次点击可取消）
              </span>
            ) : (
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                {currentPlay && (
                  <span>
                    <strong style={{ color: CLUSTER_COLORS[currentPlay.final_cluster] }}>● 当前剧本</strong> {playLabel(currentPlay.play_id, currentPlay.play_name)}（{CLUSTER_NAMES[currentClusterId!]}）
                  </span>
                )}
                {comparePlay && (
                  <span>
                    <strong style={{ color: CLUSTER_COLORS[comparePlay.final_cluster] }}>● 对比剧本</strong> {playLabel(comparePlay.play_id, comparePlay.play_name)}（{CLUSTER_NAMES[compareClusterId!]}）
                  </span>
                )}
                {!comparePlay && currentPlay && (
                  <span style={{ color: '#8B7355' }}>
                    再点击另一个散点可进行双剧本对比，再次点击当前点可取消
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}