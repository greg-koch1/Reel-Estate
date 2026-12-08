# Gauge audit, 2026-12-08T03:19:36.319Z

Published file built 2026-12-08T03:19:31.611Z (0 min before this check), date 12-07. Status: {"names":true,"temps":true,"stats":true,"trends":true}.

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
- gray-but-dwr-has-reading: 3
- gray-but-nwis-has-reading: 10
- median-far-from-nwis: 11
- older-than-6h-at-build: 3
- temp-no-nwis-reading-at-time: 1
- trend-missing: 3

### class-differs-from-nwis-stats

- USGS USGS-06710247 South Platte River below Union Ave, at Englewood,C: v 19.1 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-06710247","pct":24.20289855072464,"pc":"low","med":28.1,"nyr":30,"pext":"","v24":30,"tr":"down","rel":-0.3633333333333333,"nost":false,"info":[],"latestSeries":1,"apiAtT":"19.1","nwisAtT":[{"v":"19.1","q":["P"],"m":"210901"}],"newerNowMin":0,"v24Expected":30,"trExpected":"down","srcName":"SOUTH PLATTE RIVER BELOW UNION AVE, AT ENGLEWOOD,C","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":30,"pctExpected":24.2,"pcExpected":"low","medExpected":28.1,"pcNwis":"norm","medNwis":28,"medDiffPct":0.36}
- USGS USGS-401723105400000 Andrews Creek-Loch Vale-Rmnp: v 0.26 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-401723105400000","pct":79.28571428571429,"pc":"high","med":0.2,"nyr":20,"pext":"","v24":0.26,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.26","nwisAtT":[{"v":"0.26","q":["P"],"m":"212512"}],"newerNowMin":0,"v24Expected":0.26,"trExpected":"flat","srcName":"ANDREWS CREEK-LOCH VALE-RMNP","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":20,"pctExpected":79.29,"pcExpected":"high","medExpected":0.2,"pcNwis":"norm","medNwis":0.21,"medDiffPct":-4.76}
- USGS USGS-07105530 Fountain Cr blw Janitell Rd blw Colo. Springs, CO: v 51.1 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":50,"tt0":1796697900000,"sid":"USGS-07105530","pct":24.500000000000007,"pc":"low","med":69.4,"nyr":37,"pext":"","v24":103,"tr":"down","rel":-0.503883495145631,"nost":false,"info":[],"latestSeries":1,"apiAtT":"51.1","nwisAtT":[{"v":"51.1","q":["P"],"m":"211262"}],"newerNowMin":0,"v24Expected":103,"trExpected":"down","tfExpected":[50],"srcName":"FOUNTAIN CR BLW JANITELL RD BLW COLO. SPRINGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":37,"pctExpected":24.5,"pcExpected":"low","medExpected":69.4,"pcNwis":"norm","medNwis":69,"medDiffPct":0.58}
- DWR PLAHARCO South Platte River above Elevenmile Reservoir: v 71.6 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":32,"tt0":1796697000000,"sid":"USGS-06695000","pct":89.81538461538462,"pc":"high","med":25,"nyr":56,"pext":"","v24":74.4,"tr":"flat","rel":-0.037634408602150685,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER ABOVE ELEVENMILE RESERVOIR","usgsStationId":"06695000","dwrFlagB":null,"dwrRowNow":{"v":71.6,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":74.4,"trExpected":"flat","tfExpected":[32],"tempUnits":["WATTEMP degF"],"normalEntries":1,"normYears":56,"pctExpected":89.82,"pcExpected":"high","medExpected":25,"pcNwis":"norm","medNwis":67,"medDiffPct":-62.69}
- DWR PLAHENCO South Platte River at Henderson, CO: v 291 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-06720500","pct":76.72215843857634,"pc":"high","med":189,"nyr":81,"pext":"","v24":363,"tr":"down","rel":-0.19834710743801653,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG1","dwrParam":"DISCHRG1","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER AT HENDERSON, CO","usgsStationId":"06720500","dwrFlagB":null,"dwrRowNow":{"v":291,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":363,"trExpected":"down","normalEntries":1,"normYears":81,"pctExpected":76.72,"pcExpected":"high","medExpected":189,"pcNwis":"norm","medNwis":230,"medDiffPct":-17.83}
- DWR PLAWELCO South Platte River near Weldona, CO: v 128 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-06758500","pct":19.76744186046512,"pc":"low","med":227,"nyr":55,"pext":"","v24":131,"tr":"flat","rel":-0.022900763358778626,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR WELDONA, CO","usgsStationId":"06758500","dwrFlagB":null,"dwrRowNow":{"v":128,"t":"2026-12-07T19:45:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":131,"trExpected":"flat","normalEntries":1,"normYears":55,"pctExpected":19.77,"pcExpected":"low","medExpected":227,"pcNwis":"mlow","medNwis":295,"medDiffPct":-23.05}

### few-years

- USGS USGS-09019000 Colorado River below Lake Granby, CO: v 20.8 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-09019000","pct":66.66666666666671,"pc":"norm","med":20.4,"nyr":7,"pext":"","v24":20.8,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"20.8","nwisAtT":[{"v":"20.8","q":["P"],"m":"243565"}],"newerNowMin":0,"v24Expected":20.8,"trExpected":"flat","srcName":"COLORADO RIVER BELOW LAKE GRANBY, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":7,"pctExpected":66.67,"pcExpected":"norm","medExpected":20.4}
- USGS USGS-09135920 Leroux Creek above Mouth near Hotchkiss, CO: v 8 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-09135920","pct":41.36636636636637,"pc":"norm","med":8.575,"nyr":4,"pext":"","v24":10,"tr":"down","rel":-0.2,"nost":false,"info":[],"latestSeries":1,"apiAtT":"8.00","nwisAtT":[{"v":"8.00","q":["P"],"m":"314872"}],"newerNowMin":0,"v24Expected":10,"trExpected":"down","srcName":"LEROUX CREEK ABOVE MOUTH NEAR HOTCHKISS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":41.37,"pcExpected":"norm","medExpected":8.57}
- USGS USGS-09031600 Vasquez Diversion 3 nr Winter Park, CO: v 4.67 at 2026-12-08T02:25:00.000Z; {"ok":true,"ageAtBuildMin":55,"tf":null,"tt0":null,"sid":"USGS-09031600","pct":12.5,"pc":"low","med":6.6,"nyr":5,"pext":"lo","v24":4.67,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"4.67","nwisAtT":[{"v":"4.67","q":["P"],"m":"290411"}],"newerNowMin":0,"v24Expected":4.67,"trExpected":"flat","srcName":"VASQUEZ DIVERSION 3 NR WINTER PARK, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":12.5,"pcExpected":"low","medExpected":6.6}
- USGS USGS-07103987 Cottonwood Ck at Union Blvd, at Colo Springs, CO: v 3.04 at 2026-12-08T03:05:00.000Z; {"ok":true,"ageAtBuildMin":15,"tf":null,"tt0":null,"sid":"USGS-07103987","pct":87.5,"pc":"high","med":2.515,"nyr":8,"pext":"hi","v24":2.05,"tr":"flat","rel":0.48292682926829283,"nost":false,"info":[],"latestSeries":1,"apiAtT":"3.04","nwisAtT":[{"v":"3.04","q":["P"],"m":"227442"}],"newerNowMin":0,"v24Expected":2.05,"trExpected":"flat","srcName":"COTTONWOOD CK AT UNION BLVD, AT COLO SPRINGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":87.5,"pcExpected":"high","medExpected":2.52}
- USGS USGS-07105815 Clover Ditch Drain at Quinn St nr Widefield, CO: v 1.25 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":20,"tf":45,"tt0":1796698800000,"sid":"USGS-07105815","pct":76.42857142857143,"pc":"high","med":0.93,"nyr":9,"pext":"","v24":1.25,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.25","nwisAtT":[{"v":"1.25","q":["P"],"m":"249747"}],"newerNowMin":0,"v24Expected":1.25,"trExpected":"flat","tfExpected":[45],"srcName":"CLOVER DITCH DRAIN AT QUINN ST NR WIDEFIELD, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":9,"pctExpected":76.43,"pcExpected":"high","medExpected":0.93,"pcNwis":"high","medNwis":0.93,"medDiffPct":0}
- USGS USGS-391953108130201 Roan Creek at de Beque, CO: v 8.5 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-391953108130201","pct":28.320715760495524,"pc":"norm","med":14.8,"nyr":5,"pext":"","v24":9.19,"tr":"flat","rel":-0.07508161044613705,"nost":false,"info":[],"latestSeries":1,"apiAtT":"8.50","nwisAtT":[{"v":"8.50","q":["P"],"m":"285849"}],"newerNowMin":0,"v24Expected":9.19,"trExpected":"flat","srcName":"ROAN CREEK AT DE BEQUE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":5,"pctExpected":28.32,"pcExpected":"norm","medExpected":14.8}
- USGS USGS-09071295 Grizzly Creek nr Grizzly Lake nr Glenwood Spgs, CO: v 1.44 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"USGS-09071295","pct":87.5,"pc":"high","med":0.455,"nyr":4,"pext":"hi","v24":1.44,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.44","nwisAtT":[{"v":"1.44","q":["P"],"m":"316855"}],"newerNowMin":0,"v24Expected":1.44,"trExpected":"flat","srcName":"GRIZZLY CREEK NR GRIZZLY LAKE NR GLENWOOD SPGS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":87.5,"pcExpected":"high","medExpected":0.46}
- USGS USGS-06751145 N Fk Cache la Poudre R abv Halligan Res nr Va Dale: v 6.4 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-06751145","pct":12.5,"pc":"low","med":15.2,"nyr":6,"pext":"lo","v24":10.3,"tr":"down","rel":-0.3786407766990291,"nost":false,"info":[],"latestSeries":1,"apiAtT":"6.40","nwisAtT":[{"v":"6.40","q":["P"],"m":"272996"}],"newerNowMin":0,"v24Expected":10.3,"trExpected":"down","srcName":"N FK CACHE LA POUDRE R ABV HALLIGAN RES NR VA DALE","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":6,"pctExpected":12.5,"pcExpected":"low","medExpected":15.2}
- USGS USGS-383103106594200 Gunnison River at Cnty Rd 32 below Gunnison, CO: v 376 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-383103106594200","pct":95,"pc":"mhigh","med":321,"nyr":9,"pext":"hi","v24":337,"tr":"up","rel":0.11572700296735905,"nost":false,"info":[],"latestSeries":1,"apiAtT":"376","nwisAtT":[{"v":"376","q":["P"],"m":"220785"}],"newerNowMin":0,"v24Expected":337,"trExpected":"up","srcName":"GUNNISON RIVER AT CNTY RD 32 BELOW GUNNISON, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":9,"pctExpected":95,"pcExpected":"mhigh","medExpected":321,"pcNwis":"mhigh","medNwis":321,"medDiffPct":0}
- USGS USGS-09352800 Los Pinos R abv Vallecito Res nr Bayfield, CO: v 151 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-09352800","pct":87.5,"pc":"high","med":38.25,"nyr":8,"pext":"hi","v24":146,"tr":"flat","rel":0.03424657534246575,"nost":false,"info":[],"latestSeries":1,"apiAtT":"151","nwisAtT":[{"v":"151","q":["P"],"m":"228520"}],"newerNowMin":0,"v24Expected":146,"trExpected":"flat","srcName":"LOS PINOS R ABV VALLECITO RES NR BAYFIELD, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":87.5,"pcExpected":"high","medExpected":38.25}
- USGS USGS-09090785 Divide Creek near Silt, CO: v 1.97 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-09090785","pct":12.5,"pc":"low","med":6.345,"nyr":4,"pext":"lo","v24":2.32,"tr":"flat","rel":-0.15086206896551718,"nost":false,"info":[],"latestSeries":1,"apiAtT":"1.97","nwisAtT":[{"v":"1.97","q":["P"],"m":"315712"}],"newerNowMin":0,"v24Expected":2.32,"trExpected":"flat","srcName":"DIVIDE CREEK NEAR SILT, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":12.5,"pcExpected":"low","medExpected":6.35}
- USGS USGS-09163492 Salt Creek near Mouth near Mack, CO: v 17.1 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"USGS-09163492","pct":52.00698080279233,"pc":"norm","med":15.95,"nyr":4,"pext":"","v24":17.5,"tr":"flat","rel":-0.022857142857142777,"nost":false,"info":[],"latestSeries":1,"apiAtT":"17.1","nwisAtT":[{"v":"17.1","q":["P"],"m":"289897"}],"newerNowMin":0,"v24Expected":17.5,"trExpected":"flat","srcName":"SALT CREEK NEAR MOUTH NEAR MACK, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":4,"pctExpected":52.01,"pcExpected":"norm","medExpected":15.95}
- USGS USGS-07106510 Fountain Creek at 8Th Street at Pueblo, CO: v 144 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-07106510","pct":87.5,"pc":"high","med":127,"nyr":3,"pext":"hi","v24":114,"tr":"up","rel":0.2631578947368421,"nost":false,"info":[],"latestSeries":1,"apiAtT":"144","nwisAtT":[{"v":"144","q":["P"],"m":"329154"}],"newerNowMin":0,"v24Expected":114,"trExpected":"up","srcName":"FOUNTAIN CREEK AT 8TH STREET AT PUEBLO, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":3,"pctExpected":87.5,"pcExpected":"high","medExpected":127}
- USGS USGS-06708690 West Plum Creek at Sedalia, CO: v 0.08 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-06708690","pct":12.5,"pc":"low","med":1.74,"nyr":6,"pext":"lo","v24":0,"tr":"flat","rel":1,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.08","nwisAtT":[{"v":"0.08","q":["P"],"m":"210874"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"WEST PLUM CREEK AT SEDALIA, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":6,"pctExpected":12.5,"pcExpected":"low","medExpected":1.74}
- USGS USGS-09076300 Roaring Fork River blw Maroon Creek nr Aspen, CO: v 84.4 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"USGS-09076300","pct":12.5,"pc":"low","med":93.85,"nyr":8,"pext":"lo","v24":91.6,"tr":"flat","rel":-0.07860262008733612,"nost":false,"info":[],"latestSeries":1,"apiAtT":"84.4","nwisAtT":[{"v":"84.4","q":["P"],"m":"247334"}],"newerNowMin":0,"v24Expected":91.6,"trExpected":"flat","srcName":"ROARING FORK RIVER BLW MAROON CREEK NR ASPEN, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":8,"pctExpected":12.5,"pcExpected":"low","medExpected":93.85}

### gray-but-dwr-has-reading

- DWR BTABESCO Big Thompson River above Lake Estes: v null at 2026-12-08T02:30:00.000Z; {"ok":false,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-06733000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"BIG THOMPSON RIVER ABOVE LAKE ESTES","usgsStationId":"06733000","dwrFlagB":"Ssn","dwrRowNow":{"v":null,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrGood":{"v":9.71,"s":"2026-12-07T16:30:00"},"q":"Ssn"}
- DWR MFKABMCO Middle Fork South Platte above Montgomery Reservoir near Alma: v null at 2026-12-08T03:00:00.000Z; {"ok":false,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"MIDDLE FORK SOUTH PLATTE ABOVE MONTGOMERY RESERVOIR NEAR ALMA","usgsStationId":"","dwrFlagB":"Ssn","dwrRowNow":{"v":null,"t":"2026-12-07T20:00:00-07:00","offset":true},"llDiffM":0,"dwrGood":{"v":0,"s":"2026-12-07T16:30:00"},"q":"Ssn"}
- DWR MFKBLMCO Middle Fork South Platte below Montgomery Reservoir near Alma: v null at 2026-12-08T03:00:00.000Z; {"ok":false,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"MIDDLE FORK SOUTH PLATTE BELOW MONTGOMERY RESERVOIR NEAR ALMA","usgsStationId":"","dwrFlagB":"Ssn","dwrRowNow":{"v":null,"t":"2026-12-07T20:00:00-07:00","offset":true},"llDiffM":0,"dwrGood":{"v":0,"s":"2026-12-07T16:30:00"},"q":"Ssn"}

### gray-but-nwis-has-reading

- USGS USGS-09255000 Slater Fork near Slater, CO: v null at 2026-12-08T02:45:00.000Z; {"ok":false,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-09255000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"9.75","t":"2026-12-07T06:45:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:45:00.000Z"},"srcName":"SLATER FORK NEAR SLATER, CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-06714400 S Clear Cr abv Lower Cabin Cr Res nr Georgetown, CO: v null at 2026-12-08T02:50:00.000Z; {"ok":false,"ageAtBuildMin":30,"tf":null,"tt0":null,"sid":"USGS-06714400","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"3.21","t":"2026-12-07T05:10:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:50:00.000Z"},"srcName":"S CLEAR CR ABV LOWER CABIN CR RES NR GEORGETOWN,CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-06716100 West Fork Clear Creek abv Mouth nr Empire, CO: v null at 2026-12-08T03:00:00.000Z; {"ok":false,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"USGS-06716100","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"10.2","t":"2026-12-07T09:30:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:00:00.000Z"},"srcName":"WEST FORK CLEAR CREEK ABV MOUTH NR EMPIRE, CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-09359010 Mineral Creek at Silverton, CO: v null at 2026-12-08T02:30:00.000Z; {"ok":false,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-09359010","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"26.0","t":"2026-12-07T06:00:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:30:00.000Z"},"srcName":"MINERAL CREEK AT SILVERTON, CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-09237450 Yampa River above Stagecoach Reservoir, CO: v null at 2026-12-08T02:45:00.000Z; {"ok":false,"ageAtBuildMin":35,"tf":32,"tt0":1796697900000,"sid":"USGS-09237450","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"33.7","t":"2026-12-07T04:30:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:45:00.000Z"},"tfExpected":[32],"srcName":"YAMPA RIVER ABOVE STAGECOACH RESERVOIR, CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-09118450 Cochetopa Creek below Rock Creek near Parlin, CO: v null at 2026-12-07T08:45:00.000Z; {"ok":false,"ageAtBuildMin":1115,"tf":null,"tt0":null,"sid":"USGS-09118450","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"32.1","t":"2026-12-07T08:30:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-07T08:45:00.000Z"},"srcName":"COCHETOPA CREEK BELOW ROCK CREEK NEAR PARLIN, CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-09239500 Yampa River at Steamboat Springs, CO: v null at 2026-12-08T02:15:00.000Z; {"ok":false,"ageAtBuildMin":65,"tf":32,"tt0":1796696100000,"sid":"USGS-09239500","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"55.6","t":"2026-12-07T06:45:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:15:00.000Z"},"tfExpected":[32],"srcName":"YAMPA RIVER AT STEAMBOAT SPRINGS, CO","llDiffM":0,"state":"Colorado","q":"ICE"}
- USGS USGS-06712000 Cherry Creek near Franktown, CO: v null at 2026-12-08T03:00:00.000Z; {"ok":false,"ageAtBuildMin":20,"tf":null,"tt0":null,"sid":"USGS-06712000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"2.04","t":"2026-12-08T03:00:00.000Z","q":["P","e"]},"nwisLast":{"v":"2.04","q":["P","e"],"t":"2026-12-08T03:00:00.000Z"},"srcName":"CHERRY CREEK NEAR FRANKTOWN, CO.","llDiffM":0,"state":"Colorado","q":"ESTIMATED,ICE"}
- USGS USGS-09259700 Little Snake River bl Dry Gulch, nr Baggs, Wy: v null at 2026-12-08T02:45:00.000Z; {"ok":false,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-09259700","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"89.7","t":"2026-12-07T07:00:00.000Z","q":["P"]},"nwisLast":{"v":"-999999","q":["P","Ice"],"t":"2026-12-08T02:45:00.000Z"},"srcName":"Little Snake River bl Dry Gulch, nr Baggs, WY","llDiffM":0,"state":"Wyoming","q":"ICE"}
- USGS USGS-382629104493000 Turkey C East Seep bl Teller Res nr Stone City, CO: v null at 2026-12-08T02:00:00.000Z; {"ok":false,"ageAtBuildMin":80,"tf":null,"tt0":null,"sid":"USGS-382629104493000","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"nwisGood":{"v":"0.00","t":"2026-12-08T02:00:00.000Z","q":["P","e"]},"nwisLast":{"v":"0.00","q":["P","e"],"t":"2026-12-08T02:00:00.000Z"},"srcName":"TURKEY C EAST SEEP BL TELLER RES NR STONE CITY, CO","llDiffM":0,"state":"Colorado","q":"DRY,ESTIMATED"}

### median-far-from-nwis

- USGS USGS-07128500 Purgatoire River near Las Animas, CO: v 24.3 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-07128500","pct":50.625,"pc":"norm","med":24,"nyr":87,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":[],"latestSeries":1,"apiAtT":"24.3","nwisAtT":[{"v":"24.3","q":["P"],"m":"211400"}],"newerNowMin":0,"srcName":"PURGATOIRE RIVER NEAR LAS ANIMAS, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":50.63,"pcExpected":"norm","medExpected":24,"pcNwis":"norm","medNwis":21,"medDiffPct":14.29}
- USGS USGS-07124000 Arkansas River at Las Animas, CO: v 84.9 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":37,"tt0":1796697900000,"sid":"USGS-07124000","pct":43.3203125,"pc":"norm","med":102,"nyr":87,"pext":"","v24":76.5,"tr":"up","rel":0.10980392156862752,"nost":false,"info":[],"latestSeries":1,"apiAtT":"84.9","nwisAtT":[{"v":"84.9","q":["P"],"m":"211357"}],"newerNowMin":0,"v24Expected":76.5,"trExpected":"up","tfExpected":[37],"srcName":"ARKANSAS RIVER AT LAS ANIMAS, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":87,"pctExpected":43.32,"pcExpected":"norm","medExpected":102,"pcNwis":"norm","medNwis":126,"medDiffPct":-19.05}
- USGS USGS-07116500 Huerfano River near Boone, CO: v 5.11 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-07116500","pct":54.00212314225053,"pc":"norm","med":3.2249999999999996,"nyr":50,"pext":"","v24":5.11,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"5.11","nwisAtT":[{"v":"5.11","q":["P"],"m":"211331"}],"newerNowMin":0,"v24Expected":5.11,"trExpected":"flat","srcName":"HUERFANO RIVER NEAR BOONE, CO.","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":50,"pctExpected":54,"pcExpected":"norm","medExpected":3.22,"pcNwis":"norm","medNwis":1.7,"medDiffPct":89.71}
- USGS USGS-09147500 Uncompahgre River at Colona, CO: v 161 at 2026-12-08T03:05:00.000Z; {"ok":true,"ageAtBuildMin":15,"tf":42,"tt0":1796699100000,"sid":"USGS-09147500","pct":97.5,"pc":"mhigh","med":82,"nyr":114,"pext":"hi","v24":183,"tr":"down","rel":-0.12021857923497267,"nost":false,"info":[],"latestSeries":1,"apiAtT":"161","nwisAtT":[{"v":"161","q":["P"],"m":"211916"}],"newerNowMin":0,"v24Expected":183,"trExpected":"down","tfExpected":[42],"srcName":"UNCOMPAHGRE RIVER AT COLONA, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":114,"pctExpected":97.5,"pcExpected":"mhigh","medExpected":82,"pcNwis":"mhigh","medNwis":63,"medDiffPct":30.16}
- USGS USGS-06827000 Sf Republican R nr Co-Ks St Line, Ks: v 0 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-06827000","pct":2.5,"pc":"mlow","med":6.69,"nyr":35,"pext":"lo","v24":0,"tr":"flat","rel":0,"nost":false,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"56187"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"SF REPUBLICAN R NR CO-KS ST LINE, KS","llDiffM":0,"state":"Kansas","normalEntries":1,"normYears":35,"pctExpected":2.5,"pcExpected":"mlow","medExpected":6.69,"pcNwis":"mlow","medNwis":5.3,"medDiffPct":26.23}
- DWR ARKLAJCO Arkansas River at la Junta, CO: v 43.9 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-07123000","pct":38.203125,"pc":"norm","med":59,"nyr":95,"pext":"","v24":58.8,"tr":"down","rel":-0.2534013605442177,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"ARKANSAS RIVER AT LA JUNTA, CO","usgsStationId":"07123000","dwrFlagB":null,"dwrRowNow":{"v":43.9,"t":"2026-12-07T20:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":60,"v24Expected":58.8,"trExpected":"down","normalEntries":1,"normYears":95,"pctExpected":38.2,"pcExpected":"norm","medExpected":59,"pcNwis":"norm","medNwis":93,"medDiffPct":-36.56}
- DWR PLAHARCO South Platte River above Elevenmile Reservoir: v 71.6 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":32,"tt0":1796697000000,"sid":"USGS-06695000","pct":89.81538461538462,"pc":"high","med":25,"nyr":56,"pext":"","v24":74.4,"tr":"flat","rel":-0.037634408602150685,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER ABOVE ELEVENMILE RESERVOIR","usgsStationId":"06695000","dwrFlagB":null,"dwrRowNow":{"v":71.6,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":74.4,"trExpected":"flat","tfExpected":[32],"tempUnits":["WATTEMP degF"],"normalEntries":1,"normYears":56,"pctExpected":89.82,"pcExpected":"high","medExpected":25,"pcNwis":"norm","medNwis":67,"medDiffPct":-62.69}
- DWR PLAHENCO South Platte River at Henderson, CO: v 291 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-06720500","pct":76.72215843857634,"pc":"high","med":189,"nyr":81,"pext":"","v24":363,"tr":"down","rel":-0.19834710743801653,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG1","dwrParam":"DISCHRG1","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER AT HENDERSON, CO","usgsStationId":"06720500","dwrFlagB":null,"dwrRowNow":{"v":291,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":363,"trExpected":"down","normalEntries":1,"normYears":81,"pctExpected":76.72,"pcExpected":"high","medExpected":189,"pcNwis":"norm","medNwis":230,"medDiffPct":-17.83}
- DWR PLAKERCO South Platte River near Kersey, CO: v 812 at 2026-12-08T02:30:00.000Z; {"ok":true,"ageAtBuildMin":50,"tf":null,"tt0":null,"sid":"USGS-06754000","pct":73.30226364846871,"pc":"norm","med":637,"nyr":104,"pext":"","v24":828,"tr":"flat","rel":-0.01932367149758454,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR KERSEY, CO","usgsStationId":"06754000","dwrFlagB":null,"dwrRowNow":{"v":812,"t":"2026-12-07T19:30:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":828,"trExpected":"flat","normalEntries":1,"normYears":104,"pctExpected":73.3,"pcExpected":"norm","medExpected":637,"pcNwis":"norm","medNwis":782,"medDiffPct":-18.54}
- DWR PLAWELCO South Platte River near Weldona, CO: v 128 at 2026-12-08T02:45:00.000Z; {"ok":true,"ageAtBuildMin":35,"tf":null,"tt0":null,"sid":"USGS-06758500","pct":19.76744186046512,"pc":"low","med":227,"nyr":55,"pext":"","v24":131,"tr":"flat","rel":-0.022900763358778626,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"SOUTH PLATTE RIVER NEAR WELDONA, CO","usgsStationId":"06758500","dwrFlagB":null,"dwrRowNow":{"v":128,"t":"2026-12-07T19:45:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":131,"trExpected":"flat","normalEntries":1,"normYears":55,"pctExpected":19.77,"pcExpected":"low","medExpected":227,"pcNwis":"mlow","medNwis":295,"medDiffPct":-23.05}
- DWR PURNINCO Purgatoire River at Ninemile Dam near Higbee: v 5.9 at 2026-12-08T02:15:00.000Z; {"ok":true,"ageAtBuildMin":65,"tf":null,"tt0":null,"sid":"USGS-07126500","pct":15.450310559006212,"pc":"low","med":20,"nyr":71,"pext":"","v24":6.35,"tr":"flat","rel":-0.07086614173228335,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"PURGATOIRE RIVER AT NINEMILE DAM NEAR HIGBEE","usgsStationId":"07126500","dwrFlagB":null,"dwrRowNow":{"v":5.9,"t":"2026-12-07T19:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":6.35,"trExpected":"flat","normalEntries":1,"normYears":71,"pctExpected":15.45,"pcExpected":"low","medExpected":20,"pcNwis":"low","medNwis":25,"medDiffPct":-20}

### older-than-6h-at-build

- USGS USGS-07103800 West Monument Creek at U.s. Air Force Academy, CO: v 2.41 at 2026-12-07T12:45:00.000Z; {"ok":true,"ageAtBuildMin":875,"tf":null,"tt0":null,"sid":"USGS-07103800","pct":75.58565153733528,"pc":"high","med":0.615,"nyr":56,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":["NWIS marks it estimated, and the card says so"],"latestSeries":1,"apiAtT":"2.41","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"2.41","q":["P","e"],"m":"211210"}],"newerNowMin":0,"v24Expected":2.41,"trExpected":"flat","srcName":"WEST MONUMENT CREEK AT U.S. AIR FORCE ACADEMY, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":56,"pctExpected":75.59,"pcExpected":"high","medExpected":0.62,"pcNwis":"high","medNwis":0.61,"medDiffPct":0.82,"q":"ESTIMATED"}
- USGS USGS-384609106520001 East River Number 1 Ditch Flume 2 abv Hwy 135, CO: v 0 at 2026-12-07T13:45:00.000Z; {"ok":true,"ageAtBuildMin":815,"tf":null,"tt0":null,"sid":"USGS-384609106520001","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":true,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"349335"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"EAST RIVER NUMBER 1 DITCH FLUME 2 ABV HWY 135, CO","llDiffM":0,"state":"Colorado","normalEntries":0}
- DWR BERBBLCO Bear River below Bear Lake: v 2.3 at 2026-12-07T07:15:00.000Z; {"ok":true,"ageAtBuildMin":1205,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"BEAR RIVER BELOW BEAR LAKE","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":2.3,"t":"2026-12-07T00:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":2.3,"trExpected":"flat"}

### temp-no-nwis-reading-at-time

- USGS USGS-390828108441500 Colorado River at Fruita, CO: v 1970 at 2026-12-08T03:00:00.000Z; {"ok":true,"ageAtBuildMin":20,"tf":40,"tt0":1796698800000,"sid":"USGS-390828108441500","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":2250,"tr":"down","rel":-0.12444444444444444,"nost":true,"info":["no NWIS reading at the published time"],"latestSeries":1,"apiAtT":"1970","newerNowMin":0,"v24Expected":2250,"trExpected":"down","srcName":"COLORADO RIVER AT FRUITA, CO.","llDiffM":0,"state":"Colorado","normalEntries":0}

### trend-missing

- USGS USGS-07103800 West Monument Creek at U.s. Air Force Academy, CO: v 2.41 at 2026-12-07T12:45:00.000Z; {"ok":true,"ageAtBuildMin":875,"tf":null,"tt0":null,"sid":"USGS-07103800","pct":75.58565153733528,"pc":"high","med":0.615,"nyr":56,"pext":"","v24":null,"tr":null,"rel":null,"nost":false,"info":["NWIS marks it estimated, and the card says so"],"latestSeries":1,"apiAtT":"2.41","apiQual":[["ESTIMATED"]],"nwisAtT":[{"v":"2.41","q":["P","e"],"m":"211210"}],"newerNowMin":0,"v24Expected":2.41,"trExpected":"flat","srcName":"WEST MONUMENT CREEK AT U.S. AIR FORCE ACADEMY, CO","llDiffM":0,"state":"Colorado","normalEntries":1,"normYears":56,"pctExpected":75.59,"pcExpected":"high","medExpected":0.62,"pcNwis":"high","medNwis":0.61,"medDiffPct":0.82,"q":"ESTIMATED"}
- USGS USGS-384609106520001 East River Number 1 Ditch Flume 2 abv Hwy 135, CO: v 0 at 2026-12-07T13:45:00.000Z; {"ok":true,"ageAtBuildMin":815,"tf":null,"tt0":null,"sid":"USGS-384609106520001","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":true,"info":[],"latestSeries":1,"apiAtT":"0.00","nwisAtT":[{"v":"0.00","q":["P"],"m":"349335"}],"newerNowMin":0,"v24Expected":0,"trExpected":"flat","srcName":"EAST RIVER NUMBER 1 DITCH FLUME 2 ABV HWY 135, CO","llDiffM":0,"state":"Colorado","normalEntries":0}
- DWR BERBBLCO Bear River below Bear Lake: v 2.3 at 2026-12-07T07:15:00.000Z; {"ok":true,"ageAtBuildMin":1205,"tf":null,"tt0":null,"sid":"","pct":null,"pc":"","med":null,"nyr":null,"pext":null,"v24":null,"tr":null,"rel":null,"nost":false,"info":["DWR flags on the published reading: O/"],"dwrRows":1,"par":"DISCHRG","dwrParam":"DISCHRG","dwrUnit":"CFS","srcName":"BEAR RIVER BELOW BEAR LAKE","usgsStationId":"","dwrFlagB":null,"dwrRowNow":{"v":2.3,"t":"2026-12-07T00:15:00-07:00","offset":true},"llDiffM":0,"dwrFlags":["O/"],"newerNowMin":0,"v24Expected":2.3,"trExpected":"flat"}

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
- USGS-382629104493000 0.00 cfs at 2026-12-08T02:00:00.000Z (P,e), in the file but gray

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

- 200 680 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&limit=2000
- 200 858 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&skipGeometry=true&limit=10000&time=2026-12-08T00:19:31Z/2026-12-08T03:24:36Z
- 200 483 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&bbox=-109.1,36.95,-102,41.05&parameter_code=00060&skipGeometry=true&limit=10000&time=2026-12-07T01:10:00Z/2026-12-07T04:00:00Z
- 200 104 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-07103800&parameter_code=00060&skipGeometry=true&limit=1000&time=2026-12-06T11:55:00Z/2026-12-07T12:50:00Z
- 200 103 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-384609106520001&parameter_code=00060&skipGeometry=true&limit=1000&time=2026-12-06T12:55:00Z/2026-12-07T13:50:00Z
- 200 116 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-385106106571000%2CUSGS-09243900%2CUSGS-07123675%2CUSGS-09074500%2CUSGS-07099990%2CUSGS-09075400%2CUSGS-07099235%2CUSGS-07097000%2CUSGS-3953311051…
- 200 120 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-06726900%2CUSGS-09073721%2CUSGS-09246500%2CUSGS-401530105475401%2CUSGS-07087200%2CUSGS-393647105425317%2CUSGS-07105924%2CUSGS-09034500%2CUSGS-092…
- 200 128 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09019500%2CUSGS-09033300%2CUSGS-07105928%2CUSGS-09073890%2CUSGS-401707105395000%2CUSGS-09073791%2CUSGS-06620000%2CUSGS-09363070%2CUSGS-07103740%2…
- 200 112 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-07105800%2CUSGS-07108900%2CUSGS-07103700%2CUSGS-06708800%2CUSGS-06710247%2CUSGS-09071295%2CUSGS-06759500%2CUSGS-07103800%2CUSGS-09371000%2CUSGS-0…
- 200 104 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/monitoring-locations/items?f=json&id=USGS-09067020%2CUSGS-393109104464500%2CUSGS-09304500%2CUSGS-09067200%2CUSGS-06741510%2CUSGS-09066000%2CUSGS-401733105392404%2CUSGS-09353800%2CUSGS-091…
- 200 941 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09362520&monitoring_location_id=USGS-09172500&monitoring_location_i…
- 200 691 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-07108900&monitoring_location_id=USGS-07103700&monitoring_location_i…
- 200 783 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09153220&monitoring_location_id=USGS-06614800&monitoring_location_i…
- 200 745 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-07137000&monitoring_location_id=USGS-09169500&monitoring_location_i…
- 200 973 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-06751490&monitoring_location_id=USGS-07134180&monitoring_location_i…
- 200 1017 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-09025000&monitoring_location_id=USGS-09251000&monitoring_location_i…
- 200 74 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-07122400&monitoring_location_id=USGS-07091015&monitoring_location_i…
- 200 76 ms https://api.waterdata.usgs.gov/statistics/v0/observationNormals?parameter_code=00060&computation_type=percentile&start_date=12-07&end_date=12-07&monitoring_location_id=USGS-06707501&monitoring_location_id=USGS-06708000&monitoring_location_i…
- 200 15575 ms https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-109.100000,36.950000,-105.550000,41.050000&parameterCd=00060,00010&siteStatus=all&period=PT30H
- 200 9371 ms https://waterservices.usgs.gov/nwis/iv/?format=json&bBox=-105.550000,36.950000,-102.000000,41.050000&parameterCd=00060,00010&siteStatus=all&period=PT30H
- 200 1105 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09362520,09172500,06714500,390828108441500,383926107593001,09371010,07119500,09304800,09358000,09050700&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1109 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09144250,06746110,09019000,08255500,07105500,07105900,06718550,06720820,09304200,07128500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1103 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06709000,09135920,09031600,09041400,09046490,09171100,09363500,07135500,384658106521901,06823000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1105 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09046600,07103987,09361500,07105815,09371492,07124000,07099973,09060770,391953108130201,07105800&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1111 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07108900,07103700,06708800,06710247,09071295,06759500,07103800,09371000,09034900,09306255&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1107 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09165000,06713000,07103797,401723105400000,09152500,09244490,06714360,09047700,09081000,09306242&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1110 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09085100,09147000,09119000,07126485,06713500,06724970,09026500,06730200,09035500,09113980&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1111 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07130500,07137500,07116500,09066325,07105600,09352900,07106000,06752260,09070000,06730500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1102 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09153220,06614800,09034250,06720460,07106300,09354500,09050100,09238900,09070500,06751145&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1106 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09109000,07133000,09080400,383103106594200,09177000,09352800,09106485,09146200,07124200,09306222&statReportType=daily&statTypeCd=all&parameterCd=00060
- 0 216 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09085000,09171310,394220106431500,09024000,09143500,07103980,402114105350101,06711040,09058000,09166500&statReportType=daily&statTypeCd=all&parameterCd=00060 — fetch failed
- 200 18941 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09085000,09171310,394220106431500,09024000,09143500,07103980,402114105350101,06711040,09058000,09166500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 16929 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09090785,06710385,09087500,07105530,09359082,09073300,09081600,06720990,09163492,09247600&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 4194 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07137000,09169500,07103970,06710150,07126300,07106510,06721000,09057500,09037500,09035700&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 6242 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09021000,09061600,09038500,06752280,09151500,09106150,09127000,09179450,09132500,07099970&statReportType=daily&statTypeCd=all&parameterCd=00060
- 0 959 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09022000,09025300,09146020,09032100,09359020,09123450,09051050,07105490,07103780,06730525&statReportType=daily&statTypeCd=all&parameterCd=00060 — fetch failed
- 200 22948 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09022000,09025300,09146020,09032100,09359020,09123450,09051050,07105490,07103780,06730525&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 10013 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=394839104570300,07104905,09093500,09147500,09242500,09149500,09015000,07124410,09095500,09260050&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 10026 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06751490,07134180,09066300,09260000,06708690,06701900,09306290,09372000,06714215,07104000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1104 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07096250,09065500,09114500,09237500,06827000,384609106520001,06716500,06751150,09036000,07103703&statReportType=daily&statTypeCd=all&parameterCd=00060
- 0 782 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07109500,07121500,06715000,09306200,06708600,09128000,09253000,09076000,09076300,09067020&statReportType=daily&statTypeCd=all&parameterCd=00060 — fetch failed
- 200 20700 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07109500,07121500,06715000,09306200,06708600,09128000,09253000,09076000,09076300,09067020&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 8093 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=393109104464500,09304500,09067200,06741510,09066000,401733105392404,09353800,09132960,09073400,382628104493700&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 6917 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09025000,09251000,06711565,09032000,09136100,09085500,06709910,09105000,09349800,09174600&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1109 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06719505,09066200,06719845,09359080,09163500,09342500,09031700,09147025,07105000,06719840&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1112 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07103990,09065100,06709530,07105820,08236500,08236000,09357500,07096000,07123000,07117000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1107 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07097000,07091500,07093700,08284160,06710500,06711500,06744000,06729450,06735500,06739500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1107 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=07122400,07091015,06752500,06720000,07089250,08229500,08226700,08246500,08245000,08249400&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1100 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08250000,09362750,09363200,09363050,08218500,07095000,06738100,07112500,07111000,08238000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1107 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09365500,09366500,07082500,08248000,07126100,09131500,09344400,08214500,09135950,08220500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1106 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06759910,06701500,06760500,06714000,06696000,06695000,06720500,06754000,06694920,06707500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1112 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06707501,06708000,06758500,07126500,07124500,09080300,08223000,09343300,08220000,08251500&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1106 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08213500,08221500,08219500,08240000,08217500,08220900,08248500,09077000,06724000,06731000&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 1081 ms https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=08241000,08243500,08240500,08242500,09304115&statReportType=daily&statTypeCd=all&parameterCd=00060
- 200 615 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&pageSize=5000
- 200 436 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrystation/?format=json&parameter=DISCHRG&stationType=Stream%20Gage&fields=abbrev,stationName,stationType,waterSource,usgsStationId,latitude,longitude,measValue,measDateTime,st…
- 200 577 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 229 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 208 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0101794A,0203087B,0803407A,0904295A,1201156A,2002034A,2003533A,2007038A,2014301A,2100623A,3803722B,4003399A,4004260A,4103652B,5803540A,ABRJ…
- 200 165 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLECLPCO,CLECROCO,CLEFHLCO,CLEFISCO,CLEGLKCO,COCREPCO,CONCONCO,CRBRLVCO,CRUGULCO,CSMOUTCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALI…
- 200 177 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLECLPCO,CLECROCO,CLEFHLCO,CLEFISCO,CLEGLKCO,COCREPCO,CONCONCO,CRBRLVCO,CRUGULCO,CSMOUTCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALI…
- 200 99 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=CLECLPCO,CLECROCO,CLEFHLCO,CLEFISCO,CLEGLKCO,COCREPCO,CONCONCO,CRBRLVCO,CRUGULCO,CSMOUTCO,DEERCKCO,DIXCOMCO,DRYABCCO,EFMCBRCO,ELKCRKCO,FALI…
- 200 186 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LAPLONCO,LARRIVCO,LEFCRECO,LKCTURCO,LNBC10CO,LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MEDSANCO,MFKABMCO,MFKBLMCO,MFKPRICO,MFKS…
- 200 150 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LAPLONCO,LARRIVCO,LEFCRECO,LKCTURCO,LNBC10CO,LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MEDSANCO,MFKABMCO,MFKBLMCO,MFKPRICO,MFKS…
- 200 129 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LAPLONCO,LARRIVCO,LEFCRECO,LKCTURCO,LNBC10CO,LOVSKICO,LRASMICO,LVRET2CO,MANMANCO,MCHJEFCO,MCWCRLCO,MEDSANCO,MFKABMCO,MFKBLMCO,MFKPRICO,MFKS…
- 200 197 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SAGCEMCO,SAGSAGCO,SALTOXCO,SANCRKCO,SANDUNCO,SANFTGCO,SANORTCO,SBCABCCO,SBCBEDCO,SBCHOWCO,SCHFLMCO,SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJV…
- 200 311 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SAGCEMCO,SAGSAGCO,SALTOXCO,SANCRKCO,SANDUNCO,SANFTGCO,SANORTCO,SBCABCCO,SBCBEDCO,SBCHOWCO,SCHFLMCO,SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJV…
- 200 256 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SAGCEMCO,SAGSAGCO,SALTOXCO,SANCRKCO,SANDUNCO,SANFTGCO,SANORTCO,SBCABCCO,SBCBEDCO,SBCHOWCO,SCHFLMCO,SFKANTCO,SOAKHDCO,SOCWCRCO,SPJVRFCO,SPJV…
- 200 230 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0902253A,0902966A,0903343A,0904274A,0904281A,0904281B,1201151A,124OUTCO,1400625A,1400627A,1400738A,1403593B,1403593C,1413796A,2002040A,2002…
- 200 266 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0902253A,0902966A,0903343A,0904274A,0904281A,0904281B,1201151A,124OUTCO,1400625A,1400627A,1400738A,1403593B,1403593C,1413796A,2002040A,2002…
- 404 90 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=0902253A,0902966A,0903343A,0904274A,0904281A,0904281B,1201151A,124OUTCO,1400625A,1400627A,1400738A,1403593B,1403593C,1413796A,2002040A,2002… — This URL is properly formatted, but returns zero records from CDSS.
- 200 277 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARF182CO,ARF201CO,ARF205CO,ARF27LCO,ARKAMCCO,ARKCANCO,ARKLAJCO,ARKNEPCO,ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURA…
- 200 281 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARF182CO,ARF201CO,ARF205CO,ARF27LCO,ARKAMCCO,ARKCANCO,ARKLAJCO,ARKNEPCO,ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURA…
- 200 166 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=ARF182CO,ARF201CO,ARF205CO,ARF27LCO,ARKAMCCO,ARKCANCO,ARKLAJCO,ARKNEPCO,ARKOXFCO,ARKPORCO,ARKROCCO,ARKSALCO,ARKWELCO,ARVINLCO,ARVRCKCO,AURA…
- 200 229 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BOCBROCO,BOCELSCO,BOCWLMCO,BP2OUTCO,BREOUTCO,BRNINLCO,BTABCMCO,BTBLESCO,BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBC…
- 200 197 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BOCBROCO,BOCELSCO,BOCWLMCO,BP2OUTCO,BREOUTCO,BRNINLCO,BTABCMCO,BTBLESCO,BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBC…
- 200 214 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=BOCBROCO,BOCELSCO,BOCWLMCO,BP2OUTCO,BREOUTCO,BRNINLCO,BTABCMCO,BTBLESCO,BUCRMVCO,BVRWP3CO,BYDRTNCO,CANSWKCO,CATAGCCO,CATAGMCO,CATAGTCO,CCBC…
- 200 231 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=COWCRKCO,CRHBLVCO,CRHW10CO,CRYDOWCO,CTWINLCO,CUCBCRCO,CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBC…
- 200 267 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=COWCRKCO,CRHBLVCO,CRHW10CO,CRYDOWCO,CTWINLCO,CUCBCRCO,CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBC…
- 200 134 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=COWCRKCO,CRHBLVCO,CRHW10CO,CRYDOWCO,CTWINLCO,CUCBCRCO,CULCHACO,CULSANCO,DD3AUGCO,DEDMOUCO,DOLBMCCO,DOUOUTCO,DOZOUTCO,EG4FDRCO,ELACASCO,ELBC…
- 200 213 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GRABDWCO,GRAWESCO,GRECRKCO,GROBGRCO,GUAINFCO,GUAOUTCO,GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLO…
- 200 258 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GRABDWCO,GRAWESCO,GRECRKCO,GROBGRCO,GUAINFCO,GUAOUTCO,GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLO…
- 404 152 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=GRABDWCO,GRAWESCO,GRECRKCO,GROBGRCO,GUAINFCO,GUAOUTCO,GYCROHCO,HABREDCO,HARPOTCO,HAYREDCO,HENOUTCO,HFC930CO,HFCWASCO,HOCMINCO,HOLINFCO,HOLO… — This URL is properly formatted, but returns zero records from CDSS.
- 200 323 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LBBINLCO,LBBOUTCO,LCCWSCCO,LFCBSLCO,LGRRTNCO,LHCPINCO,LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRE…
- 200 275 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LBBINLCO,LBBOUTCO,LCCWSCCO,LFCBSLCO,LGRRTNCO,LHCPINCO,LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRE…
- 404 193 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=LBBINLCO,LBBOUTCO,LCCWSCCO,LFCBSLCO,LGRRTNCO,LHCPINCO,LITOSOCO,LITSPGCO,LOMOUTCO,LONALOCO,LONMINCO,LONREDCO,LOSORTCO,LTCANYCO,LUARMOCO,LVRE… — This URL is properly formatted, but returns zero records from CDSS.
- 200 229 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=NSARSOCO,NSTINLCO,NSVBBRCO,ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAG…
- 200 318 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=NSARSOCO,NSTINLCO,NSVBBRCO,ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAG…
- 200 201 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=NSARSOCO,NSTINLCO,NSVBBRCO,ONEJURCO,OSORESCO,OWHALLCO,PINBVACO,PINDELCO,PISOUTCO,PLAANTCO,PLABALCO,PLACHACO,PLACHECO,PLACROCO,PLADENCO,PLAG…
- 200 237 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWSCHECO,PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOS…
- 200 136 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWSCHECO,PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOS…
- 200 158 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=PWSCHECO,PWWDASCO,RACRSTCO,RALBLWCO,RALCCKCO,RALCRKCO,RFCMERCO,RIFRGRCO,RIOALACO,RIOBLACO,RIODELCO,RIOLINCO,RIOLOBCO,RIOMILCO,RIOMONCO,RIOS…
- 200 145 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 267 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 252 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=SOCOUTCO,SODA15CO,SODAINCO,SODATCCO,SOUCRECO,SOULASCO,SOUSANCO,SPACRECO,SPJVHGCO,SPJVRPCO,SPRAUGCO,SUGARCCO,SVCBSBCO,SVCHGICO,SVCLOPCO,SVCL…
- 200 51 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG&startD…
- 200 70 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=DISCHRG,DISCHRG1,DISCHRG2,DISCHRG3,DISCHG&startD…
- 200 47 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeseriesraw/?format=json&abbrev=WHIBUFCO,WILBSLCO,WILCRECO,WILDBYCO,WLDHRSCO,WMFKMHCO,WOROUTCO,YAMABVCO,YAMBELCO&parameter=WATTEMP,WATTEMPF,WTTEMP&startDate=12/07/2026%201…
- 200 468 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-06701900&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A19%3A36Z%2F..
- 200 97 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-06701900&limit=50
- 200 114 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-09085000&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A19%3A36Z%2F..
- 200 99 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-09085000&limit=50
- 200 479 ms https://api.water.noaa.gov/nwps/v1/gauges/GCOC2/stageflow/forecast
- 200 356 ms https://api.water.noaa.gov/nwps/v1/gauges/GWSC2/stageflow/forecast
- 200 113 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-06741510&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A19%3A36Z%2F..
- 200 103 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-06741510&limit=50
- 200 197 ms https://api.water.noaa.gov/nwps/v1/gauges/BTLC2/stageflow/forecast
- 200 117 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?f=json&monitoring_location_id=USGS-09070500&parameter_code=00060&limit=10000&skipGeometry=true&properties=time,value&time=2026-12-01T03%3A19%3A36Z%2F..
- 200 96 ms https://api.waterdata.usgs.gov/ogcapi/v0/collections/latest-continuous/items?f=json&monitoring_location_id=USGS-09070500&limit=50
- 200 133 ms https://api.water.noaa.gov/nwps/v1/gauges/EGLC2/stageflow/forecast
- 200 51 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKCANCO&parameter=DISCHRG&startDate=11/30/2026&endDate=12/08/2026&pageSize=5000
- 200 148 ms https://api.water.noaa.gov/nwps/v1/gauges/CNCC2/stageflow/forecast
- 200 47 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKROCCO&parameter=DISCHRG&startDate=11/30/2026&endDate=12/08/2026&pageSize=5000
- 200 80 ms https://api.water.noaa.gov/nwps/v1/gauges/ARCC2/stageflow/forecast
- 200 53 ms https://dwr.state.co.us/Rest/GET/api/v2/telemetrystations/telemetrytimeserieshour/?format=json&abbrev=ARKWELCO&parameter=DISCHRG&startDate=11/30/2026&endDate=12/08/2026&pageSize=5000
- 200 150 ms https://api.water.noaa.gov/nwps/v1/gauges/WSVC2/stageflow/forecast