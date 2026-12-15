import { api } from './client.js';

export const dashboardApi = {
  stats: () => api('/dashboard/stats').then((d) => d.stats),
};
