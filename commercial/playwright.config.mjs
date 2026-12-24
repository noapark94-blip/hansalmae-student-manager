import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./browser-tests',fullyParallel:false,workers:1,timeout:30000,
  use:{baseURL:'http://127.0.0.1:4177',viewport:{width:1440,height:1000},
    launchOptions:{...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']},
    screenshot:'only-on-failure',trace:'retain-on-failure'},
  webServer:{command:'npm run demo',url:'http://127.0.0.1:4177',reuseExistingServer:false,timeout:60000,
    env:{COMMERCIAL_DEMO_EPHEMERAL:'1'}},
});
