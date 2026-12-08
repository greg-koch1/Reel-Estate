# Gauge audit, 2026-12-08T03:26:57.644Z

Published file built 2026-12-08T03:26:52.584Z (0 min before this check), date 12-07. Status: {"names":true,"temps":true,"stats":true,"trends":true}.

1164 gauges: 635 USGS (224 current), 529 DWR (379 current). 219 gray gauges whose latest report USGS or DWR flags (ice, off season, equipment...); 5 shown with a note (estimated, zero flow). 289 have a normal-flow class, 79 a water temperature, 587 a trend.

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
 "normalsSites": 291,
 "normalsWanted": 305,
 "nwisRequestsOk": 2,
 "nwisSites": 732,
 "nwisStatSites": 291,
 "nwisStatFail": 0,
 "dwrRows": 566,
 "dwrStations": 563,
 "dwrRowsAsBuilt": 566,
 "dwrRawStations": 489,
 "usgsApiRateLimited": false
}
```

## Issue counts

- class-differs-from-nwis-stats: 6
- few-years: 30
- gray-but-nwis-has-reading: 1
- median-far-from-nwis: 11
- older-than-6h-at-build: 3
- temp-no-nwis-reading-at-time: 5
- trend-missing: 3
- usgs-api-and-nwis-disagree: 1

### class-differs-from-nwis-stats

- USGS USGS-06710247 South Platte River below Union Ave, at Englewood,C: v 19.1 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-06710247","pct":24.20289855072464,"pc":"low","med":28.1,"nyr":30,"pext":"","v24":30,"tr":"down","rel":-0.3633333333333333,"nost":false,"info":[],"latestSeries":1,"apiAtT":"19.1","nwisAtT":[{"v":"19.1","q":["P"],"m":"210901"}],"newerNowMin":0,"v24Expected":30,"trExpected":"down","srcName":"SOUTH PLATTE RIVER BELOW UNION AVE, AT ENGLEWOOD,C","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":30,"pctExpected":24.2,"pcExpected":"low","medExpected":28.1,"pcNwis":"norm","medNwis":28,"medDiffPct":0.36}
- USGS USGS-401723105400000 Andrews Creek-Loch Vale-Rmnp: v 0.26 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-401723105400000","pct":79.28571428571429,"pc":"high","med":0.2,"nyr":20,"pext":"","v24":0.26,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.26","nwisAtT":[{"v":"0.26","q":["P"],"m":"212512"}],"newerNowMin":0,"v24Expected":0.26,"trExpected":"flat","srcName":"ANDREWS CREEK-LOCH VALE-RMNP","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":20,"pctExpected":79.29,"pcExpected":"high","medExpected":0.2,"pcNwis":"norm","medNwis":0.21,"medDiffPct":-4.76}
- USGS USGS-07105530 Fountain Cr blw Janitell Rd blw Colo. Springs, CO: v 51.1 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":50,"tt0":1796697900000,"sid":"USGS-07105530","pct":24.500000000000007,"pc":"low","med":69.4,"nyr":37,"pext":"","v24":103,"tr":"down","rel":-0.503883495145631,"nost":false,"info":[],"latestSeries":1,"apiAtT":"51.1","nwisAtT":[{"v":"51.1","q":["P"],"m":"211262"}],"newerNowMin":0,"v24Expected":103,"trExpected":"down","tfExpected":[50],"srcName":"FOUNTAIN CR BLW JANITELL RD BLW COLO. SPRINGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":37,"pctExpected":24.5,"pcExpected":"low","medExpected":69.4,"pcNwis":"norm","medNwis":69,"medDiffPct":0.58}
- DWR PLAHARCO South Platte River above Elevenmile Reservoir: v 71.6 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":32,"tt0":1796697000000,"sid":"USGS-06695000","pct":89.81538461538462,"pc":"high","med":25,"nyr":56,"pext":"","v24":74.4,"tr":"flat","rel":-0.037634408602150685,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER ABOVE ELEVENMILE RESERVOIR","usgsStationId":"06695000","dwrFlagB":null,"dwrRowNow":{"v":71.6,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":74.4,"trExpected":"flat","tfExpected":[32],"tempUnits":["WATTEMP degF"],"normalEntries":1,"normYears":56,"pctExpected":89.82,"pcExpected":"high","medExpected":25,"pcNwis":"norm","medNwis":67,"medDiffPct":-62.69}
- DWR PLAHENCO South Platte River at Henderson, CO: v 291 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":null,"tt0":null,"sid":"USGS-06720500","pct":76.72215843857634,"pc":"high","med":189,"nyr":81,"pext":"","v24":363,"tr":"down","rel":-0.19834710743801653,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG1","dwrParam":"DISCHRG1","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER AT HENDERSON, CO","usgsStationId":"06720500","dwrFlagB":null,"dwrRowNow":{"v":291,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":363,"trExpected":"down","normalEntries":1,"normYears":81,"pctExpected":76.72,"pcExpected":"high","medExpected":189,"pcNwis":"norm","medNwis":230,"medDiffPct":-17.83}
- DWR PLAWELCO South Platte River near Weldona, CO: v 128 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-06758500","pct":19.76744186046512,"pc":"low","med":227,"nyr":55,"pext":"","v24":131,"tr":"flat","rel":-0.022900763358778626,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR WELDONA, CO","usgsStationId":"06758500","dwrFlagB":null,"dwrRowNow":{"v":128,"t":"2026-12-07T19:45:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":131,"trExpected":"flat","normalEntries":1,"normYears":55,"pctExpected":19.77,"pcExpected":"low","medExpected":227,"pcNwis":"mlow","medNwis":295,"medDiffPct":-23.05}

### few-years

- USGS USGS-06751145 N Fk Cache la Poudre R abv Halligan Res nr Va Dale: v 5.24 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":null,"tt0":null,"sid":"USGS-06751145","pct":12.5,"pc":"low","med":15.2,"nyr":6,"pext":"lo","v24":10.3,"tr":"down","rel":-0.4912621359223301,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.24","nwisAtT":[{"v":"5.24","q":["P"],"m":"272996"}],"newerNowMin":0,"v24Expected":10.3,"trExpected":"down","srcName":"N FK CACHE LA POUDRE R ABV HALLIGAN RES NR VA DALE","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":6,"pctExpected":12.5,"pcExpected":"low","medExpected":15.2}
- USGS USGS-09090785 Divide Creek near Silt, CO: v 1.86 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":null,"tt0":null,"sid":"USGS-09090785","pct":12.5,"pc":"low","med":6.345,"nyr":4,"pext":"lo","v24":2.32,"tr":"flat","rel":-0.1982758620689654,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.86","nwisAtT":[{"v":"1.86","q":["P"],"m":"315712"}],"newerNowMin":0,"v24Expected":2.32,"trExpected":"flat","srcName":"DIVIDE CREEK NEAR SILT, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":12.5,"pcExpected":"low","medExpected":6.35}
- USGS USGS-09135920 Leroux Creek above Mouth near Hotchkiss, CO: v 8 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-09135920","pct":41.36636636636637,"pc":"norm","med":8.575,"nyr":4,"pext":"","v24":10,"tr":"down","rel":-0.2,"nost":false,"info":[],"latestSeries":1,"apiAtT":"8.00","nwisAtT":[{"v":"8.00","q":["P"],"m":"314872"}],"newerNowMin":0,"v24Expected":10,"trExpected":"down","srcName":"LEROUX CREEK ABOVE MOUTH NEAR HOTCHKISS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":41.37,"pcExpected":"norm","medExpected":8.57}
- USGS USGS-09031600 Vasquez Diversion 3 nr Winter Park, CO: v 4.67 at 2026-12-08T02:25:00.000Z; {"ok":true,"ageAtBuildMin":62,"tf":null,"tt0":null,"sid":"USGS-09031600","pct":12.5,"pc":"low","med":6.6,"nyr":5,"pext":"lo","v24":4.67,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"4.67","nwisAtT":[{"v":"4.67","q":["P"],"m":"290411"}],"newerNowMin":0,"v24Expected":4.67,"trExpected":"flat","srcName":"VASQUEZ DIVERSION 3 NR WINTER PARK, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":12.5,"pcExpected":"low","medExpected":6.6}
- USGS USGS-07103987 Cottonwood Ck at Union Blvd, at Colo Springs, CO: v 3.04 at 2026-12-08T03:05:00.000Z; {"ok":true,"ageAtBuildMin":22,"tf":null,"tt0":null,"sid":"USGS-07103987","pct":87.5,"pc":"high","med":2.515,"nyr":8,"pext":"hi","v24":2.05,"tr":"flat","rel":0.48292682926829283,"nost":false,"info":[],"latestSeries":1,"apiAtT":"3.04","nwisAtT":[{"v":"3.04","q":["P"],"m":"227442"}],"newerNowMin":0,"v24Expected":2.05,"trExpected":"flat","srcName":"COTTONWOOD CK AT UNION BLVD, AT COLO SPRINGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":87.5,"pcExpected":"high","medExpected":2.52}
- USGS USGS-07105815 Clover Ditch Drain at Quinn St nr Widefield, CO: v 1.25 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":27,"tf":45,"tt0":1796698800000,"sid":"USGS-07105815","pct":76.42857142857143,"pc":"high","med":0.93,"nyr":9,"pext":"","v24":1.25,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.25","nwisAtT":[{"v":"1.25","q":["P"],"m":"249747"}],"newerNowMin":0,"v24Expected":1.25,"trExpected":"flat","tfExpected":[45],"srcName":"CLOVER DITCH DRAIN AT QUINN ST NR WIDEFIELD, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":9,"pctExpected":76.43,"pcExpected":"high","medExpected":0.93,"pcNwis":"high","medNwis":0.93,"medDiffPct":0}
- USGS USGS-391953108130201 Roan Creek at de Beque, CO: v 8.5 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":72,"tf":null,"tt0":null,"sid":"USGS-391953108130201","pct":28.320715760495524,"pc":"norm","med":14.8,"nyr":5,"pext":"","v24":9.19,"tr":"flat","rel":-0.07508161044613705,"nost":false,"info":[],"latestSeries":1,"apiAtT":"8.50","nwisAtT":[{"v":"8.50","q":["P"],"m":"285849"}],"newerNowMin":0,"v24Expected":9.19,"trExpected":"flat","srcName":"ROAN CREEK AT DE BEQUE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":28.32,"pcExpected":"norm","medExpected":14.8}
- USGS USGS-09071295 Grizzly Creek nr Grizzly Lake nr Glenwood Spgs, CO: v 1.44 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":27,"tf":null,"tt0":null,"sid":"USGS-09071295","pct":87.5,"pc":"high","med":0.455,"nyr":4,"pext":"hi","v24":1.44,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.44","nwisAtT":[{"v":"1.44","q":["P"],"m":"316855"}],"newerNowMin":0,"v24Expected":1.44,"trExpected":"flat","srcName":"GRIZZLY CREEK NR GRIZZLY LAKE NR GLENWOOD SPGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":87.5,"pcExpected":"high","medExpected":0.46}
- USGS USGS-383103106594200 Gunnison River at Cnty Rd 32 below Gunnison, CO: v 376 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":null,"tt0":null,"sid":"USGS-383103106594200","pct":95,"pc":"mhigh","med":321,"nyr":9,"pext":"hi","v24":337,"tr":"up","rel":0.11572700296735905,"nost":false,"info":[],"latestSeries":1,"apiAtT":"376","nwisAtT":[{"v":"376","q":["P"],"m":"220785"}],"newerNowMin":0,"v24Expected":337,"trExpected":"up","srcName":"GUNNISON RIVER AT CNTY RD 32 BELOW GUNNISON, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":9,"pctExpected":95,"pcExpected":"mhigh","medExpected":321,"pcNwis":"mhigh","medNwis":321,"medDiffPct":0}
- USGS USGS-09352800 Los Pinos R abv Vallecito Res nr Bayfield, CO: v 151 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-09352800","pct":87.5,"pc":"high","med":38.25,"nyr":8,"pext":"hi","v24":146,"tr":"flat","rel":0.03424657534246575,"nost":false,"info":[],"latestSeries":1,"apiAtT":"151","nwisAtT":[{"v":"151","q":["P"],"m":"228520"}],"newerNowMin":0,"v24Expected":146,"trExpected":"flat","srcName":"LOS PINOS R ABV VALLECITO RES NR BAYFIELD, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":87.5,"pcExpected":"high","medExpected":38.25}
- USGS USGS-09163492 Salt Creek near Mouth near Mack, CO: v 17.1 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":27,"tf":null,"tt0":null,"sid":"USGS-09163492","pct":52.00698080279233,"pc":"norm","med":15.95,"nyr":4,"pext":"","v24":17.5,"tr":"flat","rel":-0.022857142857142777,"nost":false,"info":[],"latestSeries":1,"apiAtT":"17.1","nwisAtT":[{"v":"17.1","q":["P"],"m":"289897"}],"newerNowMin":0,"v24Expected":17.5,"trExpected":"flat","srcName":"SALT CREEK NEAR MOUTH NEAR MACK, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":52.01,"pcExpected":"norm","medExpected":15.95}
- USGS USGS-07106510 Fountain Creek at 8Th Street at Pueblo, CO: v 144 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":null,"tt0":null,"sid":"USGS-07106510","pct":87.5,"pc":"high","med":127,"nyr":3,"pext":"hi","v24":114,"tr":"up","rel":0.2631578947368421,"nost":false,"info":[],"latestSeries":1,"apiAtT":"144","nwisAtT":[{"v":"144","q":["P"],"m":"329154"}],"newerNowMin":0,"v24Expected":114,"trExpected":"up","srcName":"FOUNTAIN CREEK AT 8TH STREET AT PUEBLO, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":3,"pctExpected":87.5,"pcExpected":"high","medExpected":127}
- USGS USGS-06719845 Little Dry Crk blw Federal Blvd at Westminster, CO: v 1 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":null,"tt0":null,"sid":"USGS-06719845","pct":58.07291666666667,"pc":"norm","med":0.69,"nyr":7,"pext":"","v24":4.02,"tr":"down","rel":-0.7512437810945274,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.00","nwisAtT":[{"v":"1.00","q":["P"],"m":"246162"}],"newerNowMin":0,"v24Expected":4.02,"trExpected":"down","srcName":"LITTLE DRY CRK BLW FEDERAL BLVD AT WESTMINSTER, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":7,"pctExpected":58.07,"pcExpected":"norm","medExpected":0.69}
- USGS USGS-06708690 West Plum Creek at Sedalia, CO: v 0.08 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":null,"tt0":null,"sid":"USGS-06708690","pct":12.5,"pc":"low","med":1.74,"nyr":6,"pext":"lo","v24":0,"tr":"flat","rel":1,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.08","nwisAtT":[{"v":"0.08","q":["P"],"m":"210874"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"WEST PLUM CREEK AT SEDALIA, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":6,"pctExpected":12.5,"pcExpected":"low","medExpected":1.74}
- USGS USGS-09076300 Roaring Fork River blw Maroon Creek nr Aspen, CO: v 84.4 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":27,"tf":null,"tt0":null,"sid":"USGS-09076300","pct":12.5,"pc":"low","med":93.85,"nyr":8,"pext":"lo","v24":91.6,"tr":"flat","rel":-0.07860262008733612,"nost":false,"info":[],"latestSeries":1,"apiAtT":"84.4","nwisAtT":[{"v":"84.4","q":["P"],"m":"247334"}],"newerNowMin":0,"v24Expected":91.6,"trExpected":"flat","srcName":"ROARING FORK RIVER BLW MAROON CREEK NR ASPEN, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":12.5,"pcExpected":"low","medExpected":93.85}

### gray-but-nwis-has-reading

- USGS USGS-382629104493000 Turkey C East Seep bl Teller Res nr Stone City, CO: v null at 2026-12-08T03:00:00.000Z; {"ok":false,"ageAtBuildMin":27,"tf":null,"tt0":null,"sid":"USGS-382629104493000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"0.00","t":"2026-12-08T03:00:00.000Z","q":["P","e"]},"nwisLast":{"v":"0.00","q":["P","e"],"t":"2026-12-08T03:00:00.000Z"},"srcName":"TURKEY C EAST SEEP BL TELLER RES NR STONE CITY, CO","llDiffM":0,"state":"Colorado","q":"DRY,ESTIMATED"}

### median-far-from-nwis

- USGS USGS-07128500 Purgatoire River near Las Animas, CO: v 24.3 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":null,"tt0":null,"sid":"USGS-07128500","pct":50.625,"pc":"norm","med":24,"nyr":87,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"apiAtT":"24.3","nwisAtT":[{"v":"24.3","q":["P"],"m":"211400"}],"newerNowMin":0,"srcName":"PURGATOIRE RIVER NEAR LAS ANIMAS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":50.63,"pcExpected":"norm","medExpected":24,"pcNwis":"norm","medNwis":21,"medDiffPct":14.29}
- USGS USGS-07124000 Arkansas River at Las Animas, CO: v 84.9 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":37,"tt0":1796697900000,"sid":"USGS-07124000","pct":43.3203125,"pc":"norm","med":102,"nyr":87,"pext":"","v24":76.5,"tr":"up","rel":0.10980392156862752,"nost":false,"info":[],"latestSeries":1,"apiAtT":"84.9","nwisAtT":[{"v":"84.9","q":["P"],"m":"211357"}],"newerNowMin":0,"v24Expected":76.5,"trExpected":"up","tfExpected":[37],"srcName":"ARKANSAS RIVER AT LAS ANIMAS, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":43.32,"pcExpected":"norm","medExpected":102,"pcNwis":"norm","medNwis":126,"medDiffPct":-19.05}
- USGS USGS-07116500 Huerfano River near Boone, CO: v 5.11 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-07116500","pct":54.00212314225053,"pc":"norm","med":3.2249999999999996,"nyr":50,"pext":"","v24":5.11,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.11","nwisAtT":[{"v":"5.11","q":["P"],"m":"211331"}],"newerNowMin":0,"v24Expected":5.11,"trExpected":"flat","srcName":"HUERFANO RIVER NEAR BOONE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":50,"pctExpected":54,"pcExpected":"norm","medExpected":3.22,"pcNwis":"norm","medNwis":1.7,"medDiffPct":89.71}
- USGS USGS-09147500 Uncompahgre River at Colona, CO: v 161 at 2026-12-08T03:05:00.000Z; {"ok":true,"ageAtBuildMin":22,"tf":42,"tt0":1796699100000,"sid":"USGS-09147500","pct":97.5,"pc":"mhigh","med":82,"nyr":114,"pext":"hi","v24":183,"tr":"down","rel":-0.12021857923497267,"nost":false,"info":[],"latestSeries":1,"apiAtT":"161","nwisAtT":[{"v":"161","q":["P"],"m":"211916"}],"newerNowMin":0,"v24Expected":183,"trExpected":"down","tfExpected":[42],"srcName":"UNCOMPAHGRE RIVER AT COLONA, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":114,"pctExpected":97.5,"pcExpected":"mhigh","medExpected":82,"pcNwis":"mhigh","medNwis":63,"medDiffPct":30.16}
- USGS USGS-06827000 Sf Republican R nr Co-Ks St Line, Ks: v 0 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-06827000","pct":2.5,"pc":"mlow","med":6.69,"nyr":35,"pext":"lo","v24":0,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"56187"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"SF REPUBLICAN R NR CO-KS ST LINE, KS","llDiffM":0,"state":"Kansas","normalEntries":1,"normYears":35,"pctExpected":2.5,"pcExpected":"mlow","medExpected":6.69,"pcNwis":"mlow","medNwis":5.3,"medDiffPct":26.23}
- DWR ARKLAJCO Arkansas River at la Junta, CO: v 43.9 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":null,"tt0":null,"sid":"USGS-07123000","pct":38.203125,"pc":"norm","med":59,"nyr":95,"pext":"","v24":56.4,"tr":"down","rel":-0.22163120567375888,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"ARKANSAS RIVER AT LA JUNTA, CO","usgsStationId":"07123000","dwrFlagB":null,"dwrRowNow":{"v":43.9,"t":"2026-12-07T20:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":56.4,"trExpected":"down","normalEntries":1,"normYears":95,"pctExpected":38.2,"pcExpected":"norm","medExpected":59,"pcNwis":"norm","medNwis":93,"medDiffPct":-36.56}
- DWR PLAHARCO South Platte River above Elevenmile Reservoir: v 71.6 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":32,"tt0":1796697000000,"sid":"USGS-06695000","pct":89.81538461538462,"pc":"high","med":25,"nyr":56,"pext":"","v24":74.4,"tr":"flat","rel":-0.037634408602150685,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER ABOVE ELEVENMILE RESERVOIR","usgsStationId":"06695000","dwrFlagB":null,"dwrRowNow":{"v":71.6,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":74.4,"trExpected":"flat","tfExpected":[32],"tempUnits":["WATTEMP degF"],"normalEntries":1,"normYears":56,"pctExpected":89.82,"pcExpected":"high","medExpected":25,"pcNwis":"norm","medNwis":67,"medDiffPct":-62.69}
- DWR PLAHENCO South Platte River at Henderson, CO: v 291 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":null,"tt0":null,"sid":"USGS-06720500","pct":76.72215843857634,"pc":"high","med":189,"nyr":81,"pext":"","v24":363,"tr":"down","rel":-0.19834710743801653,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG1","dwrParam":"DISCHRG1","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER AT HENDERSON, CO","usgsStationId":"06720500","dwrFlagB":null,"dwrRowNow":{"v":291,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":363,"trExpected":"down","normalEntries":1,"normYears":81,"pctExpected":76.72,"pcExpected":"high","medExpected":189,"pcNwis":"norm","medNwis":230,"medDiffPct":-17.83}
- DWR PLAKERCO South Platte River near Kersey, CO: v 812 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":57,"tf":null,"tt0":null,"sid":"USGS-06754000","pct":73.30226364846871,"pc":"norm","med":637,"nyr":104,"pext":"","v24":828,"tr":"flat","rel":-0.01932367149758454,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR KERSEY, CO","usgsStationId":"06754000","dwrFlagB":null,"dwrRowNow":{"v":812,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":828,"trExpected":"flat","normalEntries":1,"normYears":104,"pctExpected":73.3,"pcExpected":"norm","medExpected":637,"pcNwis":"norm","medNwis":782,"medDiffPct":-18.54}
- DWR PLAWELCO South Platte River near Weldona, CO: v 128 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":42,"tf":null,"tt0":null,"sid":"USGS-06758500","pct":19.76744186046512,"pc":"low","med":227,"nyr":55,"pext":"","v24":131,"tr":"flat","rel":-0.022900763358778626,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR WELDONA, CO","usgsStationId":"06758500","dwrFlagB":null,"dwrRowNow":{"v":128,"t":"2026-12-07T19:45:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":131,"trExpected":"flat","normalEntries":1,"normYears":55,"pctExpected":19.77,"pcExpected":"low","medExpected":227,"pcNwis":"mlow","medNwis":295,"medDiffPct":-23.05}
- DWR PURNINCO Purgatoire River at Ninemile Dam near Higbee: v 5.9 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":null,"tt0":null,"sid":"USGS-07126500","pct":15.450310559006212,"pc":"low","med":20,"nyr":71,"pext":"","v24":6.35,"tr":"flat","rel":-0.07086614173228335,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"PURGATOIRE RIVER AT NINEMILE DAM NEAR HIGBEE","usgsStationId":"07126500","dwrFlagB":null,"dwrRowNow":{"v":5.9,"t":"2026-12-07T20:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":6.35,"trExpected":"flat","normalEntries":1,"normYears":71,"pctExpected":15.45,"pcExpected":"low","medExpected":20,"pcNwis":"low","medNwis":25,"medDiffPct":-20}

### older-than-6h-at-build

- USGS USGS-07103800 West Monument Creek at U.s. Air Force Academy, CO: v 2.41 at 2026-12-07T12:45:00.000Z; {"ok":true,"ageAtBuildMin":882,"tf":null,"tt0":null,"sid":"USGS-07103800","pct":75.58565153733528,"pc":"high","med":0.615,"nyr":56,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":["NWIS marks it estimated, and the card says so"],"latestSeries":1,"apiAtT":"2.41","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"2.41","q":["P","e"],"m":"211210"}],"newerNowMin":0,"v24Expected":2.41,"trExpected":"flat","srcName":"WEST MONUMENT CREEK AT U.S. AIR FORCE ACADEMY, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":56,"pctExpected":75.59,"pcExpected":"high","medExpected":0.62,"pcNwis":"high","medNwis":0.61,"medDiffPct":0.82,"q":"ESTIMATED"}
- USGS USGS-384609106520001 East River Number 1 Ditch Flume 2 abv Hwy 135, CO: v 0 at 2026-12-07T13:45:00.000Z; {"ok":true,"ageAtBuildMin":822,"tf":null,"tt0":null,"sid":"USGS-384609106520001","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":true,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"349335"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"EAST RIVER NUMBER 1 DITCH FLUME 2 ABV HWY 135, CO","llDiffM":0,"state":"Colorado","normalEntries":0}
- DWR BERBBLCO Bear River below Bear Lake: v 2.3 at 2026-12-07T07:15:00.000Z; {"ok":true,"ageAtBuildMin":1212,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"BEAR RIVER BELOW BEAR LAKE","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":2.3,"t":"2026-12-07T00:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":2.3,"trExpected":"flat"}

### temp-no-nwis-reading-at-time

- USGS USGS-09027100 Fraser River at Tabernash, CO: v null at 2026-11-01T07:15:00.000Z; {"ok":false,"ageAtBuildMin":53052,"tf":32,"tt0":1796699700000,"sid":"USGS-09027100","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["gray: USGS flags the latest report SEASONAL"],"latestSeries":1,"srcName":"FRASER RIVER AT TABERNASH, CO","llDiffM":0,"state":"Colorado","q":"SEASONAL"}
- USGS USGS-402114105350101 Big Thompson bl Moraine Park nr Estes Park, CO: v 4.04 at 2026-12-08T03:20:00.000Z; {"ok":true,"ageAtBuildMin":7,"tf":32,"tt0":1796700000000,"sid":"USGS-402114105350101","pct":6.578549848942599,"pc":"mlow","med":6.67,"nyr":27,"pext":"","v24":2.19,"tr":"up","rel":0.8447488584474886,"nost":false,"info":["no NWIS reading at the published time"],"latestSeries":1,"apiAtT":"4.04","newerNowMin":0,"v24Expected":2.19,"trExpected":"up","srcName":"BIG THOMPSON BL MORAINE PARK NR ESTES PARK, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":27,"pctExpected":6.58,"pcExpected":"mlow","medExpected":6.67,"pcNwis":"mlow","medNwis":6.7,"medDiffPct":-0.45}
- USGS USGS-09050700 Blue River below Dillon, CO: v 63 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":41,"tt0":1796699700000,"sid":"USGS-09050700","pct":28.165938864628817,"pc":"norm","med":78,"nyr":66,"pext":"","v24":63,"tr":"flat","rel":0,"nost":false,"info":["no NWIS reading at the published time"],"latestSeries":1,"apiAtT":"63.0","newerNowMin":0,"v24Expected":63,"trExpected":"flat","srcName":"BLUE RIVER BELOW DILLON, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":66,"pctExpected":28.17,"pcExpected":"norm","medExpected":78,"pcNwis":"norm","medNwis":78,"medDiffPct":0}
- USGS USGS-09095500 Colorado River near Cameo, CO: v 1050 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":38,"tt0":1796699700000,"sid":"USGS-09095500","pct":2.5,"pc":"mlow","med":1640,"nyr":93,"pext":"lo","v24":1130,"tr":"flat","rel":-0.07079646017699115,"nost":false,"info":["no NWIS reading at the published time"],"latestSeries":1,"apiAtT":"1050","newerNowMin":0,"v24Expected":1130,"trExpected":"flat","srcName":"COLORADO RIVER NEAR CAMEO, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":93,"pctExpected":2.5,"pcExpected":"mlow","medExpected":1640,"pcNwis":"mlow","medNwis":1640,"medDiffPct":0}
- USGS USGS-07109500 Arkansas River near Avondale, CO: v 302 at 2026-12-08T03:15:00.000Z; {"ok":true,"ageAtBuildMin":12,"tf":44,"tt0":1796699700000,"sid":"USGS-07109500","pct":33.734939759036145,"pc":"norm","med":329,"nyr":73,"pext":"","v24":317,"tr":"flat","rel":-0.0473186119873817,"nost":false,"info":["no NWIS reading at the published time"],"latestSeries":1,"apiAtT":"302","newerNowMin":0,"v24Expected":317,"trExpected":"flat","srcName":"ARKANSAS RIVER NEAR AVONDALE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":73,"pctExpected":33.73,"pcExpected":"norm","medExpected":329,"pcNwis":"norm","medNwis":304,"medDiffPct":8.22}

### trend-missing

- USGS USGS-07103800 West Monument Creek at U.s. Air Force Academy, CO: v 2.41 at 2026-12-07T12:45:00.000Z; {"ok":true,"ageAtBuildMin":882,"tf":null,"tt0":null,"sid":"USGS-07103800","pct":75.58565153733528,"pc":"high","med":0.615,"nyr":56,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":["NWIS marks it estimated, and the card says so"],"latestSeries":1,"apiAtT":"2.41","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"2.41","q":["P","e"],"m":"211210"}],"newerNowMin":0,"v24Expected":2.41,"trExpected":"flat","srcName":"WEST MONUMENT CREEK AT U.S. AIR FORCE ACADEMY, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":56,"pctExpected":75.59,"pcExpected":"high","medExpected":0.62,"pcNwis":"high","medNwis":0.61,"medDiffPct":0.82,"q":"ESTIMATED"}
- USGS USGS-384609106520001 East River Number 1 Ditch Flume 2 abv Hwy 135, CO: v 0 at 2026-12-07T13:45:00.000Z; {"ok":true,"ageAtBuildMin":822,"tf":null,"tt0":null,"sid":"USGS-384609106520001","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":true,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"349335"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"EAST RIVER NUMBER 1 DITCH FLUME 2 ABV HWY 135, CO","llDiffM":0,"state":"Colorado","normalEntries":0}
- DWR BERBBLCO Bear River below Bear Lake: v 2.3 at 2026-12-07T07:15:00.000Z; {"ok":true,"ageAtBuildMin":1212,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"BEAR RIVER BELOW BEAR LAKE","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":2.3,"t":"2026-12-07T00:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":2.3,"trExpected":"flat"}

### usgs-api-and-nwis-disagree

- USGS USGS-06712000 Cherry Creek near Franktown, CO: v null at 2026-12-08T03:00:00.000Z; {"ok":false,"ageAtBuildMin":27,"tf":null,"tt0":null,"sid":"USGS-06712000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"2.04","t":"2026-12-08T03:00:00.000Z","q":["P","e"]},"nwisLast":{"v":"2.04","q":["P","e"],"t":"2026-12-08T03:00:00.000Z"},"srcName":"CHERRY CREEK NEAR FRANKTOWN, CO.","llDiffM":0,"state":"Colorado","q":"ESTIMATED,ICE"}

## USGS sites with a good reading the file does not show as current

- USGS-06714400 3.21 cfs at 2026-12-07T05:10:00.000Z (P), in the file but gray
- USGS-06716100 10.2 cfs at 2026-12-07T09:30:00.000Z (P), in the file but gray
- USGS-09118450 32.1 cfs at 2026-12-07T08:30:00.000Z (P), in the file but gray
- USGS-09237450 33.7 cfs at 2026-12-07T04:30:00.000Z (P), in the file but gray
- USGS-09239500 55.6 cfs at 2026-12-07T06:45:00.000Z (P), in the file but gray
- USGS-09255000 9.75 cfs at 2026-12-07T06:45:00.000Z (P), in the file but gray
- USGS-09259700 89.7 cfs at 2026-12-07T07:00:00.000Z (P), in the file but gray
- USGS-09359010 26.0 cfs at 2026-12-07T06:00:00.000Z (P), in the file but gray
- USGS-06712000 2.04 cfs at 2026-12-08T03:00:00.000Z (P,e), in the file but gray
- USGS-382629104493000 0.00 cfs at 2026-12-08T03:00:00.000Z (P,e), in the file but gray

## DWR and USGS reporting the same station

- BIGDAFCO / USGS-06720990: DWR 23.3, USGS 31.3 (0 min apart), -25.56%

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
     "measDateTime": "2026-12-07T19:15:00-07:00"
    },
    {
     "parameter": "DISCHRG",
     "measValue": 0,
     "units": "CFS",
     "measDateTime": "2026-12-07T19:15:00-07:00"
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
     "measDateTime": "2026-12-07T20:15:00-07:00"
    },
    {
     "parameter": "DISCHRG2",
     "measValue": 411,
     "units": "CFS",
     "measDateTime": "2026-12-07T20:15:00-07:00"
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
     "measDateTime": "2026-12-07T20:00:00-07:00"
    },
    {
     "parameter": "DISCHRG2",
     "measValue": 1.02,
     "units": "CFS",
     "measDateTime": "2026-12-07T20:00:00-07:00"
    }
   ]
  }
 ]
}
```

## Notes


## Requests

- 200 663 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&limit=2000
- 200 468 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&skipGeometry=true&limit=10000&time=2026-12-08T00:26:52Z/2026-12-08T03:31:57Z
- 200 515 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&skipGeometry=true&limit=10000&time=2026-12-07T01:10:00Z/2026-12-07T04:10:00Z
- 200 95 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-07103800&parameter_code=00060&skipGeometry=true&limit=1000&time=2026-12-06T11:55:00Z/2026-12-07T12:50:00Z
- 200 99 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-384609106520001&parameter_code=00060&skipGeometry=true&limit=1000&time=2026-12-06T12:55:00Z/2026-12-07T13:50:00Z
- 200 126 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09243900%2CUSGS-07123675%2CUSGS-09074500%2CUSGS-07099990%2CUSGS-07103792%2CUSGS-09075400%2CUSGS-07099235%2CUSGS-07097000%2CUSGS-395331105134400%2…
- 200 127 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09355000%2CUSGS-07105920%2CUSGS-09035800%2CUSGS-06726900%2CUSGS-09073721%2CUSGS-09246500%2CUSGS-401530105475401%2CUSGS-09072550%2CUSGS-07087200%2…
- 200 314 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09126000%2CUSGS-09370600%2CUSGS-09113500%2CUSGS-06727500%2CUSGS-09019500%2CUSGS-09033300%2CUSGS-07105928%2CUSGS-09073890%2CUSGS-401707105395000%2…
- 200 131 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-07105800%2CUSGS-07108900%2CUSGS-07103700%2CUSGS-06708800%2CUSGS-06710247%2CUSGS-09071295%2CUSGS-06759500%2CUSGS-09070000%2CUSGS-07103800%2CUSGS-0…
- 200 100 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09076000%2CUSGS-09076300%2CUSGS-09067020%2CUSGS-09304500%2CUSGS-09067200%2CUSGS-06741510%2CUSGS-09066000%2CUSGS-401733105392404%2CUSGS-09019000%2…
- 200 809 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09362520&monitoring_location_id=USGS-09172500&monitoring_location_i…
- 200 791 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-07108900&monitoring_location_id=USGS-07103700&monitoring_location_i…
- 200 622 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-06614800&monitoring_location_id=USGS-09034250&monitoring_location_i…
- 200 703 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09169500&monitoring_location_id=USGS-07103970&monitoring_location_i…
- 200 628 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09015000&monitoring_location_id=USGS-07124410&monitoring_location_i…
- 200 787 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09073400&monitoring_location_id=USGS-382628104493700&monitoring_loc…
- 200 68 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-07122400&monitoring_location_id=USGS-07091015&monitoring_location_i…
- 200 69 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-06707501&monitoring_location_id=USGS-06708000&monitoring_location_i…
- 200 23872 ms https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-109.100000,36.950000,-105.550000,41.050000&parameterCd=00060,00010&siteStatus=all&period=PT30H
- 200 10959 ms https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-105.550000,36.950000,-102.000000,41.050000&parameterCd=00060,00010&siteStatus=all&period=PT30H
- 200 6839 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09362520,09172500,06714500,390828108441500,383926107593001,09371010,09304800,09358000,09144250,06746110&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1104 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07128500,08255500,07105500,07105900,06718550,06751145,06720820,09304200,09090785,06709000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1106 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09135920,09031600,09041400,09046490,09349800,09171100,09363500,09114500,07135500,06823000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1102 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09046600,07103987,09361500,07105815,09371492,07124000,07099973,09060770,391953108130201,07105800&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07108900,07103700,06708800,06710247,09071295,06759500,09070000,07103800,09371000,09034900&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1105 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09165000,07103797,401723105400000,09152500,09244490,06714360,09047700,09081000,09306242,09085100&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09147000,09119000,07126485,06713500,09127000,09026500,09128000,06724970,09035500,402114105350101&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1099 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07130500,07137500,07106300,07116500,09066325,07105600,09352900,07106000,06730500,09153220&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1104 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06614800,09034250,06720460,09354500,09050100,09238900,09070500,06710150,09109000,07133000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1099 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09080400,383103106594200,09177000,06730200,09352800,09106485,09306255,09050700,09146200,07124200&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09306222,09085000,09171310,09024000,09143500,07103980,06711040,09058000,09166500,06710385&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1100 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09087500,07105530,09065100,09359082,09073300,09081600,06720990,09163492,06713000,07137000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1100 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09169500,07103970,07126300,384658106521901,07106510,393109104464500,06721000,09057500,09037500,09035700&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1105 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09021000,09061600,09038500,06752280,09151500,07119500,09106150,09179450,09132500,07099970&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09022000,09025300,09146020,09032100,09359020,09123450,06719845,09247600,09051050,07105490&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1104 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07103780,06730525,394839104570300,09147025,07104905,09093500,09147500,09113980,09242500,09149500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09015000,07124410,09260050,09095500,06751490,09066300,09260000,06708690,06701900,09306290&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1116 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09372000,06714215,07104000,07096250,09065500,09237500,06827000,07109500,384609106520001,06716500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1100 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06751150,09036000,07103703,07121500,06715000,09306200,06752260,06708600,09253000,09076000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1101 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09076300,09067020,09304500,09067200,06741510,09066000,401733105392404,09019000,09353800,09132960&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1101 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09073400,382628104493700,07134180,09025000,09251000,06711565,09032000,09136100,09085500,06709910&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1108 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09105000,09174600,06719505,09066200,09359080,09163500,09342500,09031700,07105000,06719840&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=394220106431500,07103990,06709530,07105820,08236500,08236000,09357500,07096000,07123000,07117000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1095 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07097000,07091500,07093700,08284160,06710500,06711500,06744000,06729450,06735500,06739500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1089 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07122400,07091015,06752500,06720000,07089250,08229500,08226700,08246500,08245000,08249400&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1090 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08250000,09362750,09363200,09363050,08218500,07095000,06738100,07112500,07111000,08238000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 2427 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09365500,09366500,07082500,08248000,07126100,09131500,09344400,08214500,09135950,08220500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1102 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06759910,06701500,06760500,06714000,06696000,06695000,06720500,06754000,06694920,06707500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1097 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06707501,06708000,06758500,07126500,07124500,09080300,08223000,09343300,08220000,08251500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1095 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08213500,08221500,08219500,08240000,08217500,08220900,08248500,09077000,06724000,06731000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1073 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08241000,08243500,08240500,08242500,09304115&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 527 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&pageSize=5000
- 200 469 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&fields=abbrev,stationName,stationType,waterSource,usgsStationId,latitude,longitude,measValue,measDateTime,st…
- 200 249 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 187 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 269 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 239 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLECLPCO,CLECROCO,CLEFHLCO,CLEFISCO,CLEGLKCO,COCREPCO,CONCONCO,CRBRLVCO,CRUGULCO,CSMOUTCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALI…
- 200 169 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLECLPCO,CLECROCO,CLEFHLCO,CLEFISCO,CLEGLKCO,COCREPCO,CONCONCO,CRBRLVCO,CRUGULCO,CSMOUTCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALI…
- 200 145 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLECLPCO,CLECROCO,CLEFHLCO,CLEFISCO,CLEGLKCO,COCREPCO,CONCONCO,CRBRLVCO,CRUGULCO,CSMOUTCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALI…
- 200 297 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LAPLONCO,LARRIVCO,LEFCRECO,LKCTURCO,LNBC10CO,LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MEDSANCO,MFKABMCO,MFKBLMCO,MFKPRICO,MFKS…
- 200 208 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LAPLONCO,LARRIVCO,LEFCRECO,LKCTURCO,LNBC10CO,LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MEDSANCO,MFKABMCO,MFKBLMCO,MFKPRICO,MFKS…
- 200 185 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LAPLONCO,LARRIVCO,LEFCRECO,LKCTURCO,LNBC10CO,LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MEDSANCO,MFKABMCO,MFKBLMCO,MFKPRICO,MFKS…
- 200 206 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SAGCEMCO,SAGSAGCO,SALTOXCO,SANCRKCO,SANDUNCO,SANFTGCO,SANORTCO,SBCABCCO,SBCBEDCO,SBCHOWCO,SCHFLMCO,SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJV…
- 200 275 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SAGCEMCO,SAGSAGCO,SALTOXCO,SANCRKCO,SANDUNCO,SANFTGCO,SANORTCO,SBCABCCO,SBCBEDCO,SBCHOWCO,SCHFLMCO,SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJV…
- 200 406 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SAGCEMCO,SAGSAGCO,SALTOXCO,SANCRKCO,SANDUNCO,SANFTGCO,SANORTCO,SBCABCCO,SBCBEDCO,SBCHOWCO,SCHFLMCO,SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJV…
- 200 207 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0902253A,0902966A,0903343A,0904274A,0904281A,0904281B,1201151A,124OUTCO,1400625A,1400627A,1400738A,1403593B,1403593C,1413796A,2002040A,2002…
- 200 289 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0902253A,0902966A,0903343A,0904274A,0904281A,0904281B,1201151A,124OUTCO,1400625A,1400627A,1400738A,1403593B,1403593C,1413796A,2002040A,2002…
- 404 252 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0902253A,0902966A,0903343A,0904274A,0904281A,0904281B,1201151A,124OUTCO,1400625A,1400627A,1400738A,1403593B,1403593C,1413796A,2002040A,2002… — This URL is properly formatted, but returns zero records from CDSS.
- 200 373 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARF182CO,ARF201CO,ARF205CO,ARF27LCO,ARKAMCCO,ARKCANCO,ARKLAJCO,ARKNEPCO,ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURA…
- 200 704 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARF182CO,ARF201CO,ARF205CO,ARF27LCO,ARKAMCCO,ARKCANCO,ARKLAJCO,ARKNEPCO,ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURA…
- 200 683 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARF182CO,ARF201CO,ARF205CO,ARF27LCO,ARKAMCCO,ARKCANCO,ARKLAJCO,ARKNEPCO,ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURA…
- 200 703 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BOCBROCO,BOCELSCO,BOCWLMCO,BP2OUTCO,BREOUTCO,BRNINLCO,BTABCMCO,BTBLESCO,BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBC…
- 200 786 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BOCBROCO,BOCELSCO,BOCWLMCO,BP2OUTCO,BREOUTCO,BRNINLCO,BTABCMCO,BTBLESCO,BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBC…
- 200 613 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BOCBROCO,BOCELSCO,BOCWLMCO,BP2OUTCO,BREOUTCO,BRNINLCO,BTABCMCO,BTBLESCO,BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBC…
- 200 632 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=COWCRKCO,CRHBLVCO,CRHW10CO,CRYDOWCO,CTWINLCO,CUCBCRCO,CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBC…
- 200 763 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=COWCRKCO,CRHBLVCO,CRHW10CO,CRYDOWCO,CTWINLCO,CUCBCRCO,CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBC…
- 200 691 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=COWCRKCO,CRHBLVCO,CRHW10CO,CRYDOWCO,CTWINLCO,CUCBCRCO,CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBC…
- 200 601 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GRABDWCO,GRAWESCO,GRECRKCO,GROBGRCO,GUAINFCO,GUAOUTCO,GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLO…
- 200 681 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GRABDWCO,GRAWESCO,GRECRKCO,GROBGRCO,GUAINFCO,GUAOUTCO,GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLO…
- 404 647 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GRABDWCO,GRAWESCO,GRECRKCO,GROBGRCO,GUAINFCO,GUAOUTCO,GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLO… — This URL is properly formatted, but returns zero records from CDSS.
- 200 860 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LBBINLCO,LBBOUTCO,LCCWSCCO,LFCBSLCO,LGRRTNCO,LHCPINCO,LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRE…
- 200 248 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LBBINLCO,LBBOUTCO,LCCWSCCO,LFCBSLCO,LGRRTNCO,LHCPINCO,LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRE…
- 404 278 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LBBINLCO,LBBOUTCO,LCCWSCCO,LFCBSLCO,LGRRTNCO,LHCPINCO,LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRE… — This URL is properly formatted, but returns zero records from CDSS.
- 200 283 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=NSARSOCO,NSTINLCO,NSVBBRCO,ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAG…
- 200 303 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=NSARSOCO,NSTINLCO,NSVBBRCO,ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAG…
- 200 142 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=NSARSOCO,NSTINLCO,NSVBBRCO,ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAG…
- 200 231 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWSCHECO,PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOS…
- 200 324 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWSCHECO,PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOS…
- 200 248 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWSCHECO,PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOS…
- 200 200 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 293 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 261 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 46 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG&startD…
- 200 58 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG&startD…
- 200 53 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=WATTEMP,WATTEMPF,WTTEMP&startDate=12/07/2026%201…
- 200 496 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-06701900&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A26%3A57Z%2F..
- 200 96 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-06701900&limit=50
- 200 115 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-09085000&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A26%3A57Z%2F..
- 200 97 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-09085000&limit=50
- 200 379 ms https://api.water.noaa.gov/nwps/v1/gauges/GCOC2/stageflow/forecast
- 200 494 ms https://api.water.noaa.gov/nwps/v1/gauges/GWSC2/stageflow/forecast
- 200 107 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-06741510&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A26%3A57Z%2F..
- 200 95 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-06741510&limit=50
- 200 79 ms https://api.water.noaa.gov/nwps/v1/gauges/BTLC2/stageflow/forecast
- 200 116 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-09070500&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A26%3A57Z%2F..
- 200 94 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-09070500&limit=50
- 200 120 ms https://api.water.noaa.gov/nwps/v1/gauges/EGLC2/stageflow/forecast
- 200 40 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKCANCO&parameter=DISCHRG&startDate=11/30/2026&endDate=12/08/2026&pageSize=5000
- 200 229 ms https://api.water.noaa.gov/nwps/v1/gauges/CNCC2/stageflow/forecast
- 200 37 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKROCCO&parameter=DISCHRG&startDate=11/30/2026&endDate=12/08/2026&pageSize=5000
- 200 99 ms https://api.water.noaa.gov/nwps/v1/gauges/ARCC2/stageflow/forecast
- 200 38 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKWELCO&parameter=DISCHRG&startDate=11/30/2026&endDate=12/08/2026&pageSize=5000
- 200 164 ms https://api.water.noaa.gov/nwps/v1/gauges/WSVC2/stageflow/forecast