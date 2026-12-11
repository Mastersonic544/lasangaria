import {describe,it,expect} from 'vitest';
import {contact,interval,overlaps,day} from '../lib/booking';
describe('booking rules',()=>{
 it('normalizes local and international numbers',()=>{expect(contact.parse({name:'Personne Fictive',phone:'20 000 000'}).phone).toBe('+21620000000');expect(contact.parse({name:'Exemple',phone:'0044 7700 900000'}).phone).toBe('+447700900000');expect(contact.safeParse({name:'Exemple',phone:'abc'}).success).toBe(false);});
 it('rejects impossible dates, absent rollover and durations above 24h',()=>{expect(interval({date:'2027-02-30',start:'22:00',end:'03:00',nextDay:true})).toBeNull();expect(interval({date:'2027-02-28',start:'22:00',end:'03:00',nextDay:false})).toBeNull();expect(interval({date:'2027-02-28',start:'10:00',end:'11:00',nextDay:true})).toBeNull();});
 it('converts Tunis overnight into UTC across a month boundary',()=>{expect(interval({date:'2027-01-31',start:'22:00',end:'03:00',nextDay:true})).toEqual({startAt:Date.parse('2027-01-31T21:00Z'),endAt:Date.parse('2027-02-01T02:00Z')});expect(day('2027-02-01').weekday).toBe(1);});
 it('allows touching boundaries, rejects actual overlap',()=>{expect(overlaps({startAt:0,endAt:10},{startAt:10,endAt:20})).toBe(false);expect(overlaps({startAt:0,endAt:10},{startAt:9,endAt:20})).toBe(true);});
});
