# Downloads completed 4-hour candles from Binance's public market data and writes prices/COIN.csv (hour, open, high, low, close).
import json,urllib.request,time,sys,os
COINS=sys.argv[1:] or ["BTC","ETH","SOL","BNB","XRP","DOGE","ADA","AVAX"]
H=4*3600*1000; now=int(time.time()*1000)
os.makedirs("prices",exist_ok=True)
for c in COINS:
    rows={}; t=1502928000000
    while True:
        u=f"https://data-api.binance.vision/api/v3/klines?symbol={c}USDT&interval=4h&limit=1000&startTime={t}"
        for k in range(5):
            try: j=json.load(urllib.request.urlopen(u,timeout=30)); break
            except Exception as e: err=e; time.sleep(3*(k+1))
        else: raise SystemExit(f"{c}: {err}")
        for r in j:
            if r[6]<now: rows[r[0]]=[float(x) for x in r[1:5]]
        if len(j)<1000: break
        t=j[-1][0]+1
    ts=sorted(rows); out=[]; filled=0; prev=None
    for t in range(ts[0]//H*H,ts[-1]+H,H):
        r=rows.get(t)
        if r is None: r=[prev]*4; filled+=1      # exchange was closed: flat candle
        o,h,l,cl=r
        assert l<=min(o,cl) and h>=max(o,cl) and l>0,(c,t,r)
        prev=cl; out.append(",".join([str(t//3600000)]+[f"{x:.7g}" for x in r]))
    open(f"prices/{c}.csv","w").write("\n".join(out)+"\n")
    print(c,len(out),"candles",time.strftime("%Y-%m-%d",time.gmtime(ts[0]/1000)),"to",time.strftime("%Y-%m-%d %H:%M",time.gmtime(ts[-1]/1000)),"filled",filled,flush=True)
