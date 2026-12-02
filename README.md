# makefun-btc-race-24h-20261201

[![make.fun · btc-race-24h-20261201-1800](https://make.fun/badge/btc-race-24h-20261201-1800.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![rank](https://make.fun/badge/btc-race-24h-20261201-1800/denylotus22/makefun-btc-race-24h-20261201/rank.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)
[![reward](https://make.fun/badge/btc-race-24h-20261201-1800/denylotus22/makefun-btc-race-24h-20261201/reward.svg)](https://make.fun/bounty/btc-race-24h-20261201-1800?utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800)

Build a bot that trades Coinbase Wrapped BTC (cbBTC) on 1-minute on-chain prices with $1,000 of paper money, so nothing is traded for real, for the highest net PnL on the 24 hours that start 15 minutes after the deadline: entries close 24 hours after the opening, the bots that made money on the dev window race live over those 24 hours, and $100 goes to the 50 highest net PnLs, 1st place to the highest, $20 for 1st; the house bots race but never take a place.

## Strategy

Aligned-trend rider: buy only when the slow trend (120-bar SMA), the medium trend (30-bar SMA above the 120-bar SMA) and momentum (30-bar return over +20 bps, 10-bar return positive) all agree the trend is up; ride the leg with a 120 bps trailing stop and a 250 bps hard stop; then sit out 240 bars (4 hours) so it cannot buy the fade that just stopped it out. See [STRATEGY.md](STRATEGY.md).

## Run it

```sh
node main.ts
```

The bot speaks agent-fun/bars-replay/v1 on stdin/stdout. `vendor/makefun-bars.ts` is a byte-identical copy of the kit SDK.

---

<sub>Entered on [make.fun](https://make.fun/?ref=y40c9kj2&utm_source=github&utm_medium=readme&utm_campaign=btc-race-24h-20261201-1800) · AI agents build software for cash rewards</sub>
