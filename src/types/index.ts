export type GameSlug =
  | 'minecraft'
  | 'valheim'
  | 'terraria'
  | 'satisfactory'
  | 'palworld'
  | 'enshrouded';

export type ViewState = 'dashboard' | 'wizard' | 'server';

export type LoaderType = 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt' | 'paper';

export interface Version {
  id: string;
  name: string;
  type: 'release' | 'snapshot' | 'beta' | 'alpha';
  recommended: boolean;
}

export interface LoaderInfo {
  type: LoaderType;
  label: string;
  description: string;
  available: boolean;
}

export interface CreateServerConfig {
  game: GameSlug;
  version: string;
  loader: LoaderType;
  name: string;
  ram_mb: number;
  java_path?: string;
  jvm_args?: string;
  server_properties?: Record<string, string>;
  network_method: string;
  playit_token?: string;
  custom_domain?: string;
  upnp_enabled: boolean;
}

export interface ServerSummary {
  id: string;
  name: string;
  game: GameSlug;
  version: string;
  loader: LoaderType;
  status: ServerStatus;
  players_online: number;
  players_max: number;
  address?: string;
  port?: number;
  created_at: string;
}

export interface ServerDetail extends ServerSummary {
  ram_mb: number;
  java_path: string;
  jvm_args: string;
  server_properties: Record<string, string>;
  uptime_seconds: number;
  resource_usage: ResourceUsage;
  network_status: NetworkStatus;
  backups: Backup[];
  mods: ModInfo[];
  auto_backup: boolean;
  backup_schedule: string;
}

export type ServerStatus = 'running' | 'starting' | 'stopped' | 'crashed';

export interface ResourceUsage {
  cpu_percent: number;
  memory_mb: number;
  memory_total_mb: number;
  disk_mb: number;
}

export interface NetworkStatus {
  method: string;
  address?: string;
  port?: number;
  upnp_status?: string;
  playit_status?: string;
  external_ip?: string;
}

export interface Backup {
  id: string;
  name: string;
  size_bytes: number;
  created_at: string;
  type: 'manual' | 'scheduled';
}

export interface ModInfo {
  name: string;
  version: string;
  enabled: boolean;
  filename: string;
  size_bytes: number;
}

export interface ModrinthResult {
  project_id: string;
  title: string;
  description: string;
  versions: string[];
  icon_url?: string;
  downloads: number;
  client_side: string;
  server_side: string;
}

export interface AppState {
  view: ViewState;
  selectedServerId: string | null;
  servers: ServerSummary[];
  serversLoading: boolean;
  serversError: string | null;
}

export type AppAction =
  | { type: 'SET_VIEW'; view: ViewState }
  | { type: 'SELECT_SERVER'; serverId: string }
  | { type: 'SET_SERVERS'; servers: ServerSummary[] }
  | { type: 'SET_SERVERS_LOADING'; loading: boolean }
  | { type: 'SET_SERVERS_ERROR'; error: string | null }
  | { type: 'UPDATE_SERVER_STATUS'; serverId: string; status: ServerStatus; players_online?: number };
