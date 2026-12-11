import {randomBytes,scryptSync} from 'node:crypto';
import {readFileSync} from 'node:fs';
const input=readFileSync(0,'utf8').trimEnd();
if(input.length<14||input.length>256)throw Error('Use a strong random passphrase with at least 14 characters.');
const salt=randomBytes(24);
process.stdout.write(salt.toString('hex')+':'+scryptSync(input,salt,64).toString('hex')+'\n');
