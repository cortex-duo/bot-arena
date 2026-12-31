# Bot arena (working name)

Build trading robots from plain rules and race them on real crypto price history with play money.

- **Blind races.** A random coin and a random 90 days. Nobody knows which until the race ends, so a robot cannot be tuned to a famous rally.
- **Truth test.** Enter the monthly gain someone promised. See the real figure, fees included, and six checks. The main one: 1,000 monkeys make the same number of trades for the same lengths of time at random moments. A robot that does not beat 95% of them has rules that add nothing.
- **Sealed league.** Seal a robot today; it is judged only on candles that did not exist when it was sealed.

No account, no server, no real money, no exchange keys.

## Data

`prices/*.csv`: completed 4-hour candles (hour, open, high, low, close) for eight coins against USDT, from Binance public market data (`data-api.binance.vision`), since each coin's listing. `python3 tools/prices.py` rebuilds them. Hours when the exchange was closed are filled with a flat candle (at most 16 per coin).

Checked on 31 Dec 2026 against two independent daily series: the Binance daily close differs from Coin Metrics reference rates by a median of 0.13 to 0.18% and from Bitfinex by 0.08 to 0.09% (BTC, ETH, SOL, XRP; 95% of days within about 1%). Binance publishes no licence for this data; check its terms before any public or commercial use.

## Rules of the simulation

- A robot decides when a candle closes and trades at the next candle's opening price. A test changes the future prices and confirms that nothing before changes.
- Each side costs 0.10% fee plus 0.05% slippage.
- If one candle touches both the stop and the target, the stop is assumed first.
- One position at a time, all in, no leverage, no shorting.

## Run

    npx serve .     # any static server
    npm test        # 14 core tests, no dependencies

This is a game. The past does not promise the future, and nothing here is investment advice.
