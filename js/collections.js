/* HOODSCAN registry. One entry per tracked collection on Robinhood
   Chain. A contract enters this register only after verification on
   chain: name, symbol, ERC-721 interface, and a live supply reading,
   cross-checked against a public collection page. Board, Discover,
   directory, and rooms all read from here. */
window.HOOD_REGISTRY = [
  { rank: 1, id: "stonkbrokers", name: "StonkBrokers", contract: "0x539cdd042c2f3d93ebc5be7dfff0c79f3b4fabf0", status: "tracked", osUrl: "https://opensea.io/collection/stonkbrokers-434284142", blurb: "Pixel brokers from Clutch Labs. Each token carries its own token-bound wallet." },
  { rank: 2, id: "chain-mancers", name: "Chain Mancers", contract: "0x797a2e030b7e49107c8f07bf0300ea9cae88ca57", status: "tracked", osUrl: "https://opensea.io/collection/chain-mancers", blurb: "Wizard collection from a team behind Mancer trading app." },
  { rank: 3, id: "yield-field-deeds", name: "Yield Field Deeds", contract: "0x231142e88f523b0a4f46d2d79faab2ce1828e43a", status: "tracked", osUrl: "https://opensea.io/collection/yield-field-deeds", blurb: "Land deeds for a Yield Fields farming game on Robinhood Chain." },
  { rank: 4, id: "cash-cats", name: "Cash Cats", contract: "0xe3b34c4bb0f12c82143745eee6a6cf4e3154b1fa", status: "tracked", osUrl: "https://opensea.io/collection/cashcatss", blurb: "Pixel cats, minted as CASHCAT on chain. A 10,000 piece run." },
  { rank: 5, id: "rekt-tradooor", name: "Rekt Tradooor", contract: "0x7b3ecfa33657de415ff269dc97dfa82954cee706", status: "tracked", osUrl: "https://opensea.io/collection/rekt-tradooor", blurb: "Rekt-themed traders, 10,000 strong." },
  { rank: 6, id: "goat-street", name: "Goat Street", contract: "0xc21159f412c294ca2c38f2a9ecaaccf9d93ec929", status: "tracked", osUrl: "https://opensea.io/collection/0xc21159f412c294ca2c38f2a9ecaaccf9d93ec929", blurb: "Goat Street by Cashmere Labs, minted as GoatStreetCashmere." },
  { rank: 7, id: "clay-stonkz", name: "Clay StonKz", contract: "0xde0acefc89d4cf5f4ce45a4fb8a51aa355091b44", status: "tracked", osUrl: "https://opensea.io/collection/claystonkz", blurb: "Hand-sculpted clay characters by artist Brrrbon." },
  { rank: 8, id: "musegod-muses", name: "MUSEGOD Muses", contract: "0x13ea3072b7215d4c9c2ec4f498a08c5825129836", status: "tracked", osUrl: "https://opensea.io/collection/musegod-muses", blurb: "999 Muses, minted out in full." },
  { rank: 9, id: "minds-dot-games", name: "Minds Dot Games", contract: "0x947c1501fdeb97d2aa0642c14afbd8a99427d227", status: "tracked", osUrl: "https://opensea.io/collection/mindsdotgames", blurb: "Minted on chain as Mind.Games. A 3,333 piece collection." },
  { rank: 10, id: "hooja", name: "Hooja", contract: "0xbb97f3f1547382bdfa97a26767f67ffe81b9336c", status: "tracked", osUrl: "https://opensea.io/collection/hooja", blurb: "A hood world in build: missions, leaderboards, and a bounty board." },
  { rank: 11, id: "syndicate", name: "Syndicate", contract: "0x88a85ef2c2fc428c2d22446572edf8622d6e4a96", status: "tracked", osUrl: "https://opensea.io/collection/syndicaterh", blurb: "Syndicate, 2,047 pieces on Robinhood Chain." },
  { rank: 12, id: "digital-humans", name: "Digital humans", contract: "0xd6889961584a42dc5d8196bd82a4c6d0f2b684c5", status: "tracked", osUrl: "https://opensea.io/collection/digitalhumans", blurb: "Digital humans, 4,940 pieces, trading since autumn 2026." },
  { rank: 13, id: "slippy-club", name: "Slippy Club", contract: "0xbe19d8e30cb02bea4534b528507eadecfe99254e", status: "tracked", osUrl: "https://opensea.io/collection/slippy-nft", blurb: "Slippy Club, 3,000 pieces." },
  { rank: 14, id: "spacerz", name: "Spacerz", contract: "0xfa4ba3b58d937a68da3abf98a1dbaaef2da090d0", status: "tracked", osUrl: "https://opensea.io/collection/spacerz-rh", blurb: "Spacerz in two art styles, Ancient and Galaxy, with a Bunker in plan." },
  { rank: 15, id: "vaultlings", name: "Vaultlings", contract: "0x23708e501cbeaa92f45183197c673fdabf993484", status: "tracked", osUrl: "https://opensea.io/collection/vaultlings", blurb: "Vaultlings, 2,965 pieces from a vault-born community." },
  { rank: 16, id: "mutant-broker-apes", name: "Mutant Broker Apes", contract: "0x9b2d9e8e87ea0dbffffb467fdf09b1dda56339bd", status: "tracked", osUrl: "https://opensea.io/collection/officialmutantape", blurb: "Mutant series from Suited Ape Society, minted as Suited Mutant Apes." },
  { rank: 17, id: "cash-grab", name: "Cash Grab", contract: "0x66de4a428a3b890abee81968bcfdb385fe80d22d", status: "tracked", osUrl: "https://opensea.io/collection/cash-grab-rh", blurb: "Cash Grab, a compact 1,155 piece collection." },
  { rank: 18, id: "ape-hood", name: "Ape Hood", contract: "0x47484196a99df52bf8fe53fb664c54821c13219d", status: "tracked", osUrl: "https://opensea.io/collection/theapehood", blurb: "A community ape collection from a Based Ape Gang crew." },
  { rank: 19, id: "vamps", name: "VAMPS", contract: "0x93a3ecadfe057b695fe3a98bbd4fd3e4557ca55d", status: "tracked", osUrl: "https://opensea.io/collection/vampsonchain", blurb: "VAMPS, 4,444 pieces with a burn-to-Werevamp mechanic." },
  { rank: 20, id: "chain-society", name: "Chain Society", contract: "0x42411286529e1da56c7c8c7535737961b2e06955", status: "tracked", osUrl: "https://opensea.io/collection/chain-society", blurb: "Chain Society, 1,111 pieces, sold out before a public mint." },
  { rank: 21, id: "suited-ape-society", name: "Suited Ape Society", contract: "0xe638f58c87258ece6c0eddc46f70327663635c69", status: "tracked", osUrl: "https://opensea.io/collection/suited-ape-society", blurb: "Apes in suits, tied to poker and gaming experiments." },
  { rank: 22, id: "wif-outlaws", name: "WIF Outlaws", contract: "0x12a4c7659a4b7c4a2870b5167c4f8b014c7fa690", status: "tracked", osUrl: "https://opensea.io/collection/wif-outlaws", blurb: "WIF Outlaws, 2,222 pieces." },
  { rank: 23, id: "tmo-initiates", name: "TMO. Initiates", contract: "0x0d58589536f442da1c192c89232448c23d8b41bb", status: "tracked", osUrl: "https://opensea.io/collection/tmo-initiates", blurb: "Initiates of a Mallard Order, with a ceremonies reward system." },
  { rank: 24, id: "ccff00", name: "CCFF00", contract: "0x505a22ffed8d37ebe580ffd98d2cdb0021189146", status: "tracked", osUrl: "https://opensea.io/collection/ccff00-161927574", blurb: "Founding membership for HoodStreet. Each token carries a token-bound wallet." },
  { rank: 25, id: "companions-by-wfit", name: "Companions by WFit", contract: "0x9224ab1dac093a8062119457c94a6c439e595a4c", status: "tracked", osUrl: "https://opensea.io/collection/companions-by-wfit", blurb: "Companions in four types, 5,555 pieces." },
  { rank: 26, id: "mutant-lab", name: "Mutant Lab", contract: "0xAd43eE2DEc73B1692370C4c2EB1F5D4f8e91e4fe", status: "live", osUrl: "https://opensea.io/collection/mutant-lab-326912939", blurb: "3,333 mutants on Robinhood Chain. Caged, Fractured, Breached, At Large. Full owner directory runs live on HOODSCAN." },
  { rank: 27, id: "owltopia", name: "Owltopia", contract: "0x367649058d021f172844a146ff43d291c6a3ed37", status: "tracked", osUrl: "https://opensea.io/collection/owltopia-rh", blurb: "Owltopia, 4,444 owls, sold out within a day." },
  { rank: 28, id: "unicorn-grand-prix", name: "Unicorn Grand Prix", contract: "0x61ca7053894017042f3b3c6cec365db58023e738", status: "tracked", osUrl: "https://opensea.io/collection/unicorn-grand-prix", blurb: "Racing unicorns with heavy daily trading volume." },
  { rank: 29, id: "rh-machines", name: "RH Machines", contract: "0x8c71d170fbd94bcba93bb08fc2cfd0e8620cd9ce", status: "tracked", osUrl: "https://opensea.io/collection/rhmachines", blurb: "An art experiment by Papotoshi, artist behind BTC Machines." },
  { rank: 30, id: "ascendants", name: "Ascendants", contract: "0x0802689abb6762e146a979556794cb9e1b9afc45", status: "tracked", osUrl: "https://opensea.io/collection/ascendants-92440533", blurb: "Ascendants, 5,000 pieces from Ascendants Games." }
];

/* HOODSCAN Pass classes. Edition locked at 1,111. Chat width counts
   held collections in a registry for which a Pass opens room chat. */
window.HOOD_PASS = [
  { cls: "SIGNAL", supply: 611, width: 1, img: "img/pass-signal.webp", note: "Room conversation in one held collection." },
  { cls: "ECHO", supply: 333, width: 3, img: "img/pass-echo.webp", note: "Room conversation in three held collections." },
  { cls: "PHANTOM", supply: 123, width: 10, img: "img/pass-phantom.webp", note: "Room conversation in ten held collections." },
  { cls: "ZERO", supply: 44, width: 30, img: "img/pass-zero.webp", note: "Room conversation across every tracked collection, with a founding member badge." }
];
