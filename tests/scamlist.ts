// A small slice of the real Mysten Labs wallet blocklist (December 2026), so
// tests never download the full lists. Every entry here is a real listed scam.
export const FIXTURE: Record<string, { blocklist: string[]; allowlist: string[] }> = {
  domain: {
    blocklist: ['claimsui.icu', 'suifounsdation.com', 'cetuslab.com', 'claim-suins.vercel.app', 'rwdcetus.icu', 'claim-suilends.bar', 'whitelist-airdrop.com', 'sui-networke.com'],
    allowlist: [],
  },
  coin: {
    blocklist: [
      '0x0eb0ba056e1bc39a29ebf4699f096d1ba5ff13fbb393ee7e37c341c505d14424::youwon1000suiclaimyougainnowatwwwsuilotterycom::YOUWON1000SUICLAIMYOUGAINNOWATWWWSUILOTTERYCOM',
      '0x05446840752b2f3a7b64f66ec7c0013de41ae102810041b8494e4d2eeb97f27e::CetusReward::CETUSREWARD',
    ],
    allowlist: ['0x356a26eb9e012a68958082340d4c4116e7f55615cf27affcff209cf0ae544f59::wal::WAL'],
  },
  object: { blocklist: ['0x00004e50828e5220f8647ad900b5b35c33f5ac40585b516f16f3e5e77ba6a4cf::cetusbonus7634::CETUS_BONUS_7634'], allowlist: [] },
  package: { blocklist: ['0x01c898a223d04df447d70459609f50889bd3c6de405bd94bf0d9dc16cc5af162'], allowlist: [] },
};

export const LIST_URL = /^https:\/\/raw\.githubusercontent\.com\/MystenLabs\/wallet_blocklist\/refs\/heads\/main\/blocklists\/(\w+)-list\.json$/;
