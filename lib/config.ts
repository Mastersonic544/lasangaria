import 'server-only';
export const emulator=()=>!process.env.VERCEL && process.env.FIREBASE_DATABASE_EMULATOR_HOST==='127.0.0.1:9000' && process.env.FIREBASE_PROJECT_ID==='demo-lasangria';
export const adminReady=()=>emulator()||(['FIREBASE_PROJECT_ID','FIREBASE_CLIENT_EMAIL','FIREBASE_PRIVATE_KEY','FIREBASE_DATABASE_URL','ADMIN_CODE_HASH','ADMIN_CREDENTIAL_VERSION','TURNSTILE_SECRET_KEY','NEXT_PUBLIC_TURNSTILE_SITE_KEY','APP_ORIGIN'].every(k=>Boolean(process.env[k]))&&['SESSION_HMAC_KEY','BOOKING_HMAC_KEY','RATE_LIMIT_HMAC_KEY'].every(k=>(process.env[k]?.length??0)>=32) );
export const liveReady=()=>adminReady()&&(emulator()||process.env.PRIVACY_APPROVED==='true');
