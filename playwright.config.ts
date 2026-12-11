import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'tests',testMatch:'*.spec.ts',fullyParallel:false,workers:1,timeout:45000,use:{baseURL:'http://127.0.0.1:3000',timezoneId:'America/Los_Angeles',launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE??'/usr/bin/chromium',args:['--no-sandbox']},trace:'retain-on-failure'}});
