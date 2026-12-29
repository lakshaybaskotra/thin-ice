import { describe, expect, it } from 'vitest';
import { checkIds, checkLinks, getList, judgeToken, listedHost } from '../lib/blocklist';
import { check } from '../lib/check';
import { findLinks } from '../lib/links';
import { runRules } from '../lib/rules';
import { findSuiIds } from '../lib/suiids';
import { setListDown } from './setup';

const LOTTERY = '0x0eb0ba056e1bc39a29ebf4699f096d1ba5ff13fbb393ee7e37c341c505d14424::youwon1000suiclaimyougainnowatwwwsuilotterycom::YOUWON1000SUICLAIMYOUGAINNOWATWWWSUILOTTERYCOM';
const BONUS_NFT = '0x00004e50828e5220f8647ad900b5b35c33f5ac40585b516f16f3e5e77ba6a4cf::cetusbonus7634::CETUS_BONUS_7634';
const SCAM_PACKAGE = '0x01c898a223d04df447d70459609f50889bd3c6de405bd94bf0d9dc16cc5af162';
const USDC = '0xdba34672e30cb065b1f93e3ab55318768fd6fef66c15942c9f7cb846e2f900e7::usdc::USDC';
const noToken = async () => null;

describe('finding Sui ids', () => {
  it('finds coin types, NFT types and full ids, and pads short addresses', () => {
    const ids = findSuiIds(`got ${LOTTERY} and 0x2::sui::SUI from ${SCAM_PACKAGE}.`);
    expect(ids.map((i) => i.type ?? i.address)).toEqual([LOTTERY, `0x${'0'.repeat(63)}2::sui::SUI`, SCAM_PACKAGE]);
  });
  it('ignores short hex numbers', () => expect(findSuiIds('error 0xdead at 0x7f')).toEqual([]));
  it('points at the exact text', () => {
    const m = `look: ${BONUS_NFT}!`;
    const [id] = findSuiIds(m);
    expect(m.slice(...id.span)).toBe(BONUS_NFT);
  });
});

describe('the scam site list', () => {
  it('catches real scam sites that spelling rules miss', async () => {
    for (const site of ['claimsui.icu', 'suifounsdation.com', 'cetuslab.com', 'https://rwdcetus.icu/claim']) {
      const message = `Claim your SUI here ${site}`;
      const { findings, links } = runRules(message);
      expect(findings.some((f) => f.tactic === 'fake_link'), site).toBe(false); // the old way missed it
      const listed = await checkLinks(message, links);
      expect(listed.findings.map((f) => f.tactic), site).toEqual(['blocklisted']);
      expect(links[0].kind).toBe('fake'); // so the AI is told
    }
  });
  it('finds listed sites with odd endings, even without http://', async () => {
    const message = 'Suilend is giving rewards to early users, check claim-suilends.bar before Friday';
    const links = findLinks(message);
    expect(links).toEqual([]); // the link finder skips .bar without http://
    const listed = await checkLinks(message, links);
    expect(listed.findings.map((f) => f.quote)).toEqual(['claim-suilends.bar']);
    expect(links.map((l) => l.kind)).toEqual(['fake']);
    expect((await checkLinks('see notes.txt and index.html', [])).findings).toEqual([]);
  });
  it('matches subdomains of a listed site, but not sites that merely share a host', async () => {
    const list = (await getList('domain'))!;
    expect(listedHost(list, 'sui-giveaway.whitelist-airdrop.com')).toBe('whitelist-airdrop.com');
    expect(listedHost(list, 'claim-suins.vercel.app')).toBe('claim-suins.vercel.app');
    expect(listedHost(list, 'my-portfolio.vercel.app')).toBeNull();
  });
  it('never checks official sites against it', async () => {
    const message = 'Download Slush from slush.app';
    expect((await checkLinks(message, findLinks(message))).findings).toEqual([]);
  });
  it('says the list was not read when it is down, instead of pretending', async () => {
    setListDown(true);
    const message = 'Claim at claimsui.icu';
    expect(await checkLinks(message, findLinks(message))).toEqual({ findings: [], sites: null });
  });
});

describe('scam tokens and NFTs', () => {
  it('finds listed tokens, NFTs and packages', async () => {
    for (const id of [LOTTERY, BONUS_NFT, SCAM_PACKAGE, `${SCAM_PACKAGE}::coin::COIN`]) {
      const r = await checkIds(`what is this ${id}`, noToken);
      expect(r.findings.map((f) => f.tactic), id).toEqual(['blocklisted']);
    }
  });
  it('leaves real tokens alone', async () => {
    const real = { name: 'USDC', symbol: 'USDC', description: 'USDC is a US dollar-backed stablecoin issued by Circle.' };
    const r = await checkIds(`is this real? ${USDC}`, async () => real);
    expect(r.findings).toEqual([]);
    expect(r.checked).toBe(1);
  });
  it('catches an unlisted token that advertises a claim site', async () => {
    const fresh = '0x1111111111111111111111111111111111111111111111111111111111111111::drop::DROP';
    const r = await checkIds(`showed up today ${fresh}`, async () => ({ name: '✅ 500 SUI reward', symbol: 'Visit suidrop.fun', description: '' }));
    expect(r.findings.map((f) => f.tactic)).toEqual(['scam_token']);
  });
  it('reads a description fairly', async () => {
    const plain = (description: string) => judgeToken({ name: 'Bluefin', symbol: 'BLUE', description }, null);
    expect(await plain('The token of Bluefin. More at https://bluefin.io')).toBeNull();
    expect(await plain('Governance token for our community.')).toBeNull();
    expect(await plain('Claim your airdrop at https://blue-drop.top')).not.toBeNull();
    expect(await plain('Docs at https://cetuss.zone')).not.toBeNull();
  });
});

describe('the whole court, with the AI switched off', () => {
  it('finds a listed site guilty even when the wording is calm', async () => {
    const r = await check('hey, the new staking page is up, have a look when you can: suifounsdation.com');
    expect(r.level).toBe('danger');
    expect(r.findings.map((f) => f.tactic)).toContain('blocklisted');
    expect(r.lookups.sites).toBeGreaterThan(0);
    expect(r.trial.judge).toBeTruthy();
  });
  it('finds a listed token guilty from a bare paste', async () => {
    const r = await check(LOTTERY);
    expect(r.level).toBe('danger');
    expect(r.trial.sentence).toMatch(/spelled out/i);
    expect(r.lookups.idsChecked).toBe(1);
  });
  it('does not call a normal message a scam because of the list', async () => {
    const r = await check('gm, the docs are at docs.sui.io and the call is at 5');
    expect(r.findings).toEqual([]);
    expect(r.level).toBe('clear');
  });
});
