import React, { useReducer, useEffect, useCallback } from 'react';
import { listen, UnlistenFn } from '@tauri-apps/api/event';
import type { AppState, AppAction, ServerStatus } from './types';
import { ToastProvider } from './components/ui/Toast';
import Dashboard from './components/Dashboard';
import CreateWizard from './components/CreateWizard';
import ServerDetail from './components/ServerDetail';

const initialState: AppState = {
  view: 'dashboard',
  selectedServerId: null,
  servers: [],
  serversLoading: true,
  serversError: null,
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_VIEW':
      return { ...state, view: action.view };
    case 'SELECT_SERVER':
      return { ...state, selectedServerId: action.serverId, view: 'server' };
    case 'SET_SERVERS':
      return { ...state, servers: action.servers, serversLoading: false, serversError: null };
    case 'SET_SERVERS_LOADING':
      return { ...state, serversLoading: action.loading };
    case 'SET_SERVERS_ERROR':
      return { ...state, serversError: action.error, serversLoading: false };
    case 'UPDATE_SERVER_STATUS': {
      const servers = state.servers.map((s) =>
        s.id === action.serverId
          ? { ...s, status: action.status, players_online: action.players_online ?? s.players_online }
          : s
      );
      return { ...state, servers };
    }
    default:
      return state;
  }
}

function App() {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    let unlisten: UnlistenFn | undefined;
    (async () => {
      unlisten = await listen<{ server_id: string; status: ServerStatus; players_online?: number }>(
        'server_status',
        (event) => {
          dispatch({
            type: 'UPDATE_SERVER_STATUS',
            serverId: event.payload.server_id,
            status: event.payload.status,
            players_online: event.payload.players_online,
          });
        }
      );
    })();
    return () => {
      if (unlisten) unlisten();
    };
  }, []);

  const goToDashboard = useCallback(() => {
    dispatch({ type: 'SET_VIEW', view: 'dashboard' });
    dispatch({ type: 'SELECT_SERVER', serverId: '' });
  }, []);

  const goToWizard = useCallback(() => {
    dispatch({ type: 'SET_VIEW', view: 'wizard' });
  }, []);

  const selectServer = useCallback((serverId: string) => {
    dispatch({ type: 'SELECT_SERVER', serverId });
  }, []);

  return (
    <ToastProvider>
      {state.view === 'dashboard' && (
        <Dashboard
          servers={state.servers}
          loading={state.serversLoading}
          error={state.serversError}
          onSelectServer={selectServer}
          onCreateServer={goToWizard}
          dispatch={dispatch}
        />
      )}
      {state.view === 'wizard' && <CreateWizard onComplete={goToDashboard} onCancel={goToDashboard} dispatch={dispatch} />}
      {state.view === 'server' && state.selectedServerId && (
        <ServerDetail serverId={state.selectedServerId} onBack={goToDashboard} />
      )}
    </ToastProvider>
  );
}

export default App;
