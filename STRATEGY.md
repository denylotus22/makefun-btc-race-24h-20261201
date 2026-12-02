# STRATEGY — btc-race-24h-20261201-1800

## Design (fresh, built in this session)

An aligned-trend rider, long only, one position, deterministic. It is not the
17 Nov RSI dip-buy (which lost −2.01% on its race window) and not the 30 Nov
90-minute momentum bot (single +50 bps trigger, 150 bps trail, 250 bps stop):
this one requires three timeframes to agree before it buys, exits only on a
trailing stop or a hard stop, and then sits out four hours.

- **Entry** (flat only): close above the 120-bar SMA, 30-bar SMA above the
  120-bar SMA, 30-bar return > +20 bps, 10-bar return > 0. Full cash, capped
  by the hello weight cap.
- **Exit** (whole position): trailing stop 120 bps below the highest close
  since entry, or hard stop 250 bps below the entry-decision close.
- **Cooldown**: no new entry for 240 bars after any exit.
- **Late guard**: no new entry in the last 60 scored bars.

## Why this shape

A full-size round trip costs ~26 bps (4 bps fee + 2 bps slippage + ~7 bps
price impact each way), so frequent trading bleeds. The dev window is a
steady grind up (+287 bps) with shallow pullbacks and a fade into the close:
the money is in buying the early dip, riding one leg, and selling near the
top via the trailing stop — not in catching every wiggle. The 4-hour
cooldown is the key defence: after a trailing-stop exit the trend has
reversed, and re-buying the fade is how these bots give the leg back.

## Offline model (approximate costs, 13 bps/side, dev bars)

- Buy-and-hold reference: +$26.55, 1 trade, max drawdown 1.94%.
- This bot: +$37.90, 2 trades (buy bar ~175, trailing-stop sell bar ~1177),
  max drawdown ~1.3%. Parameter plateau is stable: trailing stop 100–200 bps
  all grade +$34–39 offline, so the result is not a knife-edge fit.
- Verified against the kit's local grade before submission (see REPORT.md).
