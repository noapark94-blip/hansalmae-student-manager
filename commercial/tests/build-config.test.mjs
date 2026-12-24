import {test} from 'node:test';
import assert from 'node:assert/strict';
import config from '../vite.config.mjs';

test('build rejects secret keys before browser bundling and local mode excludes cloud credentials',()=>{
  const names=['COMMERCIAL_SUPABASE_URL','COMMERCIAL_SUPABASE_PUBLISHABLE_KEY','COMMERCIAL_LOCAL_DEMO'];
  const saved=Object.fromEntries(names.map(n=>[n,process.env[n]]));
  try {
    process.env.COMMERCIAL_SUPABASE_URL='https://example.supabase.co';
    process.env.COMMERCIAL_SUPABASE_PUBLISHABLE_KEY='sb_secret_fixture_only';
    assert.throws(()=>config({command:'build',mode:'test'}),/공개 키/);
    process.env.COMMERCIAL_LOCAL_DEMO='1';
    const local=config({command:'serve',mode:'test'});
    assert.equal(local.define.__COMMERCIAL_ENV__,'{}');
    assert.equal(local.define.__LOCAL_DEMO__,'true');
    process.env.COMMERCIAL_SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture';
    const build=config({command:'build',mode:'test'});
    assert.equal(build.define.__LOCAL_DEMO__,'false');
    assert.ok(build.plugins.every(p=>p.name!=='commercial-local-database'));
  } finally {for(const n of names){if(saved[n]===undefined)delete process.env[n];else process.env[n]=saved[n];}}
});
