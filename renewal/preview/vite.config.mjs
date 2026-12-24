import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('./',import.meta.url));
export default defineConfig({root,publicDir:'../../public',plugins:[react(),{name:'renewal-isolated-preview',enforce:'pre',resolveId(source,importer){if(source==='./supabase'&&importer?.includes('/app/'))return root+'client.ts';}}],resolve:{alias:{'next/dynamic':root+'dynamic.tsx','next/image':root+'image.tsx'}},define:{'process.env.NEXT_PUBLIC_SUPABASE_URL':'undefined','process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY':'undefined','process.env.NEXT_PUBLIC_RENEWAL_PROJECT_REF':'undefined','process.env.VERCEL_GIT_COMMIT_SHA':'"renewal-review"'},build:{outDir:'../../dist',emptyOutDir:true},server:{host:'0.0.0.0'}});
