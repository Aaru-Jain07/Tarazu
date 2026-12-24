<div align="center">

<img src="docs/hero.svg" alt="Tarazu: Har hisaab, barabar" width="100%"/>

<img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=600&size=22&duration=2600&pause=700&color=B07A1F&center=true&vCenter=true&width=760&lines=Speak+the+khata+in+13+Indian+languages;Restock+with+a+likely+range%2C+not+a+guess;See+whose+udhaar+is+safe%2C+and+why;A+khata+nobody+can+quietly+change" alt="typing headline"/>

![no install](https://img.shields.io/badge/install-nothing-1e7a4c?style=for-the-badge&labelColor=1e2230)
![languages](https://img.shields.io/badge/Indian_languages-13-e3a51c?style=for-the-badge&labelColor=1e2230)
![tests](https://img.shields.io/badge/tests-117_passing-1e7a4c?style=for-the-badge&labelColor=1e2230)
![3D](https://img.shields.io/badge/3D-path_traced-b07a1f?style=for-the-badge&labelColor=1e2230)
![audit](https://img.shields.io/badge/khata-SHA--256_chain-c8412b?style=for-the-badge&labelColor=1e2230)

**An AI assistant for kirana shops** · Retail & Local Markets track

</div>

---

## In 60 seconds

India has about **1.4 crore kirana shops** ([DPIIT/ONDC, Jun 2026](https://www.tribuneindia.com/news/business/india-prepares-for-digidukaan-expansion-to-digitise-1-4-crore-kirana-stores/)), and they handle about **91% of grocery sales** ([Redseer via ClickPost](https://www.clickpost.ai/blog/kirana-vs-quick-commerce-india)). Most still run on memory and a paper bahi. Udhaar matters most: in one study only about 12% of a shop's customers bought on credit in a month, but they brought in **over 30% of its revenue** ([London Business School](https://wheelerblog.london.edu/between-trust-and-trade-on-informal-credit-networks-in-india-2/)).

**Tarazu** (तराज़ू, the shop's weighing scale) turns it into one habit: **Bolo, bas.** Speak the khata in your language; Tarazu writes it, checks it, tells you what to restock and whose udhaar is safe, and turns the khata into a passbook a bank can trust.

| | What it does | How |
|---|---|---|
| 🎙 **Bolo khata** | Speak it the way people talk: *"maine 100 liya aur sirf 50 diya"*, *"Ravi ne 500 ka liya, 100 ka wapas kiya, aadhe paise diye"*. Tarazu works out who took, who paid and what changed, shows the sum step by step, and reads it back before saving | A sentence reader (see below) plus a calculator. It never guesses: a missing amount or name becomes a question |
| 📦 **Stock, as a range** | *"You'll sell 91 to 108 kg of sugar before the supplier's next visit; order 4 bags to plan, 4 to be safe"* | Weekday rhythm + 400 bootstrap simulations of the last 8 weeks, festival lift (Christmas, Sankranti, Eid, Holi), a buy-more-or-less chooser that explains sell-out vs leftover risk |
| 🤝 **Bharosa score** | Each customer's 0–100 udhaar trust score with every point explained, a safe limit, and a polite reminder in *their* language | Repayment ratio, days to clear, promises kept, tenure, current load. Reminders only 9 AM to 9 PM, max twice a week, 3 days apart, never on festivals, only after the owner taps |
| 🔒 **Pakka khata** | Change one old entry and the khata shows it at once; a **Dukaan passbook** (300–900) a bank or NBFC can read | SHA-256 hash chain (each entry includes the last one's fingerprint), CSV export, passbook shared only when the owner switches it on |
| ❓ **Why this number?** | Tap *why?* next to a stock range, a Bharosa score or the passbook score and see every input and the rule | The same engine values, shown as a worked sum |
| 🤖 **Munim ji** | A robot munim who asks first, then answers *"whose udhaar is pending?"*, *"what should I restock?"* by text or voice | Answers only from the engine's numbers; off-topic questions get "I only talk about this shop" |

## 🗣 How Tarazu understands a sentence

1. **Split** the line into parts at *aur, lekin, phir, and, आणि, અને, এবং…*, and after a verb when a new amount follows (*"100 ka liya 50 diye"*). *"aur liya"* is read as "took more".
2. **Who:** a name (*Ravi ne*, *रमेश ने*, *मीना ताईने*), *maine/मैंने* (the speaker), or *usne/वो* (the last person). The shopkeeper's view works too: *"maine Ravi ko 300 ka saman diya"* means Ravi took goods; *"maine Ravi se 500 liye"* means Ravi paid.
3. **What:**
   - took goods (*liya, kharida, le gaya, घेतले, took*);
   - paid (*diya, jama, chukaya, दिले, paid*);
   - returned (*wapas kiya*);
   - discount (*chhoot, discount*);
   - a statement of the old balance (*"450 baaki tha"*);
   - a check of the remainder (*"baaki 200 udhaar"*).
4. **How much:**
   - numbers in digits in any script, or in words (Hindi 1–99, *sau, hazaar, lakh, dedh, dhai, saadhe, paune*);
   - quantity × rate (*"2 kilo 46 rupaye kilo"*, *"14 ka ek"*), or the price list, which knows a 5 kg atta bag is ₹53 a kilo;
   - relative amounts (*aadha, poora, 50 kam, 200 zyada, 1000 me se 600, kuch nahi diya*);
   - old balances (*pichla udhaar, pura hisaab chukta*).
5. **Calculate:** the bill is goods taken minus returns and discounts. Udhaar added is the bill minus what was paid. Extra money goes to the old udhaar. A remainder the person states is checked against the sum, and a mismatch becomes a question.

**Optional AI reader for unusual sentences:** add `GEMINI_API_KEY` (free at aistudio.google.com) or `GROQ_API_KEY` in Vercel → Settings → Environment Variables (or in a local `.env` for `dev_server.py`).
- **When it runs:** only when the rules leave a question.
- **What it does:** it proposes events.
- **What Tarazu checks:** every number must appear in what was said (or be quantity × rate), and its evidence must be the speaker's own words. Anything else is dropped.
- **Who does the maths:** always the same calculator. The screen shows *"AI read · numbers checked"* when it was used.
- **Keys:** stay on the server.

**38 sentence tests** (`tests/understand.test.mjs`) cover Hinglish, Hindi, Marathi and English, first person, two customers in one line, returns, discounts, rates, half, full, less, more, old udhaar, and a wrong remainder.

## 📱 The app

**[`/app`](web/app/)** is a working khata, not a mock-up. It keeps what you tell it in the browser, works without internet after the first visit, and can be put on the home screen.

<img src="docs/app.jpg" width="100%" alt="The Tarazu app reading back three entries from one sentence">

**One box takes everything.** Say it, type it, paste it, or photograph it:

| Put in the box | What happens |
|---|---|
| *aaj galle mein 580 hai, Ravi ne 500 ka saman liya 200 diye, maida khatam, light bill 900 diya, chhotu ko 500 advance* | Five separate entries on one slip, each with its amount. One "haan" writes them all |
| *Ravi ka kitna baaki hai?* | The answer, worked out from the entries, with how it knows |
| A pasted WhatsApp order | A packing list with prices, a stock check, the udhaar entry and the bill to send back |
| A pasted bank SMS | A payment on the right khata. The same one twice is refused |
| A payment screenshot | Checked against the bank messages before you hand over goods |
| A photo of the supplier's bill | Every line read and the total checked. Then say what you counted (*"atta 8, cheeni 18"*): it shows what is missing, any rate that went up since the last bill, what to really pay, and a polite message for the supplier |
| *5000 mein kya mangaun?* | The best whole cases for that money, from likely sales in 10 days. Nothing that would just sit |
| *maida 40 par 4 free, loon?* | The real discount, how many days the lot takes to sell, and take it or skip it |
| *dukaan band karo* | The day's accounts, and how much cash should be in the galla |
| *usne galti se 5000 bheja, wapas maang raha hai* | A plain stop, and what to do instead |

- **It asks, it doesn't guess.** Which Ravi, took it or paid it, on the khata or paid.
- **Hands full?** One tap and it keeps listening: it writes the slip, says it aloud, and waits for "haan". "Ruko" stops it. It uses the browser's own speech, so Chrome and internet are needed.
- **Aaj dhyaan do.** The day's list has rupees beside each line, and estimates are marked as estimates.
- **Nothing is erased.** A mistake is taken back by another entry, and each entry carries the fingerprint of the one before, so a changed khata shows.
- **Your own shop.** Start with your name and opening cash, add items, take a backup file, export for the accountant.
- Replies in Hinglish, Hindi and English.

How well it understands, with the first scores on sentences it had never seen (81% and 79%): [docs/understanding.md](docs/understanding.md).

**Not there yet:** no real shop uses it, there is no second phone or server copy, photo reading needs internet the first time, and stock is an estimate because nobody tells an app about every packet sold.

## 🌅 One app for the whole day of the shop

| When | What Tarazu does | Try it in the demo |
|---|---|---|
| Morning | **WhatsApp and voice-note orders** become a packing list and a bill: items matched to the shop's list, "2 kilo cheeni" priced per pack, stock checked, khata/cash/UPI picked up from the message, and a reply ready to send. | *Orders* tab |
| Morning | **Supplier's bill → stock**: a photo of the wholesaler's bill is read (Tesseract.js, in the browser), every line matched, HSN codes skipped, the total checked against the lines, and the margin on each item shown before it goes into stock. | *Supplier bill* tab |
| Morning | **Supplier orders**: the restock choices, grouped by who supplies them, written in each supplier's language, opened in WhatsApp. | *Stock* tab |
| All day | **Bolo khata**: say the entry, Tarazu does the maths. | *Bolo khata* tab |
| All day | **"Paisa aaya?"**: a payment screenshot is checked against the bank's own "money received" messages. Catches edited amounts, old screenshots shown again, fake-payment apps, pending payments, "accept my request" (a collect request that takes money out) and "enter your PIN to receive". | *Paisa aaya?* tab |
| Night | **Galla closing**: say what's in the drawer ("galle mein chaar hazaar do sau nabbe hai") or count the notes; Tarazu works out what should be there and points to the entry behind any gap. The close is chained into the khata. | *Galla closing* tab |
| Month end | **GST**: every bill carries its GST (tax invoice, bill of supply for composition shops, or a cash memo), and the month's figures are ready: composition tax at 1% of taxable sales with the CMP-08 and GSTR-4 dates, or GST collected minus GST on purchases with the GSTR-1 and GSTR-3B dates. It prepares the figures; it does not file. | *Pakka khata* tab |

GST rates are the GST 2.0 slabs in force since 22 September 2025 (most packaged groceries 5%, milk, salt and loose gud 0%, cold drinks 40%). The engines for all of this are pure functions in `web/js/dukaan.js` with their own tests in `tests/dukaan.test.mjs`.

## 🧪 How we'll prove it (pilot plan, no results yet)

30 kiranas in Vile Parle and Andheri East. Weeks 1–4: 15 shops use Tarazu, 15 keep paper. Week 4: compare. Weeks 5–8: the second group switches on, so nobody is left out. Week 10: passbooks go to one NBFC partner.

| Measure | Source |
|---|---|
| Udhaar paid back within 30 days (primary) | the chained khata |
| Median days from udhaar to payment | the chained khata |
| Stock-out days for the top 20 items | closing voice notes |
| Owner's minutes a day on the khata | timed in weeks 1 and 4 |
| Spoken entries saved without correction, per language | logged on every entry |

**Stop rule:** if recovery isn't better in the Tarazu group by week 4, or entry accuracy is under 90% in any language, we pause and fix before the second group starts.

<img src="docs/pilot.jpg" alt="Pilot plan section"/>

## 🧑‍⚖️ Judge's 5-minute tour

1. **Open the site.** The intro plays once: the shop's shutter rolls up into the shop, the words land on a dholak beat (tap for sound), and the name is written. Any key or scroll skips it, or use `?ad=1` to replay.
2. **Move your mouse** over the hero: the brass tarazu leans toward the cursor and is tipped by the real balance, *udhaar out* vs *paid back*.
3. **Scroll the four acts**: the camera moves to the phone and bahi, the shelves, the scale and the ledger; each panel shows live engine numbers.
4. **Demo → Bolo khata**: tap an example, or speak (Chrome or Edge): *"maine 100 ka liya aur sirf 50 diya"*. Tarazu shows 100 − 50 = +₹50 and asks whose khata. Pick Ravi to see ₹2,400 → ₹2,450, then **Save**: two entries are chained, his score updates and the scale tips.
5. Try **"Iqbal ne 1200 ka liya, 1000 diye, baaki 300 udhaar"**: the stated remainder doesn't match the sum, so Tarazu asks which is right.
6. **Stock**: pick sugar, drag the order slider, and watch the advice change between sell-out, OK and leftover. *Send order to supplier* opens WhatsApp with the order typed.
7. **Udhaar**: compare Joseph (100, trusted) with Ravi (careful): every point has a reason. Ravi's reminder is held because he was already reminded twice this week.
8. **Pakka khata**: press **Try to change entry #2** and the chain breaks from #2 on; press undo. Look at the passbook score and its four reasons.
9. **Switch the language** (top right) to हिन्दी, தமிழ், اردو (right-to-left), and Munim ji, the labels and the voice follow.

<table><tr>
<td><img src="docs/intro.jpg" alt="Intro over the shop"/></td>
<td><img src="docs/hero.jpg" alt="Hero with the brass tarazu"/></td>
</tr><tr>
<td><img src="docs/bolo.jpg" alt="Bolo khata"/></td>
<td><img src="docs/stock.jpg" alt="Stock as a range"/></td>
</tr><tr>
<td><img src="docs/udhaar.jpg" alt="Bharosa score"/></td>
<td><img src="docs/pakka.jpg" alt="Tamper caught"/></td>
</tr></table>

## Run it

```bash
python dev_server.py          # opens http://localhost:8000, nothing to install
npm test                      # 106 tests: engine, sentence reader, orders, payments, galla, GST, bills (Node 20+)
```

Deploy: import the repo on Vercel; `vercel.json` serves `web/` as a static site. No keys and no backend needed.

## How it fits together

```mermaid
flowchart LR
  V["🎙 Voice (Web Speech API, 13 languages)"] --> P
  T["⌨ Typed line"] --> P
  P["parseEntry<br/>number words · scripts · udhaar/payment words"] -->|read back, confirm| L["Pakka khata<br/>SHA-256 hash chain"]
  P -->|missing amount| Q["Ask one question"]
  L --> B["Bharosa score<br/>per customer, with reasons"]
  L --> PB["Dukaan passbook<br/>300–900, consented"]
  S["Last 8 weeks of sales"] --> F["forecastRange<br/>weekday rhythm · 400 sims · festival lift"]
  F --> O["Order chooser<br/>lean · plan · safe"]
  B --> R["Reminder gate<br/>9–9 · 2/week · 3 days apart"] --> W["WhatsApp (owner taps send)"]
  O --> W2["Supplier order on WhatsApp"]
  B & F & L --> M["🤖 Munim ji"]
```

## Under the hood

- **One engine, everywhere**: `web/js/engine.js` holds pure functions with no network calls; the demo, the act panels, Munim ji and the tests all call the same code, so every number on screen is reproducible.
- **A photoreal shop that runs on any laptop**: the kirana is modelled in code (`render/shop.py`) and path-traced offline with Blender Cycles. the browser only draws finished pictures as you scroll, so there is no heavy 3D to compile and an integrated GPU is enough. What makes it look real:
  - procedural noise in every material, so no two planks match;
  - bump-mapped wood, plaster, jute and hammered brass;
  - roughness that varies across the brass and the polished counter;
  - ambient occlusion, soft sun shadows and bounced light from path tracing;
  - subsurface light in the marigolds, leaves and sweets;
  - real reflections in the brass and the glass jars, with Fresnel edges;
  - bloom on the brightest highlights, depth of field, and ACES 2.0 tone mapping.

  Two of our usual twelve techniques are left out here: volumetric fog and caustics made each frame several times slower to render.
- **A tarazu that really weighs**: the beam, pans, packets and coins are separate ray-traced parts moved live by `web/js/film.js`. The beam is a damped spring that settles where goods and money balance, each pan swings from its own hook, and whatever lands knocks the beam. The sentence you type in the hero goes through the real reader and onto the scale. When the customer pays in full, the beam comes level: *har hisaab, barabar*.
- **Signs, not cards**: the page is the shop's painted wall, the four story panels are hand-painted enamel boards with the Hindi word on them, and the shop writes on white paper. Fonts are self-hosted (Rozha One, Hind; SIL Open Font License).
- **Sound without files**: `web/js/audio.js` makes the shutter rattle, the dholak *dha/na* loop and the brass *ting* with WebAudio. The intro starts muted with a *Tap for sound* chip.
- **13 languages**: `web/js/i18n.js` has a per-key English fallback, Urdu right-to-left, and speech in and out following the chosen language.
- **Always today**: `web/js/clock.js` is the only clock. The festival countdown, order advice, khata dates, bank messages, supplier bill and GST dates all follow the real date in India and roll over at midnight. The sample sales figures themselves stay made up.
- **Honest data**: the sample shop (`web/js/shop.js`) is seeded, so it looks the same on every visit, and is labelled as sample data everywhere.

## Honest status

| Working now | Not built yet |
|---|---|
| Voice and typed khata, 13 languages, number words, all digit scripts | Real shop data and a pilot |
| Stock ranges, festival lift, order chooser, supplier WhatsApp draft | Automatic WhatsApp sending (the owner taps send) |
| Bharosa score, safe limit, reminders in 13 languages with contact rules | Reading bill photos |
| Hash-chained khata, tamper demo, CSV export, passbook score | A bank or NBFC partner for the passbook |
| Sentence reader with step-by-step maths; orders, payment check, galla, GST and bill reader; 106 tests | |
| Optional AI reader, numbers checked (needs a free key) | |
| Munim ji answering from the engine | |

## Files

```
web/index.html       landing, acts, demo, how it works, FAQ
web/css/site.css     light, warm theme
web/js/understand.js the sentence reader + calculator (+ checks on AI output)
web/js/engine.js     forecast · bharosa · reminders · hash chain · passbook
api/understand.js    optional AI reader (Vercel function, keys server-side)
web/js/shop.js       the sample shop (seeded)
web/js/film.js       scroll film + live tarazu
web/film/            path-traced pictures of the shop
render/              the 3D shop source (Blender Python) and picture packer
web/js/demo.js       the four demo tabs
web/js/munim.js      Munim ji assistant
web/js/audio.js      generated sound
web/js/i18n.js       13 languages
web/js/motion.js     magnetic buttons, tilt, decode headings, why-popovers
tests/               engine + 38 sentence tests
dev_server.py        zero-install local server
```

<sub>Sample data only: every shop, customer, phone number and amount is made up. Not affiliated with WhatsApp, Meta, NPCI or any bank.</sub>

The street, the truck and the people are our own 3D work: `render/street.py` and `render/people.py` sculpt and pose them, with no downloaded models.
