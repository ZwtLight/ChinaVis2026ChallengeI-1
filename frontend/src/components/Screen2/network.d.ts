import type { NetworkData } from '../../hooks/useApi';

export interface NetworkController {
  select(id: string): void;
  dispose(): void;
}

export function mountNetwork(
  root: ShadowRoot,
  data: NetworkData,
  label: (id: string, name: string) => string,
  onSelect: (id: string) => void,
): NetworkController;
