import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { useGlobalState } from '../../hooks/useGlobalState';
import { usePlays } from '../../hooks/useApi';
import './Screen2.css';

const Screen2: React.FC = () => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const { selectedPlayId } = useGlobalState();
  const { data } = usePlays();

  const selectedPlayName = useMemo(() => {
    return data?.plays.find((play) => play.id === selectedPlayId)?.name || '';
  }, [data, selectedPlayId]);

  const frameSrc = useMemo(() => {
    const params = new URLSearchParams({ v: 'relation-pattern-left-v1' });
    return `/task2/index.html?${params.toString()}`;
  }, []);

  const syncSelectedPlay = useCallback(() => {
    if (!selectedPlayId) {
      return;
    }

    frameRef.current?.contentWindow?.postMessage(
      {
        type: 'chinavis:play-select',
        playId: selectedPlayId,
        playName: selectedPlayName,
      },
      window.location.origin
    );
  }, [selectedPlayId, selectedPlayName]);

  useEffect(() => {
    syncSelectedPlay();
  }, [syncSelectedPlay]);

  useEffect(() => {
    const timer = window.setTimeout(syncSelectedPlay, 300);
    return () => window.clearTimeout(timer);
  }, [selectedPlayId, selectedPlayName]);

  return (
    <section className="screen2-shell" aria-label="问题二：京剧角色关系网络">
      <iframe
        ref={frameRef}
        className="screen2-frame"
        src={frameSrc}
        title="京剧角色关系网络与剧目谱系"
        onLoad={syncSelectedPlay}
      />
    </section>
  );
};

export default Screen2;
