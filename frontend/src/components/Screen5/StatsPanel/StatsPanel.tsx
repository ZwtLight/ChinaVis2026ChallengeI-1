import { useMemo } from 'react';
import { useSankeyData, useCharacterNetwork, useNarrativeCurve, useThemeRiver, useRoleThemeStage } from '../../../hooks/useApi';
import { useGlobalState } from '../../../hooks/useGlobalState';

export function StatsPanel() {
  const { selectedPlayId } = useGlobalState();
  const { data: sankeyData, loading: sankeyLoading } = useSankeyData(selectedPlayId);
  const { data: charData, loading: charLoading } = useCharacterNetwork(selectedPlayId);
  const { data: curveData, loading: curveLoading } = useNarrativeCurve(selectedPlayId);
  const { data: riverData, loading: riverLoading } = useThemeRiver(selectedPlayId);
  const { data: roleThemeData, loading: roleThemeLoading } = useRoleThemeStage(selectedPlayId);

  const stats = useMemo(() => {
    const results: Record<string, string | number> = {};
    
    if (!sankeyLoading && sankeyData) {
      const sourceNodes = sankeyData.nodes.filter(n => sankeyData.links.some(l => l.source === n.name));
      const targetNodes = sankeyData.nodes.filter(n => sankeyData.links.some(l => l.target === n.name));
      results['角色特征数'] = sourceNodes.length;
      results['行当类型数'] = targetNodes.length;
      results['关联关系数'] = sankeyData.links.length;
      const avgLinkValue = sankeyData.links.reduce((sum, l) => sum + (l.value || 1), 0) / sankeyData.links.length;
      results['平均关联权重'] = avgLinkValue.toFixed(2);
    }
    
    if (!charLoading && charData) {
      results['角色节点数'] = charData.nodes.length;
      results['互动关系数'] = charData.edges.length;
      const avgDegree = charData.nodes.reduce((sum, n) => sum + n.degree, 0) / charData.nodes.length;
      results['平均度中心性'] = avgDegree.toFixed(1);
      const density = (2 * charData.edges.length) / (charData.nodes.length * (charData.nodes.length - 1));
      results['网络密度'] = density.toFixed(3);
    }
    
    if (!curveLoading && curveData) {
      const maxTension = Math.max(...curveData.tension);
      const minTension = Math.min(...curveData.tension);
      const avgTension = curveData.tension.reduce((a, b) => a + b, 0) / curveData.tension.length;
      const tensionVar = curveData.tension.reduce((sum, t) => sum + Math.pow(t - avgTension, 2), 0) / curveData.tension.length;
      results['最大叙事张力'] = maxTension.toFixed(2);
      results['最小叙事张力'] = minTension.toFixed(2);
      results['平均叙事张力'] = avgTension.toFixed(2);
      results['张力波动系数'] = Math.sqrt(tensionVar).toFixed(3);
      results['剧情阶段数'] = curveData.tension.length;
    }
    
    if (!riverLoading && riverData) {
      const themeCount = Object.keys(riverData.themes).length;
      results['主题数量'] = themeCount;
      const allIntensities = Object.values(riverData.themes).flat() as number[];
      const avgIntensity = allIntensities.reduce((a, b) => a + b, 0) / allIntensities.length;
      const maxIntensity = Math.max(...allIntensities);
      results['平均主题强度'] = avgIntensity.toFixed(2);
      results['最高主题强度'] = maxIntensity.toFixed(2);
      results['剧本时间跨度'] = `${riverData.progress.length} 段`;
    }
    
    if (!roleThemeLoading && roleThemeData) {
      results['主要角色数'] = roleThemeData.roles.length;
      const totalWeight = roleThemeData.matrix.flat().reduce((sum, val) => sum + val, 0);
      const avgWeight = totalWeight / (roleThemeData.matrix.length * roleThemeData.matrix[0].length);
      results['平均主题承载'] = avgWeight.toFixed(2);
    }
    
    return results;
  }, [sankeyData, sankeyLoading, charData, charLoading, curveData, curveLoading, riverData, riverLoading, roleThemeData, roleThemeLoading]);

  const statGroups = [
    { title: '角色分析', keys: ['角色特征数', '行当类型数', '关联关系数', '平均关联权重'] },
    { title: '网络特征', keys: ['角色节点数', '互动关系数', '平均度中心性', '网络密度'] },
    { title: '叙事分析', keys: ['剧情阶段数', '最大叙事张力', '最小叙事张力', '张力波动系数'] },
    { title: '主题分析', keys: ['主题数量', '平均主题强度', '最高主题强度', '平均主题承载'] }
  ];

  return (
    <div style={{
      height: '100%',
      padding: '10px',
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <h3 style={{
        fontSize: '16px',
        color: '#3D2914',
        margin: '0 0 10px 0',
        fontFamily: '华文楷体, KaiTi, STKaiti, serif',
        fontWeight: 'bold',
        textAlign: 'left',
      }}>
      <span style={{
          paddingBottom: '6px',
          borderBottom: '2px solid #CD853F',
          display: 'inline-block'
        }}>统计概览</span>
      </h3>
      <div 
        style={{ 
          flex: 1,
          display: 'grid', 
          gridTemplateColumns: 'repeat(4, 1fr)', 
          gap: '8px',
          overflow: 'auto',
          paddingRight: '4px'
        }}
        className="custom-scrollbar"
      >
        {statGroups.map((group, groupIdx) => (
          <div key={group.title} style={{
            background: `linear-gradient(135deg, rgba(139, 69, 19, ${0.06 + groupIdx * 0.02}) 0%, rgba(139, 69, 19, 0.02) 100%)`,
            borderRadius: '6px',
            padding: '6px',
            borderLeft: `2px solid #CD853F`
          }}>
            <div style={{
              fontSize: '13px',
              color: '#8B4513',
              fontWeight: 'bold',
              marginBottom: '4px',
              fontFamily: '华文楷体, KaiTi, STKaiti, serif'
            }}>{group.title}</div>
            {group.keys.map((key) => (
              <div key={key} style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '12px',
                color: '#5D3A1A',
                marginBottom: '3px',
                fontFamily: '华文楷体, KaiTi, STKaiti, serif'
              }}>
                <span style={{ opacity: 0.9 }}>{key}</span>
                <span style={{ fontWeight: 'bold', color: '#8B4513', fontSize: '13px' }}>
                  {stats[key] !== undefined ? stats[key] : '-'}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(139, 69, 19, 0.2);
          border-radius: 2px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(139, 69, 19, 0.3);
        }
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(139, 69, 19, 0.2) transparent;
        }
      `}</style>
    </div>
  );
}
