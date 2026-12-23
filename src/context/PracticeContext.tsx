// src/context/PracticeContext.tsx

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type PracticeInstrument =
  | 'piano_88'
  | 'guitar_6'
  | 'guitar_7'
  | 'drop_d'
  | 'bass_4'
  | 'bass_5';

export type PracticeMovementPattern =
  | 'linear_up_down'
  | 'thirds_step_up_down'
  | 'thirds_all_up_then_down'
  | 'broken_chords_up_down';

export type PracticeFingeringSystem =
  | 'all_neck'
  | 'pos_1'
  | 'pos_2'
  | 'pos_3'
  | 'pos_4'
  | 'pos_5'
  | 'pos_6'
  | 'pos_7'
  | 'diag_tl_br'
  | 'diag_tr_bl'
  | 'horiz_1'
  | 'horiz_2'
  | 'set_123'
  | 'set_234'
  | 'set_345'
  | 'set_456'
  | 'set_1234'
  | 'set_2345'
  | 'set_3456'
  | 'set_skip'
  | 'bass_low_pos'
  | 'bass_octaves';

export interface PracticeConfig {
  title: string;
  rootPitchClass: number;
  scaleIntervals: number[];
  scaleName: string;
  instrument: PracticeInstrument;
  octaves?: 1 | 2;
  movementPattern?: PracticeMovementPattern;
  fingeringSystem?: PracticeFingeringSystem;
  bpm?: number;
  atrilMode?: boolean;
  sourceConceptId?: string;
  routineLevelId?: string;
  sourceSectionId?: string;
  sourceTitle?: string;
  practiceGuide?: string;
  melodicTransposition?: 'C' | 'Bb' | 'Eb' | 'F';
}

import type { InstrumentProfile } from './InstrumentContext';
import type { LabSubTab } from '../components/genres/genreTraditionsData';
import type { PathId } from '../types/lab';

export type AppPillar = 'ruta' | 'aprender' | 'practicar' | 'componer';

export interface ReturnToStudyTopic {
  pathId: PathId;
  topicId: string;
  levelId: string;
  title: string;
}

export interface NavigationTarget {
  pillar: AppPillar;
  subTab?: string;
  toolId?: string;
  rootKey?: number;
  bpm?: number;
  instrument?: InstrumentProfile;
  sectionId?: string;
  presetId?: string;
  explorerMode?: 'acorde' | 'escala';
  genreLab?: LabSubTab;
  dropType?: string;
  returnToStudyTopic?: ReturnToStudyTopic;
  nonce?: number;
}

export const PRACTICE_NAVIGATE_EVENT = 'practice:navigate';

interface PracticeContextValue {
  activePracticeConfig: PracticeConfig | null;
  isAtrilMode: boolean;
  navigationTarget: NavigationTarget | null;
  activeReturnToStudyTopic: ReturnToStudyTopic | null;
  navigateToTool: (target: NavigationTarget) => void;
  clearNavigationTarget: () => void;
  clearReturnToStudyTopic: () => void;
  launchPractice: (config: PracticeConfig) => void;
  closeAtrilMode: () => void;
  clearPracticeConfig: () => void;
}

const PracticeContext = createContext<PracticeContextValue | undefined>(undefined);

export interface PracticeProviderProps {
  children: ReactNode;
  onNavigateToPractice?: (config: PracticeConfig) => void;
}

export function PracticeProvider({
  children,
  onNavigateToPractice,
}: PracticeProviderProps) {
  const [activePracticeConfig, setActivePracticeConfig] =
    useState<PracticeConfig | null>(null);
  const [navigationTarget, setNavigationTarget] =
    useState<NavigationTarget | null>(null);
  const [activeReturnToStudyTopic, setActiveReturnToStudyTopic] =
    useState<ReturnToStudyTopic | null>(null);

  const navigateToTool = useCallback((target: NavigationTarget) => {
    if (target.returnToStudyTopic) {
      setActiveReturnToStudyTopic(target.returnToStudyTopic);
    } else if (target.pillar === 'ruta') {
      setActiveReturnToStudyTopic(null);
    }
    setNavigationTarget({
      ...target,
      nonce: target.nonce ?? Date.now(),
    });
  }, []);

  const clearNavigationTarget = useCallback(() => {
    setNavigationTarget(null);
  }, []);

  const clearReturnToStudyTopic = useCallback(() => {
    setActiveReturnToStudyTopic(null);
  }, []);

  const launchPractice = useCallback(
    (config: PracticeConfig) => {
      setActivePracticeConfig(config);
      if (onNavigateToPractice) {
        try {
          onNavigateToPractice(config);
        } catch (err) {
          console.error('[PracticeContext] onNavigateToPractice lanzó un error:', err);
        }
        return;
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent<{ config: PracticeConfig }>(PRACTICE_NAVIGATE_EVENT, {
            detail: { config },
          })
        );
      }
    },
    [onNavigateToPractice]
  );

  const closeAtrilMode = useCallback(() => {
    setActivePracticeConfig((prev) =>
      prev ? { ...prev, atrilMode: false } : prev
    );
  }, []);

  const clearPracticeConfig = useCallback(() => {
    setActivePracticeConfig(null);
  }, []);

  const isAtrilMode = Boolean(activePracticeConfig?.atrilMode);

  const value = useMemo<PracticeContextValue>(
    () => ({
      activePracticeConfig,
      isAtrilMode,
      navigationTarget,
      activeReturnToStudyTopic,
      navigateToTool,
      clearNavigationTarget,
      clearReturnToStudyTopic,
      launchPractice,
      closeAtrilMode,
      clearPracticeConfig,
    }),
    [
      activePracticeConfig,
      isAtrilMode,
      navigationTarget,
      activeReturnToStudyTopic,
      navigateToTool,
      clearNavigationTarget,
      clearReturnToStudyTopic,
      launchPractice,
      closeAtrilMode,
      clearPracticeConfig,
    ]
  );

  return (
    <PracticeContext.Provider value={value}>
      {children}
    </PracticeContext.Provider>
  );
}

export function usePractice(): PracticeContextValue {
  const ctx = useContext(PracticeContext);
  if (!ctx) {
    throw new Error(
      'usePractice() debe usarse dentro de <PracticeProvider>. ' +
        'Envolvé tu árbol de componentes en App.tsx con <PracticeProvider>.'
    );
  }
  return ctx;
}

/**
 * Variante segura de `usePractice()`: devuelve `null` si no hay Provider.
 * Útil en componentes que pueden usarse con o sin PracticeProvider.
 */
export function useOptionalPractice(): PracticeContextValue | null {
  return useContext(PracticeContext) ?? null;
}