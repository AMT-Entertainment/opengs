export type GameSlug = 'minecraft-java' | 'minecraft-bedrock' | 'terraria' | 'custom';

export type ViewState = 'dashboard' | 'wizard' | 'server';

export type ServerStatus = 'running' | 'starting' | 'stopped' | 'crashed' | 'unknown';

export type LoaderType = 'vanilla' | 'fabric' | 'forge' | 'neoforge' | 'quilt' | 'paper';

export type LoaderSlug = LoaderType | '';

export interface Version {
  id: string;
  display: string;
  version_type: 'release' | 'snapshot' | 'beta' | 'alpha';
  released: string;
  recommended: boolean;
  loader_compat: string[];
  download_size?: number;
}

export interface LoaderInfo {
  id: string;
  name: string;
  description: string;
  available: boolean;
}

export interface CreateServerConfig {
  name: string;
  game_slug: GameSlug;
  version: string;
  loader?: string;
  loader_version?: string;
  ram_mb: number;
  port: number;
  invite_message?: string;
  properties?: Record<string, string>;
}

export interface ServerSummary {
  id: string;
  name: string;
  game_slug: GameSlug;
  version: string;
  loader?: string;
  status: ServerStatus;
  address?: string;
  port?: number;
  player_count?: number;
  created_at: string;
}

export interface ServerDetail extends ServerSummary {
  loader_version?: string;
  ram_mb: number;
  port: number;
  server_dir: string;
  tunnel_type?: string;
  tunnel_config?: string;
  custom_domain?: string;
  invite_message?: string;
  auto_backup: boolean;
  backup_interval: number;
  updated_at: string;
  network_status: NetworkStatus;
  resource_usage: ResourceUsage;
}

export interface NetworkStatus {
  method: string;
  address?: string;
  port?: number;
  upnp_status?: string;
  playit_status?: string;
  external_ip?: string;
}

export interface ResourceUsage {
  cpu_percent: number;
  memory_mb: number;
  memory_total_mb: number;
  disk_mb: number;
}

export interface Backup {
  id: string;
  server_id: string;
  path: string;
  size_bytes: number;
  created_at: string;
}

export interface ModInfo {
  name: string;
  version: string;
  filename: string;
  size_bytes: number;
  loader?: string;
}

export interface ModrinthResult {
  project_id: string;
  title: string;
  description: string;
  downloads: number;
  icon_url?: string;
  versions: string[];
}
