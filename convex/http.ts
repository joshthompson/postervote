import { httpRouter } from 'convex/server';
import { download } from './exports';

// HTTP routes, at the deployment's .convex.site address.

const http = httpRouter();

http.route({ path: '/export', method: 'GET', handler: download });

export default http;
