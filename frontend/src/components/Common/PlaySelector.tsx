import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { usePlays } from '../../hooks/useApi';
import { useGlobalState } from '../../hooks/useGlobalState';
import { EmptyState } from './Loading';

export function PlaySelector() {
  const { data, loading, error } = usePlays();
  const { selectedPlayId, setSelectedPlayId } = useGlobalState();
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const plays = data?.plays || [];
  const selectedPlay = plays.find(p => p.id === selectedPlayId);

  const displayNameMap = useMemo(() => {
    const nameCounts = new Map<string, number>();
    plays.forEach(p => nameCounts.set(p.name, (nameCounts.get(p.name) || 0) + 1));
    const map = new Map<string, string>();
    plays.forEach(p => {
      if (nameCounts.get(p.name)! > 1) {
        map.set(p.id, `${p.name}(${p.id.slice(0, 4)})`);
      } else {
        map.set(p.id, p.name);
      }
    });
    return map;
  }, [plays]);

  const getDisplayName = useCallback((playId: string) => displayNameMap.get(playId) || '', [displayNameMap]);

  const filtered = plays.filter(play => {
    const query = inputValue.toLowerCase().split('(')[0].trim();
    return play.name.toLowerCase().includes(query);
  });

  const handleSelect = useCallback((playId: string) => {
    setSelectedPlayId(playId);
    setInputValue(getDisplayName(playId));
    setIsOpen(false);
  }, [setSelectedPlayId, getDisplayName]);

  const handleClear = useCallback(() => {
    setSelectedPlayId('');
    setInputValue('');
    setIsOpen(false);
  }, [setSelectedPlayId]);

  useEffect(() => {
    if (selectedPlay) {
      setInputValue(getDisplayName(selectedPlay.id));
    } else {
      setInputValue('');
    }
  }, [selectedPlayId, selectedPlay, getDisplayName]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        if (selectedPlay) {
          setInputValue(getDisplayName(selectedPlay.id));
        } else {
          setInputValue('');
        }
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [selectedPlay, getDisplayName]);

  if (loading) return <span style={{ color: '#F6E9D8', fontSize: '14px' }}>加载中...</span>;
  if (error) return <span style={{ color: '#ffcccc', fontSize: '14px' }}>加载失败</span>;
  if (!data || !data.plays || data.plays.length === 0) return <EmptyState message="暂无剧本" />;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <span style={{ fontSize: '16px', color: '#F6E9D8', fontWeight: 500 }}>选择剧本:</span>
      <div ref={containerRef} style={{ position: 'relative' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <input
            type="text"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder="输入剧本名称..."
            style={{
              padding: '4px 10px',
              fontSize: '15px',
              border: '1px solid #CD853F',
              borderRadius: '6px 0 0 6px',
              background: 'rgba(245, 230, 211, 0.15)',
              color: '#F6E9D8',
              minWidth: '200px',
              fontFamily: 'inherit',
              outline: 'none'
            }}
          />
          {selectedPlayId && (
            <button
              onClick={handleClear}
              style={{
                padding: '4px 8px',
                fontSize: '15px',
                border: '1px solid #CD853F',
                borderLeft: 'none',
                borderRadius: '0 6px 6px 0',
                background: 'rgba(245, 230, 211, 0.15)',
                color: '#F6E9D8',
                cursor: 'pointer',
                fontFamily: 'inherit'
              }}
              title="清除选择"
            >
              ×
            </button>
          )}
        </div>
        {isOpen && filtered.length > 0 && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            maxHeight: '240px',
            overflowY: 'auto',
            background: 'rgba(61, 41, 20, 0.98)',
            border: '1px solid #CD853F',
            borderRadius: '6px',
            marginTop: '4px',
            zIndex: 1000,
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)'
          }}>
            {filtered.map((play) => (
              <div
                key={play.id}
                onClick={() => handleSelect(play.id)}
                style={{
                  padding: '8px 12px',
                  cursor: 'pointer',
                  color: '#F6E9D8',
                  fontSize: '14px',
                  fontFamily: 'KaiTi, STKaiti, serif',
                  borderBottom: '1px solid rgba(205, 133, 63, 0.2)'
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = 'rgba(205, 133, 63, 0.25)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLDivElement).style.background = 'transparent';
                }}
              >
                {getDisplayName(play.id)}
              </div>
            ))}
          </div>
        )}
        {isOpen && inputValue && filtered.length === 0 && (
          <div style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: 'rgba(61, 41, 20, 0.98)',
            border: '1px solid #CD853F',
            borderRadius: '6px',
            marginTop: '4px',
            zIndex: 1000,
            padding: '8px 12px',
            color: '#F6E9D8',
            fontSize: '14px'
          }}>
            无匹配剧本
          </div>
        )}
      </div>
    </div>
  );
}
