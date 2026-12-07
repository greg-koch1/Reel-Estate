# Gauge audit, 2026-12-07T04:34:00.948Z

Published file built 2026-12-07T04:33:54.829Z (0 min before this check), date 12-06. Status: {"names":true,"temps":true,"stats":true,"trends":true}.

1164 gauges: 635 USGS (240 current), 529 DWR (390 current). 210 gray because USGS or DWR flags the reading; 4 shown with a flag (estimated). 308 have a normal-flow class, 81 a water temperature, 618 a trend.

## Sources reached

```
{
 "usgsApi": "https://api.waterdata.usgs.gov/ogcapi/v0/collections",
 "latestSeries": 635,
 "latestSites": 635,
 "latestMatched": null,
 "latestTruncated": false,
 "contCurPages": 1,
 "contDayPages": 1,
 "locations": 635,
 "normalsSites": 311,
 "normalsWanted": 325,
 "nwisRequestsOk": 2,
 "nwisSites": 732,
 "nwisStatSites": 311,
 "nwisStatFail": 0,
 "dwrRows": 566,
 "dwrStations": 563,
 "dwrRowsAsBuilt": 566,
 "dwrRawStations": 487,
 "usgsApiRateLimited": false
}
```

## Issue counts

- class-differs-from-nwis-stats: 7
- few-years: 30
- gray-but-nwis-has-reading: 1
- median-far-from-nwis: 12
- nwis-flagged: 4
- nwis-flagged-now: 4
- older-than-6h-at-build: 4
- trend-missing: 5

### class-differs-from-nwis-stats

- USGS USGS-401723105400000 Andrews Creek-Loch Vale-Rmnp: v 0.26 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-401723105400000","pct":81.12244897959184,"pc":"high","med":0.2,"nyr":20,"pext":"","v24":0.26,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.26","nwisAtT":[{"v":"0.26","q":["P"],"m":"212512"}],"newerNowMin":0,"v24Expected":0.26,"trExpected":"flat","srcName":"ANDREWS CREEK-LOCH VALE-RMNP","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":20,"pctExpected":81.12,"pcExpected":"high","medExpected":0.2,"pcNwis":"norm","medNwis":0.21,"medDiffPct":-4.76}
- USGS USGS-07126300 Purgatoire River near Thatcher, CO: v 13.8 at 2026-12-07T03:35:00.000Z; {"ok":true,"ageAtBuildMin":59,"tf":39,"tt0":1796614200000,"sid":"USGS-07126300","pct":25.449101796407188,"pc":"norm","med":22,"nyr":60,"pext":"","v24":10.8,"tr":"up","rel":0.27777777777777773,"nost":false,"info":[],"latestSeries":1,"apiAtT":"13.8","nwisAtT":[{"v":"13.8","q":["P"],"m":"211377"}],"newerNowMin":0,"v24Expected":10.8,"trExpected":"up","tfExpected":[39],"srcName":"PURGATOIRE RIVER NEAR THATCHER, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":60,"pctExpected":25.45,"pcExpected":"norm","medExpected":22,"pcNwis":"low","medNwis":23,"medDiffPct":-4.35}
- USGS USGS-06715000 Clear Creek abv West Fork Clear Creek nr Empire Co: v 14.2 at 2026-12-07T04:00:00.000Z; {"ok":true,"ageAtBuildMin":34,"tf":null,"tt0":null,"sid":"USGS-06715000","pct":5.624999999999986,"pc":"mlow","med":18.9,"nyr":27,"pext":"","v24":14.8,"tr":"flat","rel":-0.04054054054054063,"nost":false,"info":[],"latestSeries":1,"apiAtT":"14.2","nwisAtT":[{"v":"14.2","q":["P"],"m":"210973"}],"newerNowMin":0,"v24Expected":14.8,"trExpected":"flat","srcName":"CLEAR CREEK ABV WEST FORK CLEAR CREEK NR EMPIRE CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":27,"pctExpected":5.62,"pcExpected":"mlow","medExpected":18.9,"pcNwis":"low","medNwis":19,"medDiffPct":-0.53}
- USGS USGS-07124000 Arkansas River at Las Animas, CO: v 77.8 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":37,"tt0":1796615100000,"sid":"USGS-07124000","pct":40.24193548387097,"pc":"norm","med":102,"nyr":87,"pext":"","v24":60,"tr":"up","rel":0.29666666666666663,"nost":false,"info":[],"latestSeries":1,"apiAtT":"77.8","nwisAtT":[{"v":"77.8","q":["P"],"m":"211357"}],"newerNowMin":0,"v24Expected":60,"trExpected":"up","tfExpected":[37],"srcName":"ARKANSAS RIVER AT LAS ANIMAS, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":40.24,"pcExpected":"norm","medExpected":102,"pcNwis":"low","medNwis":128,"medDiffPct":-20.31}
- USGS USGS-394220106431500 Eagle River below Milk Creek near Wolcott, CO: v 69.9 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":33,"tt0":1796616900000,"sid":"USGS-394220106431500","pct":10.53469127943985,"pc":"low","med":91.6,"nyr":20,"pext":"","v24":78,"tr":"down","rel":-0.10384615384615377,"nost":false,"info":[],"latestSeries":1,"apiAtT":"69.9","nwisAtT":[{"v":"69.9","q":["P"],"m":"212471"}],"newerNowMin":0,"v24Expected":78,"trExpected":"down","tfExpected":[33],"srcName":"EAGLE RIVER BELOW MILK CREEK NEAR WOLCOTT, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":20,"pctExpected":10.53,"pcExpected":"low","medExpected":91.6,"pcNwis":"mlow","medNwis":92,"medDiffPct":-0.43}
- DWR PLAHARCO South Platte River above Elevenmile Reservoir: v 75.8 at 2026-12-07T04:30:00.000Z; {"ok":true,"ageAtBuildMin":4,"tf":31,"tt0":1796617800000,"sid":"USGS-06695000","pct":91.15506329113924,"pc":"mhigh","med":25,"nyr":56,"pext":"","v24":75.8,"tr":"flat","rel":0,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER ABOVE ELEVENMILE RESERVOIR","usgsStationId":"06695000","dwrFlagB":null,"dwrRowNow":{"v":75.8,"t":"2026-12-06T21:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":75.8,"trExpected":"flat","tfExpected":[31],"tempUnits":["WATTEMP degF"],"normalEntries":1,"normYears":56,"pctExpected":91.16,"pcExpected":"mhigh","medExpected":25,"pcNwis":"norm","medNwis":66,"medDiffPct":-62.12}
- DWR PLAWELCO South Platte River near Weldona, CO: v 131 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-06758500","pct":21.428571428571427,"pc":"low","med":239,"nyr":55,"pext":"","v24":131,"tr":"flat","rel":0,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR WELDONA, CO","usgsStationId":"06758500","dwrFlagB":null,"dwrRowNow":{"v":131,"t":"2026-12-06T20:45:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":131,"trExpected":"flat","normalEntries":1,"normYears":55,"pctExpected":21.43,"pcExpected":"low","medExpected":239,"pcNwis":"mlow","medNwis":295,"medDiffPct":-18.98}

### few-years

- USGS USGS-09019000 Colorado River below Lake Granby, CO: v 20.8 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-09019000","pct":67.85714285714288,"pc":"norm","med":20.3,"nyr":7,"pext":"","v24":20.8,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"20.8","nwisAtT":[{"v":"20.8","q":["P"],"m":"243565"}],"newerNowMin":0,"v24Expected":20.8,"trExpected":"flat","srcName":"COLORADO RIVER BELOW LAKE GRANBY, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":7,"pctExpected":67.86,"pcExpected":"norm","medExpected":20.3}
- USGS USGS-09031600 Vasquez Diversion 3 nr Winter Park, CO: v 4.35 at 2026-12-07T03:25:00.000Z; {"ok":true,"ageAtBuildMin":69,"tf":null,"tt0":null,"sid":"USGS-09031600","pct":12.5,"pc":"low","med":6.15,"nyr":5,"pext":"lo","v24":5,"tr":"flat","rel":-0.13000000000000006,"nost":false,"info":[],"latestSeries":1,"apiAtT":"4.35","nwisAtT":[{"v":"4.35","q":["P"],"m":"290411"}],"newerNowMin":0,"v24Expected":5,"trExpected":"flat","srcName":"VASQUEZ DIVERSION 3 NR WINTER PARK, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":12.5,"pcExpected":"low","medExpected":6.15}
- USGS USGS-09352800 Los Pinos R abv Vallecito Res nr Bayfield, CO: v 151 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-09352800","pct":87.5,"pc":"high","med":38.65,"nyr":8,"pext":"hi","v24":163,"tr":"flat","rel":-0.0736196319018405,"nost":false,"info":[],"latestSeries":1,"apiAtT":"151","nwisAtT":[{"v":"151","q":["P"],"m":"228520"}],"newerNowMin":0,"v24Expected":163,"trExpected":"flat","srcName":"LOS PINOS R ABV VALLECITO RES NR BAYFIELD, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":87.5,"pcExpected":"high","medExpected":38.65}
- USGS USGS-07105820 Clover Ditch Drain near Widefield, CO: v 6.78 at 2026-12-07T04:00:00.000Z; {"ok":true,"ageAtBuildMin":34,"tf":50,"tt0":1796616000000,"sid":"USGS-07105820","pct":87.5,"pc":"high","med":3.83,"nyr":8,"pext":"hi","v24":5.69,"tr":"up","rel":0.19156414762741647,"nost":false,"info":[],"latestSeries":1,"apiAtT":"6.78","nwisAtT":[{"v":"6.78","q":["P"],"m":"249749"}],"newerNowMin":0,"v24Expected":5.69,"trExpected":"up","tfExpected":[50],"srcName":"CLOVER DITCH DRAIN NEAR WIDEFIELD, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":87.5,"pcExpected":"high","medExpected":3.83}
- USGS USGS-07106510 Fountain Creek at 8Th Street at Pueblo, CO: v 121 at 2026-12-07T03:30:00.000Z; {"ok":true,"ageAtBuildMin":64,"tf":null,"tt0":null,"sid":"USGS-07106510","pct":12.5,"pc":"low","med":132,"nyr":3,"pext":"lo","v24":148,"tr":"down","rel":-0.18243243243243243,"nost":false,"info":[],"latestSeries":1,"apiAtT":"121","nwisAtT":[{"v":"121","q":["P"],"m":"329154"}],"newerNowMin":0,"v24Expected":148,"trExpected":"down","srcName":"FOUNTAIN CREEK AT 8TH STREET AT PUEBLO, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":3,"pctExpected":12.5,"pcExpected":"low","medExpected":132}
- USGS USGS-383103106594200 Gunnison River at Cnty Rd 32 below Gunnison, CO: v 359 at 2026-12-07T03:30:00.000Z; {"ok":true,"ageAtBuildMin":64,"tf":null,"tt0":null,"sid":"USGS-383103106594200","pct":72.43589743589743,"pc":"norm","med":324,"nyr":9,"pext":"","v24":409,"tr":"down","rel":-0.12224938875305623,"nost":false,"info":[],"latestSeries":1,"apiAtT":"359","nwisAtT":[{"v":"359","q":["P"],"m":"220785"}],"newerNowMin":0,"v24Expected":409,"trExpected":"down","srcName":"GUNNISON RIVER AT CNTY RD 32 BELOW GUNNISON, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":9,"pctExpected":72.44,"pcExpected":"norm","medExpected":324,"pcNwis":"norm","medNwis":324,"medDiffPct":0}
- USGS USGS-06751145 N Fk Cache la Poudre R abv Halligan Res nr Va Dale: v 11.5 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-06751145","pct":12.5,"pc":"low","med":14.65,"nyr":6,"pext":"lo","v24":10.6,"tr":"flat","rel":0.08490566037735853,"nost":false,"info":[],"latestSeries":1,"apiAtT":"11.5","nwisAtT":[{"v":"11.5","q":["P"],"m":"272996"}],"newerNowMin":0,"v24Expected":10.6,"trExpected":"flat","srcName":"N FK CACHE LA POUDRE R ABV HALLIGAN RES NR VA DALE","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":6,"pctExpected":12.5,"pcExpected":"low","medExpected":14.65}
- USGS USGS-09031700 Vasquez Diversion 2 nr Winter Park, CO: v 5.05 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-09031700","pct":12.5,"pc":"low","med":9.36,"nyr":5,"pext":"lo","v24":5.71,"tr":"flat","rel":-0.11558669001751316,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.05","nwisAtT":[{"v":"5.05","q":["P"],"m":"290413"}],"newerNowMin":0,"v24Expected":5.71,"trExpected":"flat","srcName":"VASQUEZ DIVERSION 2 NR WINTER PARK, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":12.5,"pcExpected":"low","medExpected":9.36}
- USGS USGS-09071295 Grizzly Creek nr Grizzly Lake nr Glenwood Spgs, CO: v 1.44 at 2026-12-07T04:00:00.000Z; {"ok":true,"ageAtBuildMin":34,"tf":null,"tt0":null,"sid":"USGS-09071295","pct":87.5,"pc":"high","med":0.455,"nyr":4,"pext":"hi","v24":1.21,"tr":"flat","rel":0.19008264462809915,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.44","nwisAtT":[{"v":"1.44","q":["P"],"m":"316855"}],"newerNowMin":0,"v24Expected":1.21,"trExpected":"flat","srcName":"GRIZZLY CREEK NR GRIZZLY LAKE NR GLENWOOD SPGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":87.5,"pcExpected":"high","medExpected":0.46}
- USGS USGS-06709910 Dutch Cr at Platte Canyon Drive near Littleton, CO: v 7.63 at 2026-12-07T03:50:00.000Z; {"ok":true,"ageAtBuildMin":44,"tf":null,"tt0":null,"sid":"USGS-06709910","pct":87.5,"pc":"high","med":1.15,"nyr":5,"pext":"hi","v24":4.09,"tr":"up","rel":0.8655256723716381,"nost":false,"info":[],"latestSeries":1,"apiAtT":"7.63","nwisAtT":[{"v":"7.63","q":["P"],"m":"210895"}],"newerNowMin":0,"v24Expected":4.09,"trExpected":"up","srcName":"DUTCH CR AT PLATTE CANYON DRIVE NEAR LITTLETON, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":87.5,"pcExpected":"high","medExpected":1.15}
- USGS USGS-07105815 Clover Ditch Drain at Quinn St nr Widefield, CO: v 1.25 at 2026-12-07T04:00:00.000Z; {"ok":true,"ageAtBuildMin":34,"tf":43,"tt0":1796616000000,"sid":"USGS-07105815","pct":77.04545454545455,"pc":"high","med":0.93,"nyr":9,"pext":"","v24":1.03,"tr":"flat","rel":0.2135922330097087,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.25","nwisAtT":[{"v":"1.25","q":["P"],"m":"249747"}],"newerNowMin":0,"v24Expected":1.03,"trExpected":"flat","tfExpected":[43],"srcName":"CLOVER DITCH DRAIN AT QUINN ST NR WIDEFIELD, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":9,"pctExpected":77.05,"pcExpected":"high","medExpected":0.93,"pcNwis":"high","medNwis":0.93,"medDiffPct":0}
- USGS USGS-09135920 Leroux Creek above Mouth near Hotchkiss, CO: v 9.32 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-09135920","pct":87.5,"pc":"high","med":8.695,"nyr":4,"pext":"hi","v24":8.97,"tr":"flat","rel":0.03901895206243028,"nost":false,"info":[],"latestSeries":1,"apiAtT":"9.32","nwisAtT":[{"v":"9.32","q":["P"],"m":"314872"}],"newerNowMin":0,"v24Expected":8.97,"trExpected":"flat","srcName":"LEROUX CREEK ABOVE MOUTH NEAR HOTCHKISS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":87.5,"pcExpected":"high","medExpected":8.7}
- USGS USGS-09090785 Divide Creek near Silt, CO: v 2.32 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-09090785","pct":12.5,"pc":"low","med":6.5,"nyr":4,"pext":"lo","v24":2.57,"tr":"flat","rel":-0.09727626459143969,"nost":false,"info":[],"latestSeries":1,"apiAtT":"2.32","nwisAtT":[{"v":"2.32","q":["P"],"m":"315712"}],"newerNowMin":0,"v24Expected":2.57,"trExpected":"flat","srcName":"DIVIDE CREEK NEAR SILT, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":12.5,"pcExpected":"low","medExpected":6.5}
- USGS USGS-06708690 West Plum Creek at Sedalia, CO: v 0 at 2026-12-07T03:30:00.000Z; {"ok":true,"ageAtBuildMin":64,"tf":null,"tt0":null,"sid":"USGS-06708690","pct":12.5,"pc":"low","med":2.04,"nyr":6,"pext":"lo","v24":0,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"210874"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"WEST PLUM CREEK AT SEDALIA, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":6,"pctExpected":12.5,"pcExpected":"low","medExpected":2.04}
- USGS USGS-391953108130201 Roan Creek at de Beque, CO: v 9.19 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-391953108130201","pct":29.092113982770044,"pc":"norm","med":15.5,"nyr":5,"pext":"","v24":9.54,"tr":"flat","rel":-0.036687631027253635,"nost":false,"info":[],"latestSeries":1,"apiAtT":"9.19","nwisAtT":[{"v":"9.19","q":["P"],"m":"285849"}],"newerNowMin":0,"v24Expected":9.54,"trExpected":"flat","srcName":"ROAN CREEK AT DE BEQUE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":29.09,"pcExpected":"norm","medExpected":15.5}

### gray-but-nwis-has-reading

- USGS USGS-382629104493000 Turkey C East Seep bl Teller Res nr Stone City, CO: v null at 2026-12-07T04:00:00.000Z; {"ok":false,"ageAtBuildMin":34,"tf":null,"tt0":null,"sid":"USGS-382629104493000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"0.00","t":"2026-12-07T04:00:00.000Z","q":["P","e"]},"nwisLast":{"v":"0.00","q":["P","e"],"t":"2026-12-07T04:00:00.000Z"},"srcName":"TURKEY C EAST SEEP BL TELLER RES NR STONE CITY, CO","llDiffM":0,"state":"Colorado","q":"DRY,ESTIMATED"}

### median-far-from-nwis

- USGS USGS-09058000 Colorado River near Kremmling, CO: v 196 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-09058000","pct":2.5,"pc":"mlow","med":452,"nyr":78,"pext":"lo","v24":192,"tr":"flat","rel":0.020833333333333332,"nost":false,"info":[],"latestSeries":1,"apiAtT":"196","nwisAtT":[{"v":"196","q":["P"],"m":"211603"}],"newerNowMin":0,"v24Expected":192,"trExpected":"flat","srcName":"COLORADO RIVER NEAR KREMMLING, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":78,"pctExpected":2.5,"pcExpected":"mlow","medExpected":452,"pcNwis":"mlow","medNwis":521,"medDiffPct":-13.24}
- USGS USGS-06827000 Sf Republican R nr Co-Ks St Line, Ks: v 0 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-06827000","pct":2.5,"pc":"mlow","med":6.53,"nyr":35,"pext":"lo","v24":0,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"56187"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"SF REPUBLICAN R NR CO-KS ST LINE, KS","llDiffM":0,"state":"Kansas","normalEntries":1,"normYears":35,"pctExpected":2.5,"pcExpected":"mlow","medExpected":6.53,"pcNwis":"mlow","medNwis":5.2,"medDiffPct":25.58}
- USGS USGS-07124000 Arkansas River at Las Animas, CO: v 77.8 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":37,"tt0":1796615100000,"sid":"USGS-07124000","pct":40.24193548387097,"pc":"norm","med":102,"nyr":87,"pext":"","v24":60,"tr":"up","rel":0.29666666666666663,"nost":false,"info":[],"latestSeries":1,"apiAtT":"77.8","nwisAtT":[{"v":"77.8","q":["P"],"m":"211357"}],"newerNowMin":0,"v24Expected":60,"trExpected":"up","tfExpected":[37],"srcName":"ARKANSAS RIVER AT LAS ANIMAS, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":40.24,"pcExpected":"norm","medExpected":102,"pcNwis":"low","medNwis":128,"medDiffPct":-20.31}
- USGS USGS-07116500 Huerfano River near Boone, CO: v 5.11 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-07116500","pct":53.79548306148055,"pc":"norm","med":3.295,"nyr":50,"pext":"","v24":5.11,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.11","nwisAtT":[{"v":"5.11","q":["P"],"m":"211331"}],"newerNowMin":0,"v24Expected":5.11,"trExpected":"flat","srcName":"HUERFANO RIVER NEAR BOONE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":50,"pctExpected":53.8,"pcExpected":"norm","medExpected":3.3,"pcNwis":"norm","medNwis":1.6,"medDiffPct":105.94}
- USGS USGS-07128500 Purgatoire River near Las Animas, CO: v 24.3 at 2026-12-06T16:15:00.000Z; {"ok":true,"ageAtBuildMin":739,"tf":null,"tt0":null,"sid":"USGS-07128500","pct":52.708333333333336,"pc":"norm","med":23,"nyr":87,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"apiAtT":"24.3","nwisAtT":[{"v":"24.3","q":["P"],"m":"211400"}],"newerNowMin":0,"v24Expected":21.9,"trExpected":"up","srcName":"PURGATOIRE RIVER NEAR LAS ANIMAS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":52.71,"pcExpected":"norm","medExpected":23,"pcNwis":"norm","medNwis":27,"medDiffPct":-14.81}
- USGS USGS-09147500 Uncompahgre River at Colona, CO: v 180 at 2026-12-07T04:20:00.000Z; {"ok":true,"ageAtBuildMin":14,"tf":43,"tt0":1796617200000,"sid":"USGS-09147500","pct":97.5,"pc":"mhigh","med":81,"nyr":114,"pext":"hi","v24":183,"tr":"flat","rel":-0.01639344262295082,"nost":false,"info":[],"latestSeries":1,"apiAtT":"180","nwisAtT":[{"v":"180","q":["P"],"m":"211916"}],"newerNowMin":0,"v24Expected":183,"trExpected":"flat","tfExpected":[43],"srcName":"UNCOMPAHGRE RIVER AT COLONA, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":114,"pctExpected":97.5,"pcExpected":"mhigh","medExpected":81,"pcNwis":"mhigh","medNwis":63,"medDiffPct":28.57}
- DWR ARKLAJCO Arkansas River at la Junta, CO: v 54.1 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-07123000","pct":44.05172413793103,"pc":"norm","med":61,"nyr":95,"pext":"","v24":49.8,"tr":"flat","rel":0.0863453815261045,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"ARKANSAS RIVER AT LA JUNTA, CO","usgsStationId":"07123000","dwrFlagB":null,"dwrRowNow":{"v":54.1,"t":"2026-12-06T21:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":49.8,"trExpected":"flat","normalEntries":1,"normYears":95,"pctExpected":44.05,"pcExpected":"norm","medExpected":61,"pcNwis":"norm","medNwis":91,"medDiffPct":-32.97}
- DWR PLAHARCO South Platte River above Elevenmile Reservoir: v 75.8 at 2026-12-07T04:30:00.000Z; {"ok":true,"ageAtBuildMin":4,"tf":31,"tt0":1796617800000,"sid":"USGS-06695000","pct":91.15506329113924,"pc":"mhigh","med":25,"nyr":56,"pext":"","v24":75.8,"tr":"flat","rel":0,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER ABOVE ELEVENMILE RESERVOIR","usgsStationId":"06695000","dwrFlagB":null,"dwrRowNow":{"v":75.8,"t":"2026-12-06T21:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":75.8,"trExpected":"flat","tfExpected":[31],"tempUnits":["WATTEMP degF"],"normalEntries":1,"normYears":56,"pctExpected":91.16,"pcExpected":"mhigh","medExpected":25,"pcNwis":"norm","medNwis":66,"medDiffPct":-62.12}
- DWR PLAHENCO South Platte River at Henderson, CO: v 371 at 2026-12-07T04:30:00.000Z; {"ok":true,"ageAtBuildMin":4,"tf":null,"tt0":null,"sid":"USGS-06720500","pct":83.34319526627219,"pc":"high","med":186,"nyr":81,"pext":"","v24":326,"tr":"up","rel":0.13803680981595093,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG1","dwrParam":"DISCHRG1","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER AT HENDERSON, CO","usgsStationId":"06720500","dwrFlagB":null,"dwrRowNow":{"v":371,"t":"2026-12-06T21:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":326,"trExpected":"up","normalEntries":1,"normYears":81,"pctExpected":83.34,"pcExpected":"high","medExpected":186,"pcNwis":"high","medNwis":223,"medDiffPct":-16.59}
- DWR PLAKERCO South Platte River near Kersey, CO: v 823 at 2026-12-07T03:30:00.000Z; {"ok":true,"ageAtBuildMin":64,"tf":null,"tt0":null,"sid":"USGS-06754000","pct":74.4927536231884,"pc":"norm","med":654,"nyr":104,"pext":"","v24":947,"tr":"down","rel":-0.13093980992608237,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR KERSEY, CO","usgsStationId":"06754000","dwrFlagB":null,"dwrRowNow":{"v":823,"t":"2026-12-06T20:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":947,"trExpected":"down","normalEntries":1,"normYears":104,"pctExpected":74.49,"pcExpected":"norm","medExpected":654,"pcNwis":"norm","medNwis":798,"medDiffPct":-18.05}
- DWR PLAWELCO South Platte River near Weldona, CO: v 131 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":null,"tt0":null,"sid":"USGS-06758500","pct":21.428571428571427,"pc":"low","med":239,"nyr":55,"pext":"","v24":131,"tr":"flat","rel":0,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR WELDONA, CO","usgsStationId":"06758500","dwrFlagB":null,"dwrRowNow":{"v":131,"t":"2026-12-06T20:45:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":131,"trExpected":"flat","normalEntries":1,"normYears":55,"pctExpected":21.43,"pcExpected":"low","medExpected":239,"pcNwis":"mlow","medNwis":295,"medDiffPct":-18.98}
- DWR PURNINCO Purgatoire River at Ninemile Dam near Higbee: v 5.9 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-07126500","pct":13.718220338983052,"pc":"low","med":22,"nyr":71,"pext":"","v24":4.39,"tr":"up","rel":0.34396355353075186,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"PURGATOIRE RIVER AT NINEMILE DAM NEAR HIGBEE","usgsStationId":"07126500","dwrFlagB":null,"dwrRowNow":{"v":5.9,"t":"2026-12-06T21:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":4.39,"trExpected":"up","normalEntries":1,"normYears":71,"pctExpected":13.72,"pcExpected":"low","medExpected":22,"pcNwis":"low","medNwis":27,"medDiffPct":-18.52}

### nwis-flagged

- USGS USGS-07103780 Monument C ab N.gate Blvd at Usaf Academy, CO: v 4.82 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-07103780","pct":52.38693467336684,"pc":"norm","med":4.63,"nyr":37,"pext":"","v24":4.42,"tr":"flat","rel":0.09049773755656117,"nost":false,"info":[],"latestSeries":1,"apiAtT":"4.82","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"4.82","q":["P","e"],"m":"211202"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"4.82","q":["P","e"],"t":"2026-12-07T04:15:00.000Z"},"v24Expected":4.42,"trExpected":"flat","srcName":"MONUMENT C AB N.GATE BLVD AT USAF ACADEMY, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":37,"pctExpected":52.39,"pcExpected":"norm","medExpected":4.63,"pcNwis":"norm","medNwis":4.6,"medDiffPct":0.65,"q":"ESTIMATED"}
- USGS USGS-07119500 Apishapa River near Fowler, CO: v 5.99 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-07119500","pct":54.40485512920908,"pc":"norm","med":4.865,"nyr":90,"pext":"","v24":5.99,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.99","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"5.99","q":["P","e"],"m":"211335"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"5.99","q":["P","e"],"t":"2026-12-07T04:15:00.000Z"},"v24Expected":5.99,"trExpected":"flat","srcName":"APISHAPA RIVER NEAR FOWLER, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":90,"pctExpected":54.4,"pcExpected":"norm","medExpected":4.87,"pcNwis":"norm","medNwis":4.9,"medDiffPct":-0.71,"q":"ESTIMATED"}
- USGS USGS-09179450 Dolores River near Gateway, CO: v 260 at 2026-12-07T04:00:00.000Z; {"ok":true,"ageAtBuildMin":34,"tf":null,"tt0":null,"sid":"USGS-09179450","pct":95,"pc":"mhigh","med":116,"nyr":12,"pext":"hi","v24":286,"tr":"flat","rel":-0.09090909090909091,"nost":false,"info":[],"latestSeries":1,"apiAtT":"260","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"260","q":["P","e"],"m":"211984"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"260","q":["P","e"],"t":"2026-12-07T04:00:00.000Z"},"v24Expected":286,"trExpected":"flat","srcName":"DOLORES RIVER NEAR GATEWAY, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":12,"pctExpected":95,"pcExpected":"mhigh","medExpected":116,"pcNwis":"mhigh","medNwis":116,"medDiffPct":0,"q":"ESTIMATED"}
- USGS USGS-07105900 Jimmy Camp Creek at Fountain, CO: v 0.54 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":44,"tt0":1796615100000,"sid":"USGS-07105900","pct":6.377952755905513,"pc":"mlow","med":1.315,"nyr":50,"pext":"","v24":0.48,"tr":"flat","rel":0.1250000000000001,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.54","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"0.54","q":["P","e"],"m":"211279"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"0.54","q":["P","e"],"t":"2026-12-07T03:45:00.000Z"},"v24Expected":0.48,"trExpected":"flat","tfExpected":[44],"srcName":"JIMMY CAMP CREEK AT FOUNTAIN, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":50,"pctExpected":6.38,"pcExpected":"mlow","medExpected":1.32,"pcNwis":"mlow","medNwis":1.3,"medDiffPct":1.15,"q":"ESTIMATED"}

### nwis-flagged-now

- USGS USGS-07103780 Monument C ab N.gate Blvd at Usaf Academy, CO: v 4.82 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-07103780","pct":52.38693467336684,"pc":"norm","med":4.63,"nyr":37,"pext":"","v24":4.42,"tr":"flat","rel":0.09049773755656117,"nost":false,"info":[],"latestSeries":1,"apiAtT":"4.82","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"4.82","q":["P","e"],"m":"211202"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"4.82","q":["P","e"],"t":"2026-12-07T04:15:00.000Z"},"v24Expected":4.42,"trExpected":"flat","srcName":"MONUMENT C AB N.GATE BLVD AT USAF ACADEMY, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":37,"pctExpected":52.39,"pcExpected":"norm","medExpected":4.63,"pcNwis":"norm","medNwis":4.6,"medDiffPct":0.65,"q":"ESTIMATED"}
- USGS USGS-07119500 Apishapa River near Fowler, CO: v 5.99 at 2026-12-07T04:15:00.000Z; {"ok":true,"ageAtBuildMin":19,"tf":null,"tt0":null,"sid":"USGS-07119500","pct":54.40485512920908,"pc":"norm","med":4.865,"nyr":90,"pext":"","v24":5.99,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.99","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"5.99","q":["P","e"],"m":"211335"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"5.99","q":["P","e"],"t":"2026-12-07T04:15:00.000Z"},"v24Expected":5.99,"trExpected":"flat","srcName":"APISHAPA RIVER NEAR FOWLER, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":90,"pctExpected":54.4,"pcExpected":"norm","medExpected":4.87,"pcNwis":"norm","medNwis":4.9,"medDiffPct":-0.71,"q":"ESTIMATED"}
- USGS USGS-09179450 Dolores River near Gateway, CO: v 260 at 2026-12-07T04:00:00.000Z; {"ok":true,"ageAtBuildMin":34,"tf":null,"tt0":null,"sid":"USGS-09179450","pct":95,"pc":"mhigh","med":116,"nyr":12,"pext":"hi","v24":286,"tr":"flat","rel":-0.09090909090909091,"nost":false,"info":[],"latestSeries":1,"apiAtT":"260","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"260","q":["P","e"],"m":"211984"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"260","q":["P","e"],"t":"2026-12-07T04:00:00.000Z"},"v24Expected":286,"trExpected":"flat","srcName":"DOLORES RIVER NEAR GATEWAY, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":12,"pctExpected":95,"pcExpected":"mhigh","medExpected":116,"pcNwis":"mhigh","medNwis":116,"medDiffPct":0,"q":"ESTIMATED"}
- USGS USGS-07105900 Jimmy Camp Creek at Fountain, CO: v 0.54 at 2026-12-07T03:45:00.000Z; {"ok":true,"ageAtBuildMin":49,"tf":44,"tt0":1796615100000,"sid":"USGS-07105900","pct":6.377952755905513,"pc":"mlow","med":1.315,"nyr":50,"pext":"","v24":0.48,"tr":"flat","rel":0.1250000000000001,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.54","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"0.54","q":["P","e"],"m":"211279"}],"nwisFlags":["P,e"],"newerNowMin":0,"nwisNow":{"v":"0.54","q":["P","e"],"t":"2026-12-07T03:45:00.000Z"},"v24Expected":0.48,"trExpected":"flat","tfExpected":[44],"srcName":"JIMMY CAMP CREEK AT FOUNTAIN, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":50,"pctExpected":6.38,"pcExpected":"mlow","medExpected":1.32,"pcNwis":"mlow","medNwis":1.3,"medDiffPct":1.15,"q":"ESTIMATED"}

### older-than-6h-at-build

- USGS USGS-07128500 Purgatoire River near Las Animas, CO: v 24.3 at 2026-12-06T16:15:00.000Z; {"ok":true,"ageAtBuildMin":739,"tf":null,"tt0":null,"sid":"USGS-07128500","pct":52.708333333333336,"pc":"norm","med":23,"nyr":87,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"apiAtT":"24.3","nwisAtT":[{"v":"24.3","q":["P"],"m":"211400"}],"newerNowMin":0,"v24Expected":21.9,"trExpected":"up","srcName":"PURGATOIRE RIVER NEAR LAS ANIMAS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":52.71,"pcExpected":"norm","medExpected":23,"pcNwis":"norm","medNwis":27,"medDiffPct":-14.81}
- DWR HOLOUTCO Holbrook Reservoir Outflow: v 0 at 2026-12-06T22:30:00.000Z; {"ok":true,"ageAtBuildMin":364,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"HOLBROOK RESERVOIR OUTFLOW","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0,"t":"2026-12-06T15:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":0,"trExpected":"flat"}
- DWR SOCOUTCO Soda Creek Pond Outlet: v 0.02 at 2026-12-06T07:15:00.000Z; {"ok":true,"ageAtBuildMin":1279,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SODA CREEK POND OUTLET","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0.02,"t":"2026-12-06T00:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":0.02,"trExpected":"flat"}
- DWR SODA15CO Soda Lakes Outlet to Conduit 15: v 0 at 2026-12-06T21:15:00.000Z; {"ok":true,"ageAtBuildMin":439,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SODA LAKES OUTLET TO CONDUIT 15","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0,"t":"2026-12-06T14:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0}

### trend-missing

- USGS USGS-07128500 Purgatoire River near Las Animas, CO: v 24.3 at 2026-12-06T16:15:00.000Z; {"ok":true,"ageAtBuildMin":739,"tf":null,"tt0":null,"sid":"USGS-07128500","pct":52.708333333333336,"pc":"norm","med":23,"nyr":87,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"apiAtT":"24.3","nwisAtT":[{"v":"24.3","q":["P"],"m":"211400"}],"newerNowMin":0,"v24Expected":21.9,"trExpected":"up","srcName":"PURGATOIRE RIVER NEAR LAS ANIMAS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":52.71,"pcExpected":"norm","medExpected":23,"pcNwis":"norm","medNwis":27,"medDiffPct":-14.81}
- DWR ARF259CO Arf Headgate 259 (Wheatridge) : v 0.11 at 2026-12-07T00:15:00.000Z; {"ok":true,"ageAtBuildMin":259,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"ARF HEADGATE 259 (WHEATRIDGE) ","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0.11,"t":"2026-12-06T17:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":0.11,"trExpected":"flat"}
- DWR BP2OUTCO Buchanan Pond 2 Outflow: v 0 at 2026-12-06T23:00:00.000Z; {"ok":true,"ageAtBuildMin":334,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"BUCHANAN POND 2 OUTFLOW","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0,"t":"2026-12-06T16:00:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":0,"trExpected":"flat"}
- DWR HOLOUTCO Holbrook Reservoir Outflow: v 0 at 2026-12-06T22:30:00.000Z; {"ok":true,"ageAtBuildMin":364,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"HOLBROOK RESERVOIR OUTFLOW","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0,"t":"2026-12-06T15:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":0,"trExpected":"flat"}
- DWR SOCOUTCO Soda Creek Pond Outlet: v 0.02 at 2026-12-06T07:15:00.000Z; {"ok":true,"ageAtBuildMin":1279,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SODA CREEK POND OUTLET","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":0.02,"t":"2026-12-06T00:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":0.02,"trExpected":"flat"}

## USGS sites with a good reading the file does not show as current

- USGS-382629104493000 0.00 cfs at 2026-12-07T04:00:00.000Z (P,e), in the file but gray

## DWR and USGS reporting the same station

- BIGDAFCO / USGS-06720990: DWR 37, USGS 42.4 (0 min apart), -12.74%

## DWR station list

```
{
 "keys": [
  "division",
  "waterDistrict",
  "county",
  "stationName",
  "dataSourceAbbrev",
  "dataSource",
  "waterSource",
  "gnisId",
  "streamMile",
  "abbrev",
  "usgsStationId",
  "stationStatus",
  "stationType",
  "structureType",
  "measDateTime",
  "parameter",
  "stage",
  "measValue",
  "units",
  "flagA",
  "flagB",
  "contrArea",
  "drainArea",
  "huc10",
  "utmX",
  "utmY",
  "latitude",
  "longitude",
  "locationAccuracy",
  "wdid",
  "modified",
  "moreInformation",
  "stationPorStart",
  "stationPorEnd",
  "thirdParty"
 ],
 "parameters": {
  "DISCHRG": 519,
  "WLEVEL": 1,
  "null": 18,
  "STORAGE": 14,
  "DISCHRG2": 6,
  "DISCHRG3": 1,
  "DISCHG": 1,
  "DISCHRG1": 6
 },
 "units": {
  "CFS": 533,
  "FT": 1,
  "null": 18,
  "AF": 14
 },
 "timeHasOffset": 566,
 "duplicates": [
  {
   "abbrev": "CHERESCO",
   "rows": [
    {
     "parameter": "DISCHRG",
     "measValue": 0,
     "units": "CFS",
     "measDateTime": "2026-12-06T21:15:00-07:00"
    },
    {
     "parameter": "DISCHRG",
     "measValue": 0,
     "units": "CFS",
     "measDateTime": "2026-12-06T21:15:00-07:00"
    }
   ]
  },
  {
   "abbrev": "FLARESCO",
   "rows": [
    {
     "parameter": "DISCHRG1",
     "measValue": 398,
     "units": "CFS",
     "measDateTime": "2026-12-06T21:15:00-07:00"
    },
    {
     "parameter": "DISCHRG2",
     "measValue": 410,
     "units": "CFS",
     "measDateTime": "2026-12-06T21:15:00-07:00"
    }
   ]
  },
  {
   "abbrev": "HOMOUTCO",
   "rows": [
    {
     "parameter": "DISCHRG",
     "measValue": 1.06,
     "units": "CFS",
     "measDateTime": "2026-12-06T21:00:00-07:00"
    },
    {
     "parameter": "DISCHRG2",
     "measValue": 1.02,
     "units": "CFS",
     "measDateTime": "2026-12-06T21:00:00-07:00"
    }
   ]
  }
 ]
}
```

## Notes


## Requests

- 200 859 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&limit=2000
- 200 1272 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&skipGeometry=true&limit=10000&time=2026-12-07T01:33:54Z/2026-12-07T04:39:00Z
- 200 780 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&skipGeometry=true&limit=10000&time=2026-12-06T01:55:00Z/2026-12-06T05:20:00Z
- 200 129 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-07128500&parameter_code=00060&skipGeometry=true&limit=1000&time=2026-12-05T15:25:00Z/2026-12-06T16:20:00Z
- 200 143 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09115500%2CUSGS-09243900%2CUSGS-07123675%2CUSGS-07126200%2CUSGS-09074500%2CUSGS-07099990%2CUSGS-09075400%2CUSGS-07099235%2CUSGS-07097000%2CUSGS-3…
- 200 216 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09034500%2CUSGS-09246920%2CUSGS-07099080%2CUSGS-09058610%2CUSGS-09259990%2CUSGS-06711545%2CUSGS-06709740%2CUSGS-06710995%2CUSGS-09111500%2CUSGS-0…
- 200 162 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-06759100%2CUSGS-09075700%2CUSGS-06714800%2CUSGS-09246500%2CUSGS-09086970%2CUSGS-385903107210800%2CUSGS-06701550%2CUSGS-09341300%2CUSGS-06752450%2…
- 200 145 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09041400%2CUSGS-09174600%2CUSGS-09166950%2CUSGS-09080400%2CUSGS-09149500%2CUSGS-09050100%2CUSGS-07105820%2CUSGS-09126000%2CUSGS-07137000%2CUSGS-0…
- 200 134 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09066200%2CUSGS-09146020%2CUSGS-09066325%2CUSGS-07104000%2CUSGS-09237500%2CUSGS-09306255%2CUSGS-06719840%2CUSGS-09247600%2CUSGS-06721000%2CUSGS-0…
- 200 865 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-09095500&monitoring_location_id=USGS-09019000&monitoring_location_i…
- 200 1043 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-07106000&monitoring_location_id=USGS-09057500&monitoring_location_i…
- 200 922 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-06714500&monitoring_location_id=USGS-384609106520001&monitoring_loc…
- 200 995 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-07124000&monitoring_location_id=USGS-06720990&monitoring_location_i…
- 200 830 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-09090785&monitoring_location_id=USGS-07106300&monitoring_location_i…
- 200 1003 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-06714215&monitoring_location_id=USGS-09021000&monitoring_location_i…
- 200 135 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-08236500&monitoring_location_id=USGS-08236000&monitoring_location_i…
- 200 104 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-09366500&monitoring_location_id=USGS-07082500&monitoring_location_i…
- 200 109 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-06&end_date=12-06&monitoring_location_id=USGS-08241000&monitoring_location_id=USGS-08243500&monitoring_location_i…
- 200 15622 ms https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-109.100000,36.950000,-105.550000,41.050000&parameterCd=00060,00010&siteStatus=all&period=PT30H
- 200 8238 ms https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-105.550000,36.950000,-102.000000,41.050000&parameterCd=00060,00010&siteStatus=all&period=PT30H
- 200 1131 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09095500,09019000,09371492,393109104464500,09260050,09109000,07096250,09147000,06710247,401723105400000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1128 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06701900,09035500,09073400,09363500,09031600,09060770,09146200,06730500,09132500,06752280&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1125 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07133000,07126300,09026500,09058000,07103800,06720820,09085100,09025000,09047700,09354500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1124 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07079300,09171310,06746110,06713000,09352800,06823000,09152500,06752260,07105490,07137500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1122 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07106000,09057500,09113980,06714400,09359082,09046600,07103797,07105530,09035700,06712000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 0 547 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07103780,09244490,09361500,09151500,07099973,09041400,09174600,09166950,09080400,09149500&statReportType=daily&statTypeCd=all&parameterCd=00060 — fetch failed
- 200 7018 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07103780,09244490,09361500,09151500,07099973,09041400,09174600,09166950,09080400,09149500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1123 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09050100,07105820,09126000,07137000,06716100,09081000,09036000,09067200,07135500,07106510&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1123 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09022000,07103980,09260000,09070500,09015000,383926107593001,07108900,09306242,06827000,06710385&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1120 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06714500,384609106520001,383103106594200,09123450,09147025,06709000,09143500,06708600,09359020,402114105350101&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1125 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09237450,09304500,06716500,06719505,09352900,09119000,09105000,09238900,09304800,06751145&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1127 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09359500,09118450,09172500,09371000,09031700,07099970,09136100,09034250,06741510,06715000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1116 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=384658106521901,07081200,09242500,06711040,382628104493700,09071295,06709910,07105815,09353800,07105600&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1115 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07124000,06720990,09153220,09032100,06713500,09135920,06730200,06711565,09171240,07103703&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1121 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09106150,07116500,09037500,09306290,09050700,09061600,09165000,09032000,09106485,09066300&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1125 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09166500,06614800,07119500,08255500,06720460,07105500,09362520,09171100,09114500,07104905&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1124 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06751150,09067020,07124200,09169500,09342500,09128000,09093500,06730525,09051050,07109500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1122 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09090785,07106300,09076000,06708690,06714360,09349800,394839104570300,07126485,06751490,09304200&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1129 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07130500,06710150,09359010,07103700,09163500,391953108130201,394220106431500,06759500,09306222,07121500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1124 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09034900,09359080,09371010,06718550,07105000,09087500,09251000,09085500,09073300,09177000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1118 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07103970,09358550,09144250,09066000,07103987,09372000,390828108441500,09163492,06724970,09046490&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1124 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06714215,09021000,09358000,09070000,09127000,09066200,09146020,09066325,07104000,09237500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1124 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09306255,06719840,09247600,06721000,06709530,07134180,07105800,09081600,09246200,09085000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1121 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09076300,09025300,07103990,09253000,06708800,07128500,09132960,09179450,09306200,09147500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1123 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09239500,09024000,09065500,401733105392404,09038500,07105900,06719845,09259700,09065100,07124410&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1151 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08236500,08236000,09357500,07096000,07086000,07123000,07117000,07097000,07091500,07093700&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1112 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08284160,06711500,06744000,06729450,06733000,06735500,06739500,07122400,07091015,06752000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1112 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06752500,06720000,07089250,08229500,08226700,08246500,08245000,07114000,08249400,08250000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1119 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09362750,09363200,09363050,08218500,07095000,06738100,07112500,07111000,08238000,09365500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1112 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09366500,07082500,08248000,07126100,09131500,09344400,08214500,09135950,08220500,06759910&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1113 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06701500,06760500,06714000,06696000,06695000,06720500,06754000,06694920,06707500,06707501&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1124 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06708000,06758500,07125000,07126500,07124500,09080300,08223000,09343300,08220000,08251500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1117 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08213500,08221500,08219500,08240000,08217500,08220900,08248500,09077000,06724000,06731000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1094 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08241000,08243500,08240500,08242500,09304115&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 766 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&pageSize=5000
- 200 483 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&fields=abbrev,stationName,stationType,waterSource,usgsStationId,latitude,longitude,measValue,measDateTime,st…
- 200 277 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 267 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 231 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 303 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLEGLKCO,COCREPCO,CRUGULCO,CSMOUTCO,CTWINLCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALIDACO,FILINLCO,FOUBERCO,FOUHARCO,FOUHIGCO,FRNC…
- 200 408 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLEGLKCO,COCREPCO,CRUGULCO,CSMOUTCO,CTWINLCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALIDACO,FILINLCO,FOUBERCO,FOUHARCO,FOUHIGCO,FRNC…
- 200 238 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLEGLKCO,COCREPCO,CRUGULCO,CSMOUTCO,CTWINLCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALIDACO,FILINLCO,FOUBERCO,FOUHARCO,FOUHIGCO,FRNC…
- 200 302 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MFKPRICO,MFKSTMCO,MGCOUTCO,MICWLDCO,MIDSTECO,MORBSCCO,MTNOUTCO,MUDAPRCO,MUDTOOCO,NAVB…
- 200 317 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MFKPRICO,MFKSTMCO,MGCOUTCO,MICWLDCO,MIDSTECO,MORBSCCO,MTNOUTCO,MUDAPRCO,MUDTOOCO,NAVB…
- 200 2701 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MFKPRICO,MFKSTMCO,MGCOUTCO,MICWLDCO,MIDSTECO,MORBSCCO,MTNOUTCO,MUDAPRCO,MUDTOOCO,NAVB…
- 200 304 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJVWLCO,SPRBRNCO,SSVWARCO,STOAVOCO,TARBORCO,TARCOMCO,TIMTIMCO,TMPCRKCO,TOMMYDCO,TROGARCO,WFKCROCO,WINB…
- 200 414 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJVWLCO,SPRBRNCO,SSVWARCO,STOAVOCO,TARBORCO,TARCOMCO,TIMTIMCO,TMPCRKCO,TOMMYDCO,TROGARCO,WFKCROCO,WINB…
- 404 314 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJVWLCO,SPRBRNCO,SSVWARCO,STOAVOCO,TARBORCO,TARCOMCO,TIMTIMCO,TMPCRKCO,TOMMYDCO,TROGARCO,WFKCROCO,WINB… — This URL is properly formatted, but returns zero records from CDSS.
- 200 605 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=1403593B,1403593C,1413796A,2002040A,2002130B,2602000A,70ROUTCO,8003522A,8003526A,ADOAARCO,ADOBARCO,ALABELCO,ALATERCO,ALFFRUCO,ANIHOWCO,AR15…
- 200 401 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=1403593B,1403593C,1413796A,2002040A,2002130B,2602000A,70ROUTCO,8003522A,8003526A,ADOAARCO,ADOBARCO,ALABELCO,ALATERCO,ALFFRUCO,ANIHOWCO,AR15…
- 200 222 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=1403593B,1403593C,1413796A,2002040A,2002130B,2602000A,70ROUTCO,8003522A,8003526A,ADOAARCO,ADOBARCO,ALABELCO,ALATERCO,ALFFRUCO,ANIHOWCO,AR15…
- 200 362 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURAPWCO,AZOTUNNM,BASMOUCO,BASOUTCO,BCACOACO,BCROUTCO,BCRSHECO,BERBBLCO,BERO…
- 200 402 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURAPWCO,AZOTUNNM,BASMOUCO,BASOUTCO,BCACOACO,BCROUTCO,BCRSHECO,BERBBLCO,BERO…
- 200 323 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURAPWCO,AZOTUNNM,BASMOUCO,BASOUTCO,BCACOACO,BCROUTCO,BCRSHECO,BERBBLCO,BERO…
- 200 384 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBCCRCO,CEFAUGCO,CENKNGCO,CHCRNACO,CHECRECO,CHEREDCO,CHERESCO,CHIAUGCO,CHII…
- 200 373 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBCCRCO,CEFAUGCO,CENKNGCO,CHCRNACO,CHECRECO,CHEREDCO,CHERESCO,CHIAUGCO,CHII…
- 200 252 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBCCRCO,CEFAUGCO,CENKNGCO,CHCRNACO,CHECRECO,CHEREDCO,CHERESCO,CHIAUGCO,CHII…
- 200 176 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBCASCO,ERGOUTCO,ERIRGRCO,EV1OUTCO,FALOUTCO,FHLSTACO,FILO…
- 200 410 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBCASCO,ERGOUTCO,ERIRGRCO,EV1OUTCO,FALOUTCO,FHLSTACO,FILO…
- 200 266 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBCASCO,ERGOUTCO,ERIRGRCO,EV1OUTCO,FALOUTCO,FHLSTACO,FILO…
- 200 345 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLOUTCO,HOMOUTCO,HOROUTCO,HP1OUTCO,HRC194CO,HRLAUGCO,HUEB…
- 200 334 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLOUTCO,HOMOUTCO,HOROUTCO,HP1OUTCO,HRC194CO,HRLAUGCO,HUEB…
- 404 376 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLOUTCO,HOMOUTCO,HOROUTCO,HP1OUTCO,HRC194CO,HRLAUGCO,HUEB… — This URL is properly formatted, but returns zero records from CDSS.
- 200 577 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRET1CO,LVROUTCO,MAJVILCO,MANCHICO,MANJACCO,MARSPRCO,MAYV…
- 200 397 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRET1CO,LVROUTCO,MAJVILCO,MANCHICO,MANJACCO,MARSPRCO,MAYV…
- 200 309 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRET1CO,LVROUTCO,MAJVILCO,MANCHICO,MANJACCO,MARSPRCO,MAYV…
- 200 337 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAGEOCO,PLAGRACO,PLAHARCO,PLAH…
- 200 522 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAGEOCO,PLAGRACO,PLAHARCO,PLAH…
- 200 269 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAGEOCO,PLAGRACO,PLAHARCO,PLAH…
- 200 294 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOSFKCO,RIOT…
- 200 322 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOSFKCO,RIOT…
- 200 427 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOSFKCO,RIOT…
- 200 339 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 376 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 285 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 80 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG&startD…
- 200 149 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG&startD…
- 200 74 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=WATTEMP,WATTEMPF,WTTEMP&startDate=12/06/2026%201…
- 200 634 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-06701900&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-11-30T04%3A34%3A00Z%2F..
- 200 123 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-06701900&limit=50
- 200 157 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-09085000&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-11-30T04%3A34%3A00Z%2F..
- 200 120 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-09085000&limit=50
- 200 123 ms https://api.water.noaa.gov/nwps/v1/gauges/GCOC2/stageflow/forecast
- 200 359 ms https://api.water.noaa.gov/nwps/v1/gauges/GWSC2/stageflow/forecast
- 200 192 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-06741510&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-11-30T04%3A34%3A00Z%2F..
- 200 129 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-06741510&limit=50
- 200 143 ms https://api.water.noaa.gov/nwps/v1/gauges/BTLC2/stageflow/forecast
- 200 146 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-09070500&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-11-30T04%3A34%3A00Z%2F..
- 200 126 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-09070500&limit=50
- 200 213 ms https://api.water.noaa.gov/nwps/v1/gauges/EGLC2/stageflow/forecast
- 200 77 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKCANCO&parameter=DISCHRG&startDate=11/29/2026&endDate=12/07/2026&pageSize=5000
- 200 70 ms https://api.water.noaa.gov/nwps/v1/gauges/CNCC2/stageflow/forecast
- 200 77 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKGRNCO&parameter=DISCHRG&startDate=11/29/2026&endDate=12/07/2026&pageSize=5000
- 200 77 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKROCCO&parameter=DISCHRG&startDate=11/29/2026&endDate=12/07/2026&pageSize=5000
- 200 163 ms https://api.water.noaa.gov/nwps/v1/gauges/ARCC2/stageflow/forecast