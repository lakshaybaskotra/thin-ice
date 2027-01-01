# Thin Ice

**Put that scam DM on trial.** Paste a suspicious crypto message. AI works out if it is a scam, the scammer's lawyer makes excuses, and a penguin judge hands down a sentence.

![A scam DM found guilty by Justice Brrr](docs/screenshot.png)

**Live:** [thin-ice-rust.vercel.app](https://thin-ice-rust.vercel.app)
**Contract:** [see it on Sui testnet](https://suiscan.xyz/testnet/object/0x9dbed959bbaa2396bc4b00d1c3ebc5fa843b3bfb770b3c3334d4e18563c6a365)

Built for CLAY Hackathon III, AI product track.

## Why a courtroom

Scam warnings are boring, so nobody reads them and nobody shares them. A ruling from a penguin is something people post, and every post teaches one more person what that scam looks like.

The timing matters too. [Phantom ended Sui support](https://help.phantom.com/articles/ending-support-for-sui-in-phantom-53868478441491) in September 2026 and Suiet shut down in November, so "you must migrate your wallet" suddenly sounds true. Phantom's own help page says to treat any unexpected offer of migration help as a scam.

The joke also happens to be the design. Every part of the court does a real job:

| In court | What it really is |
| --- | --- |
| The charges | Scam tactics, each with the exact words that prove it |
| The verdict | Guilty, held for questioning, or case dismissed |
| Justice Brrr | AI that judges the message first and writes the comedy second |
| Case files | A public registry on Sui. Nobody can edit or delete a case |
| Evidence | A redacted copy of the message, stored on Walrus |
| The jury | One vote per browser, guilty or not guilty |
| The clerk | A testnet key on the server that pays the fees, so visitors need no wallet |

## What you can do

- **Start a trial.** Paste text, a link, a screenshot, or a token or NFT type from your wallet.
- **Check it against real scams.** Every link, token, NFT and package id is checked against the [wallet blocklist](https://github.com/MystenLabs/wallet_blocklist) that Mysten Labs keeps for Sui wallets: over 50,000 scam sites and over 77,000 scam tokens and NFTs. A listed one is found guilty even if the message sounds friendly and even if the AI is down.
- **Share straight from your phone.** On Android, add Thin Ice to your home screen. It then appears in the Share menu of Telegram, WhatsApp or X, and the shared message goes straight to trial.
- **Share the ruling.** Every trial makes a picture sized for X.
- **File the case.** The next person who gets that DM sees it was already tried, even if the scammer rewrote it and changed the link.
- **Hear it.** The browser reads the trial aloud, with a squeaky lawyer and a very slow judge.
- **Get first aid.** Clear steps, without jokes, for anyone who already clicked, signed, shared or paid.
- **Report for Jury Duty.** Five messages a day, the same for everyone. Spot the scams, keep your streak, post your score.

## How a verdict is made

| Part | Can do | Cannot do |
| --- | --- | --- |
| Rules | Lock in "Guilty" for hard facts: a request for your recovery phrase, a copycat link, or orders aimed at an AI | Judge tone or context |
| Scam list | Lock in "Guilty" for a site, token, NFT or package on Sui's wallet blocklist, or an unlisted token whose own name advertises a site | Clear anything: a site missing from the list is not called safe |
| AI | Decide everything that depends on meaning | Overrule a hard fact, or make a claim without quoting the message. A quote that is not in the message is thrown away |
| Jury | Hold a message for questioning once guilty votes lead by three | Condemn a message alone, or flag an official site |

The comedy never changes the verdict. If the AI's opinion loses to a hard fact, its script is thrown out with it, so the judge never jokes that a scam is harmless.

An earlier version relied on rules alone. On 32 new messages it caught 5 of 16 scams and raised 8 false alarms, so the AI now decides. On December 25, 2026 the live site judged the same 32 messages correctly, all 16 scams and all 16 honest ones. Three of them got no AI answer on the first try and were judged correctly by the AI on the second. Without the AI, the rules catch 9 of the 16 with no false alarms on the set.

Spelling rules alone flag 3,743 of the 50,630 sites on Sui's wallet blocklist (checked December 29, 2026), and miss 1,028 sites with Sui project names in them. With the list, every listed site is caught. On the 40 normal test messages, the list raised no false alarms.

These messages were written for this project and the rules were improved after seeing them, so this is a development check and not real-world accuracy. `npm run eval` scores all 80 messages.

## What uses Sui and Walrus

- **Move contract** (`move/sources/registry.move`): the case files. It has no function that edits or deletes a case. The setup page publishes it and gives up the upgrade right in the same transaction, so the rules cannot be changed later. The live contract was [locked for good](https://suiscan.xyz/testnet/tx/27E46Xbw3T6XMJKrT6pMFwN8WWbr2KiprMMLyyY9xqWD) on December 25, 2026. Other wallets and packages can call `is_known` and `tally`.
- **Walrus**: the evidence, so it is public without putting the text on-chain.
- **Fingerprint**: 32 small hashes of the message's word pairs, kept on-chain. Reworded copies still match, and anyone can check without trusting this site.

- **Sponsored transactions**: visitors file and vote without a wallet. Their browser signs with a throwaway testnet key that holds no money, and the clerk signs as the payer. The server builds every transaction itself, so the clerk can only pay for filings and votes, and it refuses any that cost more than 0.05 SUI. A filing costs about 0.007.

## Privacy

- The scam list is downloaded from GitHub to the server. Your message is never sent there.
- For a token that is not on the list, the server asks a public Sui mainnet node for the token's name. Only the token's id is sent.
- A message shared from another app arrives in the page address. The page takes it out of the address at once, but the request may appear in the host's logs.
- A pasted recovery phrase or private key is caught in the browser and never sent.
- Screenshots are read in the browser. The picture is never uploaded.
- Links are never opened.
- Message text goes to the AI service you configure. This app does not save it, but the provider may keep it. Google's free Gemini tier uses submitted text to improve its products. The verdict, with the phrases it quoted, stays in server memory for repeat checks until the server restarts.
- Before a case is filed, names, handles, emails, phone numbers, wallet addresses and link paths are removed, and you see and edit the exact text.

## Security

- If the AI does not answer, the court is adjourned. A message is never called innocent on the basic check alone.
- The API refuses requests sent from other websites, limits each visitor, and rejects oversized input.
- A content security policy limits the page to this site, the Sui testnet node and Walrus.
- The site never asks anyone to connect a wallet, so there is nothing to imitate or drain.
- Case files are treated as hostile: anyone can write to Walrus and Sui directly, so stored text is cleaned again before it is shown, and cases the jury rejects are hidden.
- The AI's own words may not contain links, and its quotes must exist in the message.

## Limits

- The scam list only knows scams someone has reported. A brand-new site or token can be missing from it, so "not on the list" never counts as safe.
- Adding to the Share menu works on Android. iPhones do not let websites appear there, so iPhone users paste or use a screenshot.
- It can be wrong in both directions. "Case dismissed" does not mean safe.
- A new browser counts as a new juror, so someone determined could stuff the jury. That is why votes can only raise a warning.
- The contract and storage run on testnet. Walrus testnet keeps evidence for 53 days at most. Fingerprints and votes stay on Sui.
- Screenshot reading supports English. Pasted text can be in other languages when the AI is on.

## Run it

Needs Node 22.12 or newer. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

```bash
npm install
cp .env.example .env.local   # add AI_API_KEY (Groq) or GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

Trials work straight away. To open the case files, go to `/setup` and follow the four steps. You need a little free testnet SUI.

| Command | What it does |
| --- | --- |
| `npm test` | Tests detection, links, fingerprints, privacy, the AI, the court and the registry |
| `npm run move` | Compiles the contract, runs its 8 tests and updates `lib/contract.json` |
| `npm run eval` | Scores the live AI on the test messages |

## Going to mainnet

The code runs on mainnet by changing settings, not files. It stays on testnet by default because mainnet costs real money.

1. Set `NEXT_PUBLIC_SUI_NETWORK=mainnet` and deploy. Nodes, explorer links, security policy and storage follow.
2. Open `/setup`. It rehearses on mainnet first and shows the real price before you spend anything. On testnet, publishing costs about 1.05 SUI.
3. Run a Walrus publisher and set `WALRUS_PUBLISHER_URL`, plus `WALRUS_PUBLISHER_TOKEN` if it needs one. Walrus has no free public publisher on mainnet, and storage is paid for in WAL.

Before real money is involved, also do these, which the code cannot do for you:

- Have someone else review the contract. It holds no funds, but it cannot be changed after publishing.
- Add a rate limit at the host, for example with Vercel Firewall. The built-in limits live in memory, so each server instance counts separately.
- Keep only a small balance on the clerk, and set `COURT_DAILY_FILINGS` to what you can afford to lose in a day.

MIT licensed. Justice Brrr is an original character. Not affiliated with any project named here.
