# Fishing closures and salvages: the data sets and the layer

**Fishing closures and salvages** is in the Fishery section, right below **Special fishing regulations** (until December 23, 2026 it was in Access). Its key is still `closures`, so older copied links with it on still open it. It shows two things:

- the temporary closures and emergency salvages CPW lists by hand (`data/closures.json`, rebuilt every hour)
- the waters CPW's regulations close on the same dates every year, on the days they are closed (`data/seasonal.json`, rebuilt once a week)

Waters closed all year, and closures covering part of a water, are on the Special fishing regulations layer.

## Corrections to CPW's list

These are in `fixes`, in Colorado's entry in `STATES`, and work as described in [special-regulations.md](special-regulations.md#corrections). `RD.closures` and `RD.read.closures` apply them.

| Listing | CPW sends | Shown instead |
|---|---|---|
| Daigre Reservoir, mandatory | a link with `07312026` in it, to the salvage that came before | CPW's closures sheet |
| Daigre Reservoir, mandatory | `7/31/2026 - current` | `8/24/2026 - current` |
| Wahatoya Reservoir, mandatory | no link | CPW's closures sheet |
| Smith Reservoir, salvage | no link | CPW's notice of October 30, 2026 |

CPW's closures sheet is `closures.sheet` in the same entry. The layer's (i) note links it too.

## The weekly set: `data/seasonal.json`

`RD.seasonal` makes it. `build/build.mjs` runs it as one of the `WEEKLY` sets, right after the regulations, from the `regs.json` of the same run. The page uses a copy for up to 15 days. It can't make the set itself, because CPW's rules can't be read from a web page.

### Which rules count

Only a rule that says nothing but the closure and its dates: "Fishing is prohibited from DATE through DATE.", with "and from DATE through DATE" for a second season. "Fishing and snagging are prohibited" also counts, and so do "to" and "-" for "through". A DATE is a month and day, "the last day of February" or "the end of February". The first and last days are closed. A season that ends before it starts runs over New Year.

On December 23, 2026, 31 entries matched and 29 are drawn.

### What isn't drawn

`season`, in Colorado's entry in `STATES`, holds three lists that someone has checked:

- `part`: 8 entries whose dated rule covers part of the water, or applies only as posted (57, 59, 98, 219, 341, 406, 500 and 624), with the text of the rule. They are never drawn.
- `skip`: Freeman Reservoir (157) and Groundhog Reservoir (177). CPW's shape is the whole lake, but only the inlets close. The inlet streams have entries of their own (103, 178 and 179).
- `whole`: the lakes and properties with an area whose shape covers only the closed part, so they can be drawn: Lake Granby's Columbine Bay (248) and the Williams Fork inlet (481).

The build summary says how many entries are drawn, and lists under "Check" anything a person should look at. None of these is drawn:

- a rule that names a month and says fishing is prohibited or closed, but isn't one of the forms above
- a lake or property with an area that isn't on the `whole` list
- an entry on the `part` list whose rule has changed
- an entry with no shape

### Shapes

They come from `NonDisplay2025` layers 5 (streams), 12 (lakes) and 13 (properties) by `LOC_ID`, simplified to 0.00005 degrees with 5 decimals. Lines that meet end to end are joined, so each shape is one separate piece.

```json
{"v": 1, "built": "2026-12-23T19:00:00.000Z", "states": ["co"], "partial": false,
 "seasonal": {"cpw:635": {"st": "co", "water": "Tarryall Creek", "area": "For that portion of ...", "when": [[10, 1, 2, 29]],
   "shapes": [{"type": "LineString", "coordinates": [[-105.7, 39.3], [-105.6, 39.2]]}]}}}
```

`when` holds the seasons as month, day, month, day. The last day of February is written as the 29th, and is the 28th in years without one. The file is about 40 KB.

The set is partial when a list of shapes doesn't load, the regulations are incomplete, the rules of a water in the last copy didn't load, or it has fewer than half the entries of the last copy. A complete copy less than 15 days old is then kept instead.

## On the page

- Nothing is asked for until the layer is switched on.
- What is closed goes by today's date in the state's own time zone (`tz` in `STATES`), and is worked out again when that date changes while the page is open. A temporary closure whose end date has passed is hidden by the same date.
- Streams get the red line, white casing and label of a mandatory closure. Lakes and properties get a light red fill with a red edge. Each piece also gets the red closed marker, so a short stretch shows on the whole state.
- The card gives the water, the area and the dates. A temporary closure at the same spot comes first, with the seasonal one under it.
- The (i) note counts entries, not pieces: "5 waters closed for the season today."
- Without a usable `seasonal.json` the temporary closures still work. The panel says "partly loaded" and the (i) note says the seasonal closures couldn't be loaded.
