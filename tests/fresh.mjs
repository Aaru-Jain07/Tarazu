// Sentences written before the brain had ever seen them. Prints a score; the first score is kept in docs/understanding.md.
import { hear } from '../web/js/brain.js'; import { brief } from './brain.test.mjs'; import { CATALOGUE, CUSTOMERS, SUPPLIERS } from '../web/js/shop.js';
const ctx = { today: '2026-12-24', catalogue: CATALOGUE, suppliers: SUPPLIERS, customers: CUSTOMERS.map(c => c.name), balance: () => 300 };
export const FRESH = [
 ['Joseph took goods worth 750 and paid 300','sale Joseph D\'Souza 750/300'],['Iqbal bhai ko 180 udhaar likh do','sale Iqbal Shaikh 180/0'],['Lakshmi aunty ne pura hisaab chuka diya','sale Lakshmi Iyer 0/300'],
 ['teen kilo cheeni aur ek tel Meena ke khate mein','sale Meena Patil 293/0'],['aaj chai nashte ka 80 kharcha hua','expense Chai and snacks 80'],['dukaan ka kiraya 12000 diya','expense Rent 12000'],['chhotu ko 300 diye','staff 300'],
 ['maida khatam ho gaya','soldout maida'],['cheeni khatam, tel bhi khatam','soldout sugar | soldout oil'],['Patel Oil se 24 tel aaye 3400 ke poora paisa diya','delivery Patel Oil Depot 24oil 3400/3400'],['Mahalaxmi ko 2000 diye','suppay Mahalaxmi FMCG Distributors 2000'],
 ['parso Joseph ne 400 diye the','sale Joseph D\'Souza 0/400 @22'],['Gupta ji 500 udhaar','sale Gupta Ji 500/0'],['Sunita didi ne 350 ka saman liya 100 diye','sale Sunita Didi 350/100'],['B-204 wale ne 150 diye','sale B-204 Wale 0/150'],
 ['Meena ka hisaab batao','ask:balance:Meena'],['how much does Ravi owe','ask:balance:Ravi'],['kisne paise nahi diye','ask:owers'],['kal ki sale kitni thi','ask:sales'],['galle mein kitna hona chahiye','ask:cash'],['kitna tel bacha hai','ask:stock:oil'],['aaj ka kharcha kitna hai','ask:expenses'],
 ['mujhe kal bijli ka bill bharna yaad dilana','remind'],['3 doodh expire ho gaye','spoiled 3milk'],['ghar ke liye 1500 liye','home 1500'],['someone sent 3000 by mistake and wants refund','warn:mistake'],['otp maang raha hai','warn:pin'],['bill 230 hua, 500 diye','change:270'],
 ['1200 received on upi','moneyin 1200 ?from'],['galla 6250','count 6250'],['मीना को 150 उधार','sale Meena Patil 150/0'],['जोसेफ ने 400 दिए, मैदा खत्म','sale Joseph D\'Souza 0/400 | soldout maida'],['आज का खर्च कितना हुआ','ask:expenses'],['इक़बाल का कितना बाकी है','ask:balance:Iqbal'],
 ['Ravi 100 udhaar Meena 200 udhaar Joseph ne 300 diye','sale Ravi Kumar 100/0 | sale Meena Patil 200/0 | sale Joseph D\'Souza 0/300'],['petrol 200, safai 100, Ravi ne 500 diye','expense Transport 200 | expense Cleaning 100 | sale Ravi Kumar 0/500'],['Ravi ne aadha paisa diya 600 ka saman liya tha','sale Ravi Kumar 600/300'],
 ['Meena ne 5 maggi li udhaar','sale Meena Patil 0/0 ?price'],['रवीने 200 दिले','sale Ravi Kumar 0/200'],['साखर संपली','soldout sugar'],['किती विक्री झाली आज','ask:sales'],['Parle Dairy ka kitna dena hai','ask:payable:Parle'],
];
export const FRESH2 = [
 ['Joseph ko do kilo dal aur ek sabun diya udhaar pe','sale Joseph D\'Souza 374/0'],['Iqbal ne kal 700 diye the upi se','sale Iqbal Shaikh 0/700 @23'],['auto ka kiraya 150 diya','expense Transport 150'],['do maida phat gaye','spoiled 2maida'],
 ['Ramesh kaka ne 90 ka liya, baad mein dega','sale Ramesh Kaka 90/0'],['pagaar 4000 diya helper ko','staff 4000'],['Lakshmi ne 500 diye 200 ka saman liya','sale Lakshmi Iyer 200/500'],['subah se 3200 ki bikri hui','daysale 3200'],
 ['Ganesh Traders se 10 cheeni aayi 410 ki, udhaar pe','delivery Shree Ganesh Traders 10sugar 410/0'],['atta aur tel dono khatam','soldout atta | soldout oil'],['sabse zyada udhaar kiska hai','ask:owers'],['is mahine kitna munafa hua','ask:profit'],
 ['Meena paid 250','sale Meena Patil 0/250'],['Ravi ne 1000 ka saman liya aur 400 online diye','sale Ravi Kumar 1000/400'],['raat ko galle mein 5400 bache','count 5400'],['mummy ko ghar 1000 diye','home 1000'],['पानी का बिल 300 दिया','expense Water 300'],
 ['लक्ष्मी ने 250 का सामान लिया उधार','sale Lakshmi Iyer 250/0'],['दूध कितना बचा है','ask:stock:milk'],['aaj kya kya karna hai','ask:todo'],['kaunsa maal kam hai','ask:low'],['Meena ne 60 ka doodh aur 50 ka biscuit liya cash diya','sale Meena Patil 110/110'],
 ['Joseph ne sau rupaye wapas kiye','sale Joseph D\'Souza 0/100'],['600 aaye','moneyin 600 ?from'],['Patel Oil ko 1500 upi kiya','suppay Patel Oil Depot 1500'],['nahi','no'],['qr scan karke paise aayenge bol raha hai','warn:request'],['phone recharge 299','expense Phone and internet 299'],
];
const SET = process.argv[2] === '2' ? FRESH2 : FRESH; let ok = 0; for (const [s, w] of SET) { let g; try { g = brief(hear(s, ctx)); } catch (e) { g = 'ERR ' + e.message; } if (g === w || (w === 'remind' && g.startsWith('remind'))) ok++; else console.log(`✗ ${s}\n    want ${w}\n    got  ${g}`); }
console.log(`fresh: ${ok}/${SET.length}`);
