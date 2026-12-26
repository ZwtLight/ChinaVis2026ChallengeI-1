import { useLayoutEffect, useMemo, useRef } from 'react';
import { useGlobalState } from '../../hooks/useGlobalState';
import { useModule2Network } from '../../hooks/useApi';
import { createPlayLabel, playResolver } from '../../lib/playIdentity';
import { mountNetwork, type NetworkController } from './network.js';
import markup from './network.html?raw';
import styles from './network.css?raw';
import './Screen2.css';

export default function Screen2() {
  const host = useRef<HTMLElement>(null);
  const controller = useRef<NetworkController | null>(null);
  const { selectedPlayId, setSelectedPlayId, catalog, playLabel } = useGlobalState();
  const { data, error } = useModule2Network();
  const plays = catalog.data?.plays;
  const bridge = useMemo(() => {
    if (!data || !plays) return null;
    return {
      local: playResolver(plays, data.plays),
      global: playResolver(data.plays, plays),
      localLabel: createPlayLabel(data.plays),
    };
  }, [data, plays]);

  useLayoutEffect(() => {
    if (!host.current || !data || !bridge) return;
    // Keep the original style cascade isolated without a second browsing context.
    const root = host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = styles;
    const template = document.createElement('template');
    template.innerHTML = markup;
    root.replaceChildren(style, template.content);
    const instance = mountNetwork(root, data, (id, name) => {
      const globalId = bridge.global(id);
      const display = globalId && playLabel(globalId, name);
      return display && display !== name ? display : bridge.localLabel(id, name);
    }, id => {
      const globalId = bridge.global(id);
      if (globalId) setSelectedPlayId(globalId);
    });
    controller.current = instance;
    return () => {
      instance.dispose();
      controller.current = null;
    };
  }, [bridge, data, playLabel, setSelectedPlayId]);

  useLayoutEffect(() => {
    const id = selectedPlayId && bridge?.local(selectedPlayId);
    if (id) controller.current?.select(id);
  }, [bridge, selectedPlayId]);

  return (
    <section ref={host} className="screen2-shell" aria-label="问题二：京剧角色关系网络">
      {error || catalog.error ? <p role="alert">{error || catalog.error}</p> :
        !bridge ? <p role="status">正在加载剧目关系…</p> : null}
    </section>
  );
}
