# Contributing to Thin Ice

Thanks for helping. The most useful things you can bring are a scam the checker misses, an honest message it wrongly flags, or a small bug fix.

Found a security problem? Do not open an issue. See [SECURITY.md](SECURITY.md).

## Set up

You need Node 22.12 or newer in the 22 line, or Node 24. The test runner does not support Node 20.

```bash
npm ci
cp .env.example .env.local
npm run dev        # http://localhost:3000
```

No API key is needed. Without one, the app uses its built-in rules and the scam list only. Never commit `.env.local` or any key. Next.js may also create an `AGENTS.md` file when you run it. Leave that out of your commit.

Before you open a pull request, run what CI runs:

```bash
npx tsc --noEmit
npm test
```

The tests need no API key. If you changed a page or component, run `npm run build` too.

## Add a scam message

1. Add the message to the **end** of `SCAMS` in `tests/messages.ts`, because some tests pick messages by position. Write it yourself or reword a real one. Remove names, handles, phone numbers and wallet addresses.
2. Run `npm test`. Every message in `SCAMS` must get a warning from the rules alone, so a new kind of scam fails here first.
3. If it fails, change the closest pattern in `RULES` in `lib/rules.ts`. Patterns run on lower-case text, and most use `[^.!?\n]{0,N}` to stay inside one sentence.
4. Add an honest message that uses similar words to `FINE` in the same file. Those must stay `clear`. A false alarm is as bad as a miss.
5. Run `npm test` again.

Messages in `HARDER_SCAMS` are not covered by `npm test`. They are for scams only the AI can catch, and `npm run eval` scores them with your own API key.

Wrongly flagged a real site? Official sites live in `lib/domains.ts`. In the pull request, say how you checked that the site belongs to the project.

## Things that must not change

- **The order of `TACTICS`** in `lib/tactics.ts`. Positions are stored on-chain. Add new tactics at the end, and give each one a script in `lib/court.ts`.
- **The fingerprint format** in `lib/fingerprint.ts`, including how `canonical` cleans text. It uses `fold` and `findLinks`, so changes there can stop new messages from matching old cases.
- **The published contract.** It is locked, so edits in `move/` cannot reach the live one.
- **The promise never to call a message safe.** The strongest good result is "nothing here matches a scam".

## Pull requests

- Keep each one to a single change, and say what was wrong and how you tested it.
- A bug fix needs a test that fails without the fix.
- For anything large, open an issue first so nobody wastes time.

## Using AI

AI tools are welcome, with two conditions:

- **Say so.** Name the tool in the pull request and what it did.
- **Understand it.** Read every line, run the tests yourself, and be ready to explain the change in your own words.

Pull requests that nobody has read or tested will be closed.

By contributing, you agree that your work is released under the [MIT License](LICENSE).
