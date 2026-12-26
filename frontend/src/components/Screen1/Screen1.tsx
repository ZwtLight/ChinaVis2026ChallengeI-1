import { useEffect, useMemo, useRef } from "react";
import { initializeScreen1, setTask1PlayLinkage, disposeScreen1 } from "./screen1Logic";
import { useGlobalState } from "../../hooks/useGlobalState";
import { usePlays } from "../../hooks/useApi";
import "./Screen1.css";

export default function Screen1() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { selectedPlayId } = useGlobalState();
  const { data } = usePlays();
  const selectedPlayName = useMemo(
    () => data?.plays?.find((play) => play.id === selectedPlayId)?.name ?? "",
    [data?.plays, selectedPlayId]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    initializeScreen1(container);

    (window as any).setTask1PlayLinkage = (playId: string, playName: string) => {
      setTask1PlayLinkage(playId, playName);
    };

    return () => {
      delete (window as any).setTask1PlayLinkage;
      disposeScreen1();
    };
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    setTask1PlayLinkage(selectedPlayId, selectedPlayName);
  }, [selectedPlayId, selectedPlayName]);

  return (
    <div ref={containerRef} className="screen1-root">
      <main className="opera-module" aria-label="戏曲角色行当分析模块">
        <section className="layout-column layout-main">
          <section className="chart-panel" aria-label="行当总览与特征关系弦图">
            <div className="module-title module-title-main">
              <span className="section-mark"></span>
              <h1>行当观象</h1>
            </div>
            <div className="opera-mask" aria-hidden="true"></div>
            <div className="chart-wrap">
              <p id="chartHint" className="chart-hint">
                点击任一行当、细分行当或时期节点，进入对应分析详情。
              </p>
              <section className="overview-legend" aria-label="环图图例说明">
                <ul className="overview-role-legend">
                  <li><span className="legend-dot role-sheng"></span><span>生</span></li>
                  <li><span className="legend-dot role-dan"></span><span>旦</span></li>
                  <li><span className="legend-dot role-jing"></span><span>净</span></li>
                  <li><span className="legend-dot role-chou"></span><span>丑</span></li>
                  <li><span className="legend-period-mark"></span><span>时期</span></li>
                </ul>
              </section>
              <svg
                id="operaChart"
                viewBox="-326 -316 652 632"
                role="img"
                aria-labelledby="chartTitle chartDesc"
              >
                <title id="chartTitle">戏曲行当关系圆环图</title>
                <desc id="chartDesc">点击生旦净丑或细分行当，查看角色特征和历史趋势。</desc>
              </svg>
              <div id="matrixView" className="matrix-view" role="img" aria-label="角色特征与行当关系弦图"></div>
            </div>
          </section>

          <section className="info-block trend-block">
            <span className="section-mark"></span>
            <h2 id="chartHeading">梨园流变</h2>
            <div id="pieToolbar" className="pie-toolbar" aria-label="时期占比层级切换"></div>
            <div className="chart-legend-row">
              <div id="trendEChart" aria-label="行当时间变化趋势图"></div>
              <div id="chartTooltip" className="chart-tooltip" aria-hidden="true"></div>
            </div>
            <ul id="distributionLegend" className="distribution-legend" aria-label="时期占比分布图例"></ul>
            <p id="trendNote" className="trend-note"></p>
          </section>
          <div className="stage-lines" aria-hidden="true"></div>
        </section>

        <aside className="layout-column layout-side">
          <section className="info-block selected-card">
            <span className="section-mark"></span>
            <h1>行当判韵</h1>
            <div className="choice-line">
              <span id="selectedDot" className="dot"></span>
              <div className="choice-main">
                <strong id="selectedName">生</strong>
                <small id="selectedSubtitle">男性角色体系</small>
              </div>
              <div className="confidence-panel confidence-panel-compact" aria-label="特征支持度">
                <div className="confidence-head">
                  <span id="confidenceTitle">特征支持度</span>
                  <strong id="confidenceValue">82%</strong>
                </div>
                <div className="confidence-track">
                  <span id="confidenceFill" className="confidence-fill"></span>
                </div>
              </div>
            </div>
            <div className="selected-meta">
              <span className="meta-label">候选细分支</span>
            </div>
            <ul id="subroleList" className="tag-list" aria-label="细分行当"></ul>
            <div id="featureBlock" className="selected-feature-block">
              <div className="selected-meta">
                <span className="meta-label">词骨神韵</span>
              </div>
              <div id="featureCloud" className="feature-cloud" aria-label="角色特征词云"></div>
            </div>
            <p id="patternText" className="pattern-copy"></p>
          </section>

          <section className="info-block role-card-panel">
            <span className="section-mark"></span>
            <h2 id="roleCardHeading">名伶谱影</h2>
            <div id="roleCardGrid" className="role-card-grid" aria-label="主要角色卡片"></div>
          </section>
        </aside>

        <div className="scene-transition" aria-hidden="true">
          <div className="scene-transition__wash"></div>
          <div className="scene-transition__ink"></div>
          <div className="scene-transition__copy">
            <span id="transitionKicker" className="scene-transition__kicker">换景</span>
            <strong id="transitionTitle" className="scene-transition__title">折入新章</strong>
            <span id="transitionSubtitle" className="scene-transition__subtitle">
              从总览收束到更具体的一层观察。
            </span>
          </div>
        </div>
      </main>
      <div id="timelineTrack" className="timeline-track"></div>
    </div>
  );
}
