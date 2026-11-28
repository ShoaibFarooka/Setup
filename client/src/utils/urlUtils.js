import { appConfig } from '@/config/appConfig';

// A file the server serves (an upload's url, '/uploads/avatars/<name>') as a full address on the server; null stays
// null. The client runs on another origin, so a path alone would point at the client.
export const serverFileUrl = (path) => (path ? `${appConfig.apiUrl}${path}` : null);
