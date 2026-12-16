import {env} from 'cloudflare:workers';
import {handleRoadmap} from '../../../../lib/roadmap.mjs';
export function GET(request:Request){return handleRoadmap(request,env);}
export function POST(request:Request){return handleRoadmap(request,env);}
