import {randomBytes,scryptSync} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const demo=process.env.DEMO_ADMIN_CODE;
if(!demo||demo.length>256)throw Error('Set DEMO_ADMIN_CODE in your terminal for local use.');
const salt=randomBytes(24);
const hash=salt.toString('hex')+':'+scryptSync(demo,salt,64).toString('hex');
const vars={FIREBASE_PROJECT_ID:'demo-lasangria',FIREBASE_DATABASE_URL:'https://demo-lasangria-default-rtdb.firebaseio.com',FIREBASE_DATABASE_EMULATOR_HOST:'127.0.0.1:9000',APP_ORIGIN:'http://127.0.0.1:3000',ADMIN_CREDENTIAL_VERSION:'local-v1',ADMIN_CODE_HASH:hash};
for(const key of ['SESSION_HMAC_KEY','BOOKING_HMAC_KEY','RATE_LIMIT_HMAC_KEY'])vars[key]=randomBytes(32).toString('hex');
writeFileSync('.env.local',Object.entries(vars).map(([k,v])=>k+'='+v).join('\n')+'\n',{flag:'wx',mode:0o600});
