<div align="center">

<img src="docs/hero.svg" alt="Tarazu: Har hisaab, barabar" width="100%"/>

<img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=600&size=22&duration=2600&pause=700&color=B07A1F&center=true&vCenter=true&width=760&lines=Speak+the+khata+in+13+Indian+languages;Restock+with+a+likely+range%2C+not+a+guess;See+whose+udhaar+is+safe%2C+and+why;A+khata+nobody+can+quietly+change" alt="typing headline"/>

![no install](https://img.shields.io/badge/install-nothing-1e7a4c?style=for-the-badge&labelColor=1e2230)
![languages](https://img.shields.io/badge/Indian_languages-13-e3a51c?style=for-the-badge&labelColor=1e2230)
![tests](https://img.shields.io/badge/engine_tests-17_passing-1e7a4c?style=for-the-badge&labelColor=1e2230)
![3D](https://img.shields.io/badge/3D-raw_WebGL2-b07a1f?style=for-the-badge&labelColor=1e2230)
![audit](https://img.shields.io/badge/khata-SHA--256_chain-c8412b?style=for-the-badge&labelColor=1e2230)

**An AI assistant for kirana shops** · Retail & Local Markets track

</div>

---

## In 60 seconds

India has about **1.4 crore kirana shops** ([DPIIT/ONDC, Jun 2026](https://www.tribuneindia.com/news/business/india-prepares-for-digidukaan-expansion-to-digitise-1-4-crore-kirana-stores/)), and they handle about **91% of grocery sales** ([Redseer via ClickPost](https://www.clickpost.ai/blog/kirana-vs-quick-commerce-india)). Most still run on memory and a paper bahi. Udhaar matters most: in one study only about 12% of a shop's customers bought on credit in a month, but they brought in **over 30% of its revenue** ([London Business School](https://wheelerblog.london.edu/between-trust-and-trade-on-informal-credit-networks-in-india-2/)).

**Tarazu** (तराज़ू, the shop's weighing scale) turns it into one habit: **Bolo, bas.** Speak the khata in your language; Tarazu writes it, checks it, tells you what to restock and whose udhaar is safe, and turns the khata into a passbook a bank can trust.

| | What it does | How |
|---|---|---|
| 🎙 **Bolo khata** | Speak *"Ravi ne dedh sau ka atta liya, udhaar"* and it becomes a khata entry, read back before saving | Rule-based reader for 13 languages: number words (*dedh sau* = 150, *teen sau pachas* = 350), every Indian digit script, udhaar and payment words. Never guesses an amount; asks instead |
| 📦 **Stock, as a range** | *"You'll sell 91 to 108 kg of sugar before the supplier's next visit; order 4 bags to plan, 4 to be safe"* | Weekday rhythm + 400 bootstrap simulations of the last 8 weeks, festival lift (Christmas, Sankranti, Eid, Holi), a buy-more-or-less chooser that explains sell-out vs leftover risk |
| 🤝 **Bharosa score** | Each customer's 0–100 udhaar trust score with every point explained, a safe limit, and a polite reminder in *their* language | Repayment ratio, days to clear, promises kept, tenure, current load. Reminders only 9 AM to 9 PM, max twice a week, 3 days apart, never on festivals, only after the owner taps |
| 🔒 **Pakka khata** | Change one old entry and the khata shows it at once; a **Dukaan passbook** (300–900) a bank or NBFC can read | SHA-256 hash chain (each entry includes the last one's fingerprint), CSV export, passbook shared only when the owner switches it on |
| ❓ **Why this number?** | Tap *why?* next to a stock range, a Bharosa score or the passbook score and see every input and the rule | The same engine values, shown as a worked sum |
| 🤖 **Munim ji** | A robot munim who asks first, then answers *"whose udhaar is pending?"*, *"what should I restock?"* by text or voice | Answers only from the engine's numbers; off-topic questions get "I only talk about this shop" |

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

1. **Open the site.** The intro plays once: the shop's shutter rolls up into the 3D shop, the words land on a dholak beat (tap for sound), and the name is written. Any key or scroll skips it, or use `?ad=1` to replay.
2. **Move your mouse** over the hero: the brass tarazu leans toward the cursor and is tipped by the real balance, *udhaar out* vs *paid back*.
3. **Scroll the four acts**: the camera moves to the phone and bahi, the shelves, the scale and the ledger; each panel shows live engine numbers.
4. **Demo → Bolo khata**: tap an example (Hinglish, Hindi, Marathi, Bengali, number words) or press the mic and speak (Chrome or Edge). Press **Save**: the entry is chained, the customer's score updates and the scale tips.
5. Try **"Ramesh udhaar"**: no amount, so Tarazu asks instead of guessing.
6. **Stock**: pick sugar, drag the order slider, and watch the advice change between sell-out, OK and leftover. *Send order to supplier* opens WhatsApp with the order typed.
7. **Udhaar**: compare Joseph (100, trusted) with Ravi (careful): every point has a reason. Ravi's reminder is held because he was already reminded twice this week.
8. **Pakka khata**: press **Try to change entry #2** and the chain breaks from #2 on; press undo. Look at the passbook score and its four reasons.
9. **Switch the language** (top right) to हिन्दी, தமிழ், اردو (right-to-left), and Munim ji, the labels and the voice follow.

<table><tr>
<td><img src="docs/intro.jpg" alt="Intro over the 3D shop"/></td>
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
npm test                      # 17 engine tests (Node 20+)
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
- **A realistic 3D shop without libraries**: `web/js/scene.js` is a raw WebGL2 renderer that uses 12 realism techniques:
  - procedural noise on every surface;
  - bump-mapped wood, tiles, jute and plaster;
  - roughness maps, including a freshly mopped wet patch on the floor;
  - screen-space ambient occlusion;
  - soft PCF shadows from a 2048 px shadow map;
  - sunlit leaves on the tulsi pot (subsurface light);
  - a planar reflection on the tiled floor;
  - moving caustics under the glass jars;
  - Fresnel rim light;
  - morning sun beams ray-marched through the barred window;
  - bloom on the bulbs;
  - ACES tone mapping with a vignette and dither.

  One *hour* value drives the sun angle, colour, fog and exposure: the intro runs from 6:18 to 8:00 as the shutter lifts. Quality steps down automatically on slow devices, there's a simpler fallback for GPUs without float render targets, and the page still works with WebGL off.
- **Motion**: magnetic buttons, 3D card tilt, cipher-decode headings, wipe-in sections, a sliding tab marker, the pilot timeline drawing itself, and a mini brass scale in the demo that drops a coin or a parcel on each saved entry.
- **Sound without files**: `web/js/audio.js` makes the shutter rattle, the dholak *dha/na* loop and the brass *ting* with WebAudio. The intro starts muted with a *Tap for sound* chip.
- **13 languages**: `web/js/i18n.js` has a per-key English fallback, Urdu right-to-left, and speech in and out following the chosen language.
- **Honest data**: the sample shop (`web/js/shop.js`) is seeded, so it looks the same on every visit, and is labelled as sample data everywhere.

## Honest status

| Working now | Not built yet |
|---|---|
| Voice and typed khata, 13 languages, number words, all digit scripts | Real shop data and a pilot |
| Stock ranges, festival lift, order chooser, supplier WhatsApp draft | Automatic WhatsApp sending (the owner taps send) |
| Bharosa score, safe limit, reminders in 13 languages with contact rules | Reading bill photos |
| Hash-chained khata, tamper demo, CSV export, passbook score | A bank or NBFC partner for the passbook |
| Munim ji answering from the engine | An LLM fallback for unusual sentences (planned behind the rule reader, never for amounts) |

## Files

```
web/index.html       landing, acts, demo, how it works, FAQ
web/css/site.css     light, warm theme
web/js/engine.js     parse · forecast · bharosa · reminders · hash chain · passbook
web/js/shop.js       the sample shop (seeded)
web/js/scene.js      3D shop + tarazu (raw WebGL2)
web/js/demo.js       the four demo tabs
web/js/munim.js      Munim ji assistant
web/js/audio.js      generated sound
web/js/i18n.js       13 languages
web/js/motion.js     magnetic buttons, tilt, decode headings, why-popovers
tests/               node --test engine tests
dev_server.py        zero-install local server
```

<sub>Sample data only: every shop, customer, phone number and amount is made up. Not affiliated with WhatsApp, Meta, NPCI or any bank.</sub>
