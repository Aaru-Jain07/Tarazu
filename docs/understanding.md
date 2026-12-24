# How Tarazu understands, and how well

`web/js/brain.js` cuts one breath into separate events and decides what each one is. `web/js/understand.js` does the sums for one customer. Both are plain rules, so the same sentence always gives the same answer, and it works offline.

1. **Cut.** At commas and pauses. Speech has none, so it also cuts where a finished event is followed by a new person, item, expense or the galla.
2. **Name.** People are found by sound, across Roman and Devanagari letters. "302 wale" and "Pinky ki mummy" become names before any number is read, so 302 is never taken for money.
3. **Sort.** Khata line, delivery, supplier payment, expense, helper, home, sold out, spoiled, cash count, reminder, question or a known scam.
4. **Ask.** Which Ravi? Took it or paid it? Paid, or on the khata? One question at a time.
5. **Read back.** Nothing is written without a yes, and everything can be taken back.

## Scores

We wrote sentences before the brain had seen them and kept the first score.

| Set | First try | After fixing what it showed |
|---|---|---|
| Unseen set 1 (42 sentences) | 34 of 42, 81% | 42 of 42 |
| Unseen set 2 (28 sentences) | 22 of 28, 79% | 28 of 28 |

**The first-try column is the honest one:** expect about 8 in 10 new sentences to be right first time. We wrote every sentence ourselves; real shopkeepers are the real test. Run them with `node tests/fresh.mjs` and `node tests/fresh.mjs 2`.

One miss in set 2 was a wrong amount given with confidence (₹2,930 for ₹110). That kind matters most, which is why every entry is read back with its amount before it is saved.
