# Bot Arena

**Does your trading rule really work?** Pick a rule, pick a coin, and see in seconds how the rule did on years of real prices, next to simply holding the coin and next to luck.

Open it: https://cortex-duo.github.io/bot-arena/

Free, no sign-up, no money. Everything runs in your browser. English and Turkish.

## What you see

- **A plain verdict** in one sentence.
- **100 USDT then, how much today:** with the rule and by just buying and holding.
- **A chart** of both over the whole history, the deepest fall of each, the number of trades and the time spent in the market.
- **Five questions:** better than luck (against 1,000 tries that traded as often at random times)? better than holding? still profitable without its three best trades? still working when the settings shift a little? profitable in most years?
- **Year by year**, the **same rule on seven other coins**, and the **latest trades**.
- A link that opens the page with exactly your rule.

## How it is worked out

- The decision is made when a 4-hour candle closes and the trade happens at the next candle's open. A test in `test/` changes future prices and checks that past decisions do not move.
- Every buy and sell costs a 0.10% fee and 0.05% slippage.
- If a stop loss and a profit target are both touched in one candle, the stop loss counts first.
- Prices are Binance's public market data in `prices/` (4-hour candles since each coin was listed). `tools/prices.py` rebuilds them.

Past results are no promise. This is not investment advice.

## Run it yourself

    python3 -m http.server 8000     # then open http://localhost:8000
    npm test

The robot that runs such a rule on your own Binance account, starting with practice money: https://github.com/cortex-duo/trading-robot

---

## Türkçe

**Al-sat kuralın gerçekten işe yarıyor mu?** Bir kural ve bir coin seç; kuralın yıllarca gerçek fiyatta ne yaptığını, sadece alıp tutmakla ve şansla yan yana birkaç saniyede gör. Ücret, kayıt ve para yok; her şey tarayıcında çalışır.

Geçmiş sonuç gelecek için söz değildir. Yatırım tavsiyesi değildir.
