import {defineConfig,loadEnv} from 'vite';
import react from '@vitejs/plugin-react';
import {localDatabasePlugin} from './scripts/local-database.mjs';
import {commercialConfig} from './src/config.mjs';

export default defineConfig(({command,mode})=>{
  const env=loadEnv(mode,process.cwd(),'COMMERCIAL_');
  const local=command==='serve' && process.env.COMMERCIAL_LOCAL_DEMO==='1';
  const publicEnv=local?{}:{
    COMMERCIAL_SUPABASE_URL:env.COMMERCIAL_SUPABASE_URL??'',
    COMMERCIAL_SUPABASE_PUBLISHABLE_KEY:env.COMMERCIAL_SUPABASE_PUBLISHABLE_KEY??'',
  };
  // Reject private keys before Vite can embed values in browser bundles.
  if(publicEnv.COMMERCIAL_SUPABASE_URL||publicEnv.COMMERCIAL_SUPABASE_PUBLISHABLE_KEY)commercialConfig(publicEnv);
  return {
    plugins:[react(),...(local?[localDatabasePlugin()]:[])],
    define:{__LOCAL_DEMO__:JSON.stringify(local),__COMMERCIAL_ENV__:JSON.stringify(publicEnv)},
    server:{host:'127.0.0.1',port:4177,strictPort:true},
    preview:{host:'127.0.0.1',port:4178},
    build:{outDir:'dist',sourcemap:false},
  };
});
