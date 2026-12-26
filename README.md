<div align="center">

<a href="https://tarazu-tan.vercel.app"><img src="docs/hero.svg" width="100%" alt="Tarazu. Ravi takes goods worth 500, pays 200, and 300 goes on the khata: the scale comes level. Har hisaab, barabar."></a>

**The kirana owner says it once. Tarazu writes the khata, counts the delivery and says what to pay.**

### [Open the website](https://tarazu-tan.vercel.app) &nbsp;|&nbsp; [Open the app](https://tarazu-tan.vercel.app/app/index.html)

![live](https://img.shields.io/badge/live-tarazu--tan.vercel.app-e3a51c?style=flat-square&labelColor=0d4a38)
![understands](https://img.shields.io/badge/understands-Hindi_·_Hinglish_·_Marathi_·_English-0d4a38?style=flat-square)
[![tests](https://img.shields.io/badge/tests-123_passing-1e7a4c?style=flat-square&labelColor=0d4a38)](tests)
![install](https://img.shields.io/badge/install-nothing-0d4a38?style=flat-square)

<a href="https://tarazu-tan.vercel.app"><img src="docs/hero.jpg" width="100%" alt="The Tarazu website: a brass scale on a kirana counter, with a box to type or speak a sale"></a>

<sub>Bharat AI Launchpad, SIIF 2027. Track: Retail & Local Markets. Team Mariners.</sub>

</div>

## The problem

A kirana owner runs credit, stock and deliveries from memory, with customers waiting at the counter. Udhaar gets forgotten, short deliveries get paid in full, and "paid" screenshots get trusted.

- Owners spend about **8 hours a week** tracking and chasing credit, and about **half keep no written record** ([Wheeler Institute, London Business School](https://wheelerblog.london.edu/between-trust-and-trade-on-informal-credit-networks-in-india-2/)).
- India has about **1.4 crore** kirana stores ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2272311)).

## Try it in one minute

No sign-up, no install. Each link opens the live app with that step ready.

| Try this | What you will see |
|---|---|
| [Say a whole day in one breath](https://tarazu-tan.vercel.app/app/index.html?ask=aaj%20galle%20mein%20580%20hai%2C%20Ravi%20ne%20500%20ka%20saman%20liya%20200%20diye%2C%20light%20bill%20900%20diya) | One sentence becomes three entries. Nothing is written until you say yes |
| [Count a delivery against the bill](https://tarazu-tan.vercel.app/app/index.html?maal=1) | The bill says ₹5,272. Two packs of sugar are missing, so pay ₹5,190 |
| [Say something unclear: "Ravi 250"](https://tarazu-tan.vercel.app/app/index.html?ask=Ravi%20250) | It asks whether he took goods or paid. It does not guess |
| [Ask what to buy with ₹5,000](https://tarazu-tan.vercel.app/app/index.html?ask=5000%20mein%20kya%20mangaun%3F) | The best whole cases for that money |
| [Close the shop](https://tarazu-tan.vercel.app/app/index.html?ask=dukaan%20band%20karo) | The day's accounts, and how much cash should be in the galla |

<table>
<tr>
<td width="50%"><img src="docs/app.jpg" alt="One spoken sentence turned into three khata entries"><br><b>One breath, three entries, one "Yes"</b></td>
<td width="50%"><img src="docs/delivery.jpg" alt="A delivery counted against the supplier's bill"><br><b>The delivery, counted against the bill</b></td>
</tr>
<tr>
<td><img src="docs/stock.jpg" alt="Stock shown as a likely range with a ready supplier order"><br><b>Stock as a likely range, with the order written</b></td>
<td><img src="docs/street.jpg" alt="Goods being unloaded outside a kirana shop"><br><b>The delivery story on the website</b></td>
</tr>
</table>

## What it does

| Time | Job | How Tarazu helps |
|---|---|---|
| Morning | Delivery | Reads a photo of the bill, takes a spoken count, and shows what is missing and which rates went up |
| Morning | WhatsApp orders | Turns a pasted order into a packing list and a bill |
| All day | Udhaar | Writes spoken entries, does the sum and reads it back |
| All day | "Paid" screenshots | Checks them against the bank's own messages, and refuses the same one twice |
| Evening | Restock | Gives a likely range from past sales and the next festival |
| All day | Questions | Works out price sums ("3 kilo 200 ka, to 6 kilo?"), rates, margins, weekly sales and plain maths, in Hindi, Hinglish and English |
| Night | Closing | Matches the galla to the day and points to the entry behind a gap |
| Month end | GST | Prepares the figures and due dates. It does not file |

Reminders respect the customer: only between 9 AM and 9 PM, at most twice a week, never on a festival, and only when the owner taps send.

## Where the AI is

| Step | What does it |
|---|---|
| Listens | The browser's speech recognition |
| Understands | Our own sentence reader for mixed Hindi, Marathi and English shop talk |
| Sees | Tesseract, for printed bills and screenshots |
| Predicts | 400 simulations of recent sales, given as a range |
| Next | Gemini or Groq for unusual sentences. The server code is in this repo, but it is off on the live site |

**Fixed rules do every sum.** If a name, an amount or the meaning is unclear, Tarazu asks.

```mermaid
flowchart LR
  A["Speak, type, paste<br/>or photograph"] --> B["Sentence reader"]
  B -->|unclear| C["Ask one question"] --> B
  B -->|clear| D["Fixed rules<br/>do the sum"]
  D --> E["Read it back"]
  E -->|"haan"| F["Khata<br/>each entry linked to the last"]
  F --> G["Stock, reminders,<br/>closing, GST"]
```

## How far along it is

This is a **working prototype**. It has not been used by a real shop yet.

- **Accuracy:** 56 of 70 sentences it had never seen were right first time (80%). We wrote those sentences ourselves. [Method and results](docs/understanding.md)
- **Tests:** 123 automated tests cover the sums, bills, payments, GST and the khata chain.
- **Data:** the sample shop's sales, customers and amounts are made up. Dates, festivals and GST deadlines follow the real calendar in India.
- **Languages:** it understands Hindi, Hinglish, Marathi and English. The website text is in 13 languages; we plan to teach the reader the other ten next.
- **Limits:** the khata lives in one browser, with a backup file. There are no accounts or second phone yet. Voice needs Chrome or Edge and internet.
- **Next:** 5 shops with 50 spoken entries each, then a 10-week pilot with 30 kiranas in Vile Parle and Andheri East. [Pilot plan](docs/details.md#how-well-prove-it-pilot-plan-no-results-yet)

## Run it yourself

```bash
git clone https://github.com/Aaru-Jain07/Tarazu.git
cd Tarazu
python3 dev_server.py     # opens http://localhost:8000
npm test                  # needs Node 20 or newer
```

There are no packages to install. To deploy, import the repo on Vercel; `vercel.json` has the settings.

The AI model is optional. Copy `.env.example` to `.env` and add `GEMINI_API_KEY` or `GROQ_API_KEY`, or add them in Vercel's environment variables. Keys stay on the server and never reach the browser.

## What is in the repo

| Folder | What it holds |
|---|---|
| [`web/`](web) | The website |
| [`web/app/`](web/app) | The app, which also works from the home screen |
| [`web/js/`](web/js) | The logic: `brain.js` and `understand.js` read sentences, `maal.js` checks deliveries, `engine.js` forecasts, `dukaan.js` handles bills and GST, `store.js` keeps the khata |
| [`api/`](api) | The optional AI model, run on the server |
| [`tests/`](tests) | The automated tests |
| [`render/`](render) | Python code for the 3D shop, street and people |
| [`docs/`](docs) | [Details](docs/details.md) and [test results](docs/understanding.md) |

Built with plain HTML, CSS and JavaScript, Blender for the pictures, and Vercel for hosting.

## Team Mariners

Aaradhya Jain, Aaditya Kore, Vivan Chheda and Vivaan Bhimani<br>
Dwarkadas J. Sanghvi College of Engineering, Mumbai

## Credits

[Tesseract.js](https://github.com/naptha/tesseract.js) reads bills. The fonts are Rozha One and Hind, under the SIL Open Font License. The 3D scenes are made with [Blender](https://www.blender.org), with scanned surfaces from [Poly Haven](https://polyhaven.com) and rigged people from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) ([details](THIRD_PARTY.md)). Built with help from AI tools (Claude).

<sub>Every shop, customer, phone number and amount in the demo is made up. Tarazu is not affiliated with WhatsApp, Meta, NPCI or any bank.</sub>
