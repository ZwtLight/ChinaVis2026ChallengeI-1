import * as echarts from 'echarts';

const axisColor = 'rgba(139, 115, 85, 0.5)';
const labelColor = 'rgba(93, 58, 26, 0.5)';
const fontFamily = '华文楷体, STKaiti, KaiTi, 楷体, SimKai, serif';

const ancientTheme = {
  textStyle: {
    fontFamily,
  },
  categoryAxis: {
    axisLine: { lineStyle: { color: axisColor } },
    axisTick: { lineStyle: { color: axisColor } },
    axisLabel: { color: labelColor, fontFamily },
    nameTextStyle: { color: labelColor, fontFamily },
  },
  valueAxis: {
    axisLine: { lineStyle: { color: axisColor } },
    axisTick: { lineStyle: { color: axisColor } },
    axisLabel: { color: labelColor, fontFamily },
    nameTextStyle: { color: labelColor, fontFamily },
    splitLine: { lineStyle: { color: 'rgba(205, 133, 63, 0.15)' } },
  },
  tooltip: {
    textStyle: { fontFamily },
  },
  legend: {
    textStyle: { fontFamily },
  },
};

export const ANCIENT_THEME = 'ancient';

echarts.registerTheme(ANCIENT_THEME, ancientTheme);
