import { useEffect, useState } from 'react';
import { advanceToNextWeek, applyWeeklyActions, autoSkipQuietWeeks, prepareWeekMatch } from './engine/calendar';
import { resolveEventChoice } from './engine/events';
import {
  autoResolveCurrentMiniGame,
  resolveMatchDecision,
  resolveMatchMiniGame,
  startActiveMatch,
} from './engine/match';
import { loadFromLocalStorage, saveToLocalStorage } from './engine/save';
import type { CareerState, ScreenId, WeeklyActionId } from './engine/types';
import { Layout } from './components/Layout';
import { NewPlayerScreen } from './components/screens/NewPlayerScreen';
import { HomeHubScreen } from './components/screens/HomeHubScreen';
import { WeekPlannerScreen } from './components/screens/WeekPlannerScreen';
import { MatchScreen } from './components/screens/MatchScreen';
import { InboxScreen } from './components/screens/InboxScreen';
import { RelationshipsScreen } from './components/screens/RelationshipsScreen';
import { ContractTalksScreen } from './components/screens/ContractTalksScreen';
import { LeagueTableScreen } from './components/screens/LeagueTableScreen';
import { CareerHistoryScreen } from './components/screens/CareerHistoryScreen';

export function App() {
  const [savedExists, setSavedExists] = useState<boolean>(() => Boolean(loadFromLocalStorage()));
  const [state, setState] = useState<CareerState | null>(() => loadFromLocalStorage());
  const [showNewPlayer, setShowNewPlayer] = useState<boolean>(() => !loadFromLocalStorage());
  const [screen, setScreen] = useState<ScreenId>('home');
  const [toast, setToast] = useState<string>('');

  // Persist every state change immediately to browser localStorage
  useEffect(() => {
    if (state) {
      saveToLocalStorage(state);
      setSavedExists(true);
    }
  }, [state]);

  // Also ensure autosave triggers on pagehide/beforeunload
  useEffect(() => {
    const flush = () => {
      if (state) saveToLocalStorage(state);
    };
    window.addEventListener('beforeunload', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('beforeunload', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, [state]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3400);
  };

  const commitState = (next: CareerState, msg?: string) => {
    setState(next);
    if (msg) showToast(msg);
  };

  if (!state || showNewPlayer) {
    return (
      <NewPlayerScreen
        hasExistingSave={savedExists && Boolean(state)}
        onResume={() => {
          setShowNewPlayer(false);
          setScreen('home');
        }}
        onCreate={(newState) => {
          commitState(newState, `Career started at age 16!`);
          setShowNewPlayer(false);
          setScreen('home');
        }}
      />
    );
  }

  const handleConfirmWeek = (actions: WeeklyActionId[]) => {
    const next = applyWeeklyActions(state, actions);
    commitState(next, 'Week locked in.');
  };

  const handleAdvanceWeek = () => {
    if (!state.activeMatch && !state.player.injury && state.player.suspensionWeeks === 0 && !state.player.retired) {
      const withMatch = prepareWeekMatch(state);
      if (withMatch.activeMatch) {
        commitState(withMatch, 'Matchday ready — check team selection!');
        setScreen('match');
        return;
      }
    }
    let next = advanceToNextWeek(state);
    // Auto-skip completely quiet uneventful weeks seamlessly
    next = autoSkipQuietWeeks(next, 5);
    commitState(next, `Moved to Season ${next.season}, Week ${next.week}.`);
    setScreen('home');
  };

  const handleSkipQuiet = () => {
    const next = autoSkipQuietWeeks(advanceToNextWeek(state), 10);
    commitState(next, `Advanced to Season ${next.season}, Week ${next.week}.`);
  };

  const handlePrepareMatch = () => {
    const next = prepareWeekMatch(state);
    if (!next.activeMatch) {
      commitState(next, 'No fixture scheduled this week.');
      return;
    }
    commitState(next);
  };

  const handleStartMatch = () => {
    commitState(startActiveMatch(state));
  };

  const handleNavigate = (target: ScreenId) => {
    if (target === 'match' && !state.activeMatch) {
      setState(prepareWeekMatch(state));
    }
    setScreen(target);
  };

  return (
    <>
      <Layout
        state={state}
        activeScreen={screen}
        onNavigate={handleNavigate}
        onNewCareer={() => setShowNewPlayer(true)}
      >
        {screen === 'home' && (
          <HomeHubScreen
            state={state}
            onNavigate={handleNavigate}
            onAdvanceWeek={handleAdvanceWeek}
            onSkipQuiet={handleSkipQuiet}
          />
        )}
        {screen === 'week' && (
          <WeekPlannerScreen
            state={state}
            onConfirmActions={handleConfirmWeek}
            onAdvanceWeek={handleAdvanceWeek}
            onNavigate={handleNavigate}
          />
        )}
        {screen === 'match' && (
          <MatchScreen
            state={state}
            onPrepareMatch={handlePrepareMatch}
            onStartMatch={handleStartMatch}
            onPickDecision={(optId) => commitState(resolveMatchDecision(state, optId))}
            onMiniGameComplete={(ok) => commitState(resolveMatchMiniGame(state, ok, false))}
            onMiniGameAutoResolve={() => commitState(autoResolveCurrentMiniGame(state))}
            onFinishWeek={handleAdvanceWeek}
            onAdvanceWeek={handleAdvanceWeek}
            onNavigate={handleNavigate}
          />
        )}
        {screen === 'inbox' && (
          <InboxScreen
            state={state}
            onResolveEvent={(eventId, choiceId) => {
              const res = resolveEventChoice(state, eventId, choiceId);
              commitState(res.state, res.resultText);
            }}
            onMarkRead={(msgId) => {
              const nextInbox = state.inbox.map((m) => (m.id === msgId ? { ...m, read: true } : m));
              setState({ ...state, inbox: nextInbox });
            }}
          />
        )}
        {screen === 'relationships' && (
          <RelationshipsScreen
            state={state}
            onUpdateState={(next, msg) => commitState(next, msg ?? 'Relationship updated.')}
          />
        )}
        {screen === 'contracts' && (
          <ContractTalksScreen
            state={state}
            onUpdateState={(next, msg) => commitState(next, msg)}
          />
        )}
        {screen === 'table' && <LeagueTableScreen state={state} />}
        {screen === 'history' && (
          <CareerHistoryScreen
            state={state}
            onUpdateState={(next, msg) => commitState(next, msg)}
          />
        )}
      </Layout>

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}

export default App;
