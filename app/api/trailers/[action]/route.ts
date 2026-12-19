import {env,waitUntil} from 'cloudflare:workers';
import {handleTrailers} from '../../../../lib/trailers.mjs';
export function GET(request:Request){return handleTrailers(request,env,waitUntil);}
export function HEAD(request:Request){return handleTrailers(request,env);}
export function POST(request:Request){return handleTrailers(request,env);}
