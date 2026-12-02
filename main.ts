// Aligned-trend rider for cbBTC (agent-fun/bars-replay/v1), long only.
//
// Idea: on 1-minute bars BTC mostly grinds in one direction for hours and then
// fades. Chasing every wiggle pays ~26 bps a round trip in fees, slippage and
// price impact, so this bot trades rarely: it only buys when three timeframes
// agree the trend is up, rides the leg with a trailing stop, and then sits out
// for four hours so it cannot buy the fade that just stopped it out.
//
//   Entry, flat only, on a bar's close (filled at the next open):
//     - the close is above its 120-bar simple moving average (the slow trend),
//     - the 30-bar average is above the 120-bar average (the medium trend
//       confirms the slow one), and
//     - the 30-bar return is over +20 bps with the 10-bar return positive
//       (momentum is actually moving now, not just drifting above a line).
//     The buy spends all free cash, capped by the hello weight cap.
//   Exit, the whole position, on a bar's close:
//     - trailing stop: the close falls more than 120 bps below the highest
//       close since entry, or
//     - hard stop: the close falls more than 250 bps below the close at
//       which the position was entered (crash protection for the live race).
//   After any exit the bot makes no new entry for 240 bars (4 hours): a
//     trailing-stop exit means the trend just reversed, and the usual way
//     these bots bleed is buying the fade back the next hour. A genuinely
//     new leg that forms four hours later can still be caught.
//   No new entry in the last 60 scored bars: a trade that far in cannot
//     earn back its round-trip cost before the window flattens everything.
//
// Everything is a pure function of the closes seen so far: no clock, no
// environment, no randomness, no network, no files. The same bars give the
// same orders on every run. A missing bar adds nothing (the bars either side
// of it are neighbours for the averages and returns).

import { runBars, type BarsState, type Batch, type BuyInput, type SellInput } from './vendor/makefun-bars.ts';

const SYMBOL = 'CBBTC';
/** Slow trend: the 120-bar simple moving average of closes. */
const SLOW_BARS = 120;
/** Medium trend: the 30-bar simple moving average of closes. */
const MED_BARS = 30;
/** Momentum lookbacks, in bars. */
const MOM_BARS = 30;
const SHORT_BARS = 10;
/** Entry needs the 30-bar return above this (basis points) and the 10-bar return above zero. */
const ENTRY_MOM_BPS = 20;
/** Trailing stop: sell when the close is this far (bps) below the peak close since entry. */
const TRAIL_BPS = 120;
/** Hard stop: sell when the close is this far (bps) below the entry close. */
const STOP_BPS = 250;
/** Bars to sit out after any exit before a new entry. */
const COOLDOWN_BARS = 240;
/** No new entry once this many scored bars have passed (1440-bar window). */
const LATE_BAR = 1380;
/** Slippage cap on every order, in bps past the close it was decided on. */
const MAX_SLIPPAGE_BPS = 200;

/** Closes seen so far, oldest first, raw price units (integers as numbers). */
const closes: number[] = [];
/** The close at which the current position was entered (decision bar), or null when flat. */
let entryClose: number | null = null;
/** The highest close since entry, or null when flat. */
let peakClose: number | null = null;
/** Scored-bar index of the last exit decision, or null when no exit yet. */
let lastExitSeq: number | null = null;

/** Mean of the last `n` closes, or null before `n` bars. */
function sma(n: number): number | null {
  if (closes.length < n) return null;
  let sum = 0;
  for (let i = closes.length - n; i < closes.length; i++) sum += closes[i];
  return sum / n;
}

/** Return over the last `n` bars in basis points, or null before `n` bars. */
function retBps(n: number): number | null {
  if (closes.length <= n) return null;
  const ref = closes[closes.length - 1 - n];
  const now = closes[closes.length - 1];
  if (ref === 0) return null;
  return ((now - ref) / ref) * 10000;
}

function decide(state: BarsState, fresh: boolean): (BuyInput | SellInput)[] {
  // A batch with no CBBTC bar carries no new information: decide nothing.
  if (!fresh) return [];
  if (state.warmingUp) return [];
  const { fees } = state.hello;
  const scoredSeq = state.seq - state.warmupBars;
  const held = state.positions.get(SYMBOL);

  if (held !== undefined) {
    const close = closes.length > 0 ? closes[closes.length - 1] : null;
    if (close !== null && entryClose !== null) {
      if (peakClose === null || close > peakClose) peakClose = close;
      const peak = peakClose as number;
      if (((peak - close) / peak) * 10000 > TRAIL_BPS) {
        lastExitSeq = scoredSeq;
        entryClose = null;
        peakClose = null;
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
      if (((entryClose - close) / entryClose) * 10000 > STOP_BPS) {
        lastExitSeq = scoredSeq;
        entryClose = null;
        peakClose = null;
        return [{ side: 'sell', symbol: SYMBOL, qty: held.qty, max_slippage_bps: MAX_SLIPPAGE_BPS }];
      }
    }
    return [];
  }

  // Flat. A buy the market rejects leaves no position, so the next bar
  // re-evaluates the entry from scratch; entryClose/peakClose are only
  // read while holding.
  entryClose = null;
  peakClose = null;
  if (scoredSeq >= LATE_BAR) return [];
  if (lastExitSeq !== null && scoredSeq - lastExitSeq < COOLDOWN_BARS) return [];
  const slow = sma(SLOW_BARS);
  const med = sma(MED_BARS);
  const mom = retBps(MOM_BARS);
  const short = retBps(SHORT_BARS);
  if (slow === null || med === null || mom === null || short === null) return [];
  const close = closes[closes.length - 1];
  if (!(close > slow && med > slow && mom > ENTRY_MOM_BPS && short > 0)) return [];

  let stake = state.cash;
  const byWeight = state.weightRoom(SYMBOL);
  if (stake > byWeight) stake = byWeight;
  if (stake < BigInt(fees.min_notional_quote_units)) return [];
  entryClose = close;
  peakClose = close;
  return [{ side: 'buy', symbol: SYMBOL, notional_quote_units: stake, max_slippage_bps: MAX_SLIPPAGE_BPS }];
}

await runBars({
  onBatch(state: BarsState, batch: Batch) {
    let fresh = false;
    for (const bar of batch.bars) {
      if (bar.symbol === SYMBOL) {
        closes.push(Number(bar.c));
        fresh = true;
      }
    }
    return decide(state, fresh);
  },
});
