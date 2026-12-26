import { createContext, useContext, useState, useMemo, ReactNode } from 'react';

import { usePlays } from './useApi';
import { createPlayLabel } from '../lib/playIdentity';

interface GlobalStateContextType {
  catalog: ReturnType<typeof usePlays>;
  playLabel: ReturnType<typeof createPlayLabel>;
  selectedPlayId: string;
  setSelectedPlayId: (id: string) => void;
  comparePlayId: string | null;
  setComparePlayId: (id: string | null) => void;
  selectedStage: number | null;
  setSelectedStage: (stage: number | null) => void;
  highlightedRole: string | null;
  setHighlightedRole: (role: string | null) => void;
  highlightedTheme: string | null;
  setHighlightedTheme: (theme: string | null) => void;
  highlightedRoleType: string | null;
  setHighlightedRoleType: (roleType: string | null) => void;
  selectedRelationCategory: string;
  setSelectedRelationCategory: (category: string) => void;
  selectedHeatmapY: string;
  setSelectedHeatmapY: (y: string) => void;
}

const GlobalStateContext = createContext<GlobalStateContextType | undefined>(undefined);

export function GlobalStateProvider({ children }: { children: ReactNode }) {
  const catalog = usePlays();
  const playLabel = useMemo(() => createPlayLabel(catalog.data?.plays ?? []), [catalog.data]);
  const [selectedPlayId, setSelectedPlayId] = useState('');
  const [comparePlayId, setComparePlayId] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<number | null>(null);
  const [highlightedRole, setHighlightedRole] = useState<string | null>(null);
  const [highlightedTheme, setHighlightedTheme] = useState<string | null>(null);
  const [highlightedRoleType, setHighlightedRoleType] = useState<string | null>(null);
  const [selectedRelationCategory, setSelectedRelationCategory] = useState('冲突对抗');
  const [selectedHeatmapY, setSelectedHeatmapY] = useState('神异教化');

  return (
    <GlobalStateContext.Provider
      value={{
        catalog, playLabel, selectedPlayId,
        setSelectedPlayId,
        comparePlayId,
        setComparePlayId,
        selectedStage,
        setSelectedStage,
        highlightedRole,
        setHighlightedRole,
        highlightedTheme,
        setHighlightedTheme,
        highlightedRoleType,
        setHighlightedRoleType,
        selectedRelationCategory,
        setSelectedRelationCategory,
        selectedHeatmapY,
        setSelectedHeatmapY,
      }}
    >
      {children}
    </GlobalStateContext.Provider>
  );
}

export function useGlobalState() {
  const context = useContext(GlobalStateContext);
  if (!context) {
    throw new Error('useGlobalState must be used within a GlobalStateProvider');
  }
  return context;
}
