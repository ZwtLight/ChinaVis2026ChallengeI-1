import React, { useRef, useEffect, useCallback } from 'react';
import * as echarts from 'echarts';
import { ANCIENT_THEME } from '../../lib/echartsTheme';
import { Loading, ErrorState, EmptyState } from './Loading';

interface ChartWrapperProps {
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  isEmpty?: boolean;
  emptyMessage?: string;
  option: echarts.EChartsOption;
  style?: React.CSSProperties;
  onChartClick?: (params: echarts.ECElementEvent) => void;
}

export function ChartWrapper({
  loading,
  error,
  onRetry,
  isEmpty,
  emptyMessage,
  option,
  style,
  onChartClick
}: ChartWrapperProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const chartInstance = useRef<echarts.ECharts | null>(null);

  const chartOption = React.useMemo(() => {
    if (!option) return option;
    return {
      ...(option as any),
      textStyle: {
        fontFamily: '华文楷体, STKaiti, KaiTi, 楷体, SimKai, serif',
        ...((option as any).textStyle || {}),
      },
    };
  }, [option]);

  const initChart = useCallback(() => {
    if (!chartRef.current) return;

    if (chartInstance.current) {
      chartInstance.current.dispose();
    }

    chartInstance.current = echarts.init(chartRef.current, ANCIENT_THEME);

    if (onChartClick) {
      chartInstance.current.on('click', onChartClick);
    }

    if (chartOption) {
      chartInstance.current.setOption(chartOption, true);
    }
  }, [chartOption, onChartClick]);


  useEffect(() => {
    initChart();
    
    return () => {
      chartInstance.current?.dispose();
    };
  }, [initChart]);

  useEffect(() => {
    if (chartInstance.current && chartOption) {
      chartInstance.current.setOption(chartOption, true);
      chartInstance.current.resize();
    }
  }, [chartOption]);

  useEffect(() => {
    const handleResize = () => {
      chartInstance.current?.resize();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!loading && !error && !isEmpty && chartInstance.current) {
      chartInstance.current.resize();
    }
  }, [loading, error, isEmpty]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (isEmpty) return <EmptyState message={emptyMessage} />;

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '200px', overflow: 'hidden', position: 'relative', ...style }}>
      <div ref={chartRef} style={{ width: '100%', height: '100%' }} />
    </div>
  );
}