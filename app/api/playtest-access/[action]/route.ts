import {env} from 'cloudflare:workers';
import catalog from '../../../../playtest/catalog.json';
import {handlePlaytestAccess} from '../../../../lib/playtest-access.mjs';
export function GET(request:Request){return handlePlaytestAccess(request,env,catalog);}
export function POST(request:Request){return handlePlaytestAccess(request,env,catalog);}
