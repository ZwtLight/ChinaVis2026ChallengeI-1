import { useMemo } from 'react';
import * as echarts from 'echarts';
import { useNarrativeCurve } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';
import { ChartWrapper } from '../../Common';

const stageColors: Record<string, string> = {
  '开端': 'rgba(139, 69, 19, 0.15)',
  '发展': 'rgba(205, 133, 63, 0.15)',
  '高潮': 'rgba(210, 105, 30, 0.15)',
  '结局': 'rgba(184, 134, 11, 0.15)'
};

const stageLineColors: Record<string, string> = {
  '开端': '#8B4513',
  '发展': '#CD853F',
  '高潮': '#D2691E',
  '结局': '#B8860B'
};

export function ModuleCUpper() {
  const { selectedPlayId } = useGlobalState();
  const { data, loading, error } = useNarrativeCurve(selectedPlayId);
  const { selectedStage, setSelectedStage } = useGlobalState();

  const option = useMemo(() => {
    if (!data) return {} as echarts.EChartsOption;

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis' as const,
        backgroundColor: 'rgba(245, 230, 211, 0.95)',
        borderColor: '#CD853F',
        borderWidth: 1,
        textStyle: { color: '#3D2914', fontFamily: '华文楷体, KaiTi, STKaiti, serif', fontSize: 13 },
        formatter: (params: any) => {
          const idx = params[0].dataIndex;
          const progress = data.progress[idx];
          const tension = data.tension[idx];
          let stageLabel = '';
          for (const stage of data.stages) {
            if (progress >= stage.start && progress < stage.end) {
              stageLabel = stage.label;
              break;
            }
          }
          return `进度: ${progress}%<br/>阶段: ${stageLabel}<br/>叙事张力: ${tension.toFixed(2)}`;
        }
      },
      grid: {
        left: 30,
        right: 20,
        top: 25,
        bottom: 30
      },
      xAxis: {
        type: 'value' as const,
        name: '剧情进度',
        nameTextStyle: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        min: 0,
        max: 100,
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { formatter: '{value}%', fontSize: 12, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: 'rgba(205, 133, 63, 0.2)' } }
      },
      yAxis: {
        type: 'value' as const,
        name: '叙事张力指数',
        nameTextStyle: { color: 'rgba(93, 58, 26, 0.5)', fontSize: 12, fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        min: 0,
        max: 1,
        axisLine: { lineStyle: { color: 'rgba(139, 115, 85, 0.5)' } },
        axisLabel: { fontSize: 12, color: 'rgba(93, 58, 26, 0.5)', fontFamily: '华文楷体, KaiTi, STKaiti, serif' },
        splitLine: { lineStyle: { type: 'dashed' as const, color: 'rgba(205, 133, 63, 0.2)' } }
      },
      series: [
        ...data.stages.map(stage => ({
          type: 'line' as const,
          markArea: {
            silent: false,
            data: [[
              { name: stage.label, xAxis: stage.start, itemStyle: { color: stageColors[stage.label] } },
              { xAxis: stage.end }
            ]] as any,
            label: {
              show: true,
              position: 'insideTopLeft' as const,
              formatter: stage.label,
              fontSize: 13,
              color: stageLineColors[stage.label],
              fontFamily: '华文楷体, KaiTi, STKaiti, serif'
            }
          },
          data: [] as any[],
          lineStyle: { opacity: 0 }
        })),
        {
          type: 'line',
          name: '叙事张力',
          smooth: true,
          symbol: 'none',
          lineStyle: { color: '#8B4513', width: 2.5 },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(139, 69, 19, 0.35)' },
              { offset: 1, color: 'rgba(139, 69, 19, 0.05)' }
            ])
          },
          data: data.tension.map((value, idx) => {
            let opacity = 1;
            if (selectedStage !== null) {
              const stage = data.stages[selectedStage];
              if (!(data.progress[idx] >= stage.start && data.progress[idx] < stage.end)) {
                opacity = 0.25;
              }
            }
            return {
              value,
              itemStyle: { opacity }
            };
          }),
          markLine: {
            silent: true,
            symbol: 'none',
            lineStyle: { type: 'dashed' as const, opacity: 0.4, color: '#8B7355' },
            data: data.stages.map(stage => ({
              xAxis: stage.start,
              lineStyle: { color: stageLineColors[stage.label], opacity: 0.6 }
            }))
          }
        }
      ]
    } as echarts.EChartsOption;
  }, [data, selectedStage]);

  const handleChartClick = (params: any) => {
    if (data && params.componentType === 'markArea') {
      const stageIndex = data.stages.findIndex(
        s => params.data[0].xAxis === s.start
      );
      if (stageIndex !== -1) {
        setSelectedStage(selectedStage === stageIndex ? null : stageIndex);
      }
    }
  };

  return (
    <div style={{
      width: '100%',
      height: '100%',
      background: '#F6E9D8',
      borderRadius: '8px',
      border: 'none',
      padding: '8px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <h3 style={{
        fontSize: '16px',
        color: '#3D2914',
        margin: '0 0 10px 0',
        fontFamily: '华文楷体, KaiTi, STKaiti, serif',
        fontWeight: 'bold'
      }}>
        <span style={{
          paddingBottom: '4px',
          borderBottom: '2.5px solid #CD853F',
          display: 'inline-block'
        }}>叙事节奏曲线</span>
      </h3>
      <ChartWrapper
        loading={loading}
        error={error}
        option={option}
        style={{ flex: 1 }}
        onChartClick={handleChartClick}
      />
    </div>
  );
}
