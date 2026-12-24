import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';
process.env.COMMERCIAL_LOCAL_DEMO='1';
const root=fileURLToPath(new URL('../',import.meta.url));
const server=await createServer({root,configFile:fileURLToPath(new URL('../vite.config.mjs',import.meta.url)),server:{open:process.argv.includes('--open')}});
await server.listen();server.printUrls();
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await server.close();process.exit(0);});
