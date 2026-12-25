# Tarazu in detail

The short version is in the [README](../README.md).

## What you can put in the box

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

## One app for the whole day of the shop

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

## How we'll prove it (pilot plan, no results yet)

30 kiranas in Vile Parle and Andheri East. Weeks 1–4: 15 shops use Tarazu, 15 keep paper. Week 4: compare. Weeks 5–8: the second group switches on, so nobody is left out. Week 10: passbooks go to one NBFC partner.

| Measure | Source |
|---|---|
| Udhaar paid back within 30 days (primary) | the chained khata |
| Median days from udhaar to payment | the chained khata |
| Stock-out days for the top 20 items | closing voice notes |
| Owner's minutes a day on the khata | timed in weeks 1 and 4 |
| Spoken entries saved without correction, per language | logged on every entry |

**Stop rule:** if recovery isn't better in the Tarazu group by week 4, or entry accuracy is under 90% in any language, we pause and fix before the second group starts.

## How Tarazu understands a sentence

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

**Planned next, an AI model for unusual sentences.** The server function is in the repo and wired to the landing page demo, but it is switched off on the live site and the app does not call it yet. To try it, add `GEMINI_API_KEY` (free at aistudio.google.com) or `GROQ_API_KEY` in Vercel → Settings → Environment Variables (or in a local `.env` for `dev_server.py`).
- **When it runs:** only when the rules leave a question.
- **What it does:** it proposes events.
- **What Tarazu checks:** every number must appear in what was said (or be quantity × rate), and its evidence must be the speaker's own words. Anything else is dropped.
- **Who does the maths:** always the same calculator. The screen shows *"AI read · numbers checked"* when it was used.
- **Keys:** stay on the server.

**The sentence tests** (`tests/understand.test.mjs`) cover Hinglish, Hindi, Marathi and English, first person, two customers in one line, returns, discounts, rates, half, full, less, more, old udhaar, and a wrong remainder.

## Under the hood

- **One engine, everywhere**: `web/js/engine.js` holds pure functions with no network calls; the demo, the act panels, Munim ji and the tests all call the same code, so every number on screen is reproducible.
- **A photoreal shop that runs on any laptop**: the kirana is modelled in code (`render/shop.py`) and path-traced offline with Blender Cycles. The browser only draws finished pictures as you scroll, so there is no heavy 3D to compile and an integrated GPU is enough. What makes it look real:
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
- **Page text in 13 languages** (the sentence reader itself knows Hindi, Hinglish, Marathi and English): `web/js/i18n.js` has a per-key English fallback, Urdu right-to-left, and speech in and out following the chosen language.
- **Always today**: `web/js/clock.js` is the only clock. The festival countdown, order advice, khata dates, bank messages, supplier bill and GST dates all follow the real date in India and roll over at midnight. The sample sales figures themselves stay made up.
- **Honest data**: the sample shop (`web/js/shop.js`) is seeded, so it looks the same on every visit, and is labelled as sample data everywhere.

- **The street scene**: the shopfront, truck and people are our own 3D work. `render/street.py` and `render/people.py` sculpt and pose them, with no downloaded models.
