# Thin Ice

Paste a suspicious crypto message and see what it is after. If it is a scam, warn the next person on Sui.

![A scam message on a sheet of ice, cracked at the words that give it away](docs/screenshot.png)

Built for CLAY Hackathon III, AI product track.

## Why

Token checkers look at coins. Most people lose their wallet earlier than that, in a DM.

2026 gave scammers on Sui a perfect story. [Phantom ended Sui support](https://help.phantom.com/articles/ending-support-for-sui-in-phantom-53868478441491) in September and Suiet shut down in November, so "you must migrate your wallet" suddenly sounds true. Phantom's own help page tells users to treat any unexpected offer of migration help as a scam.

## What it does

1. **Reads the message.** Paste text or a screenshot. An AI judges what the message wants you to do and quotes the words that show it.
2. **Checks the links without opening them.** It spots misspellings, brand names on the wrong site, and look-alike letters from other alphabets.
3. **Warns the next person.** A report puts a fuzzy fingerprint of the message on Sui and a redacted copy on Walrus. The next person who gets that message, even reworded with a new link, sees that it was reported.
4. **Works in Telegram.** Forward a message to the bot, or reply `/check` in a group. It ignores everything else said in the group.

## How a verdict is made

| Part | Can do | Cannot do |
| --- | --- | --- |
| Rules | Lock in "Stay off" for hard facts: a request for your recovery phrase, a copycat link, or orders aimed at an AI | Judge tone or context |
| AI | Decide everything that depends on meaning | Overrule a hard fact, or make a claim without quoting the message. A quote that is not in the message is thrown away |
| Community | Raise a message to "Thin ice" once reports outnumber disputes by three | Condemn a message alone, or flag an official site |

The first version relied on rules. Tested on 32 new messages, it caught 5 of 16 scams and raised 8 false alarms, so the AI now decides and the rules only hold the line. After that change the rules alone catch 9 of those 16 with no false alarms on the set, which is what you get if the AI is unavailable. All the test messages were written by hand for this project, so treat these numbers as a development check and not as real-world accuracy.

`npm run eval` scores the live AI on all 80 messages.

## What uses Sui and Walrus

- **Move contract** (`move/sources/registry.move`): a shared registry. One vote per address per message, to report or dispute. Nobody can edit or delete an entry, including the publisher. Other wallets and packages can call `is_known` and `tally`.
- **Walrus**: stores the redacted text, so the evidence is public without putting it on-chain.
- **Fingerprint**: 32 small hashes of the message's word pairs. It is on-chain, so anyone can match messages against the list without trusting this site.

## Privacy

- A pasted recovery phrase or private key is caught in the browser and never sent.
- Screenshots are read in the browser. The picture is never uploaded.
- Message text goes to the AI service you configure. This app does not save it, but the provider may keep it. Google's free Gemini tier uses submitted text to improve its products. The AI's verdict, with the phrases it quoted, stays in server memory for repeat checks until the server restarts.
- Before a report is published, names, handles, emails, phone numbers, wallet addresses and link paths are removed, and the reporter sees and edits the exact text.

## Limits

- It can be wrong, in both directions. "No cracks found" does not mean safe.
- Wallet addresses are cheap to create, so someone determined could stuff votes. That is why the community can only raise a message to a warning.
- The contract and storage run on testnet. Walrus testnet keeps a report for 53 days at most. The fingerprint and votes stay on Sui.
- Screenshot reading supports English. Pasted text can be in other languages when the AI is on.

## Run it

Needs Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # add AI_API_KEY (Groq) or GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

Checking works straight away. To turn on reporting, open `/setup`, publish the contract from your wallet, and add the two ids it prints to your environment.

| Command | What it does |
| --- | --- |
| `npm test` | Tests detection, links, fingerprints, privacy, the AI contract, the registry and the bot |
| `npm run move` | Compiles the contract, runs its 8 tests and updates `lib/contract.json` |
| `npm run eval` | Scores the live AI on the test messages |

### Telegram bot

Create a bot with @BotFather, set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET`, deploy, then run once:

```bash
curl "https://api.telegram.org/bot<TOKEN>/setWebhook" --form-string "url=https://<YOUR-SITE>/api/telegram" --form-string "secret_token=<SECRET>"
```

MIT licensed. Not affiliated with any project named here.
