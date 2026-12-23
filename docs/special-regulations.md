# Special fishing regulations: the data set and the card

With the **Special fishing regulations** layer on, clicking a stretch, lake, property or end marker opens a card with the water's name, the area and CPW's rules.

## Where the rules come from

CPW's map features carry only a number, `LOC_ID`. The CPW Fishing Atlas gets the text for a number from

    https://ndismaps.nrel.colostate.edu/FishingAtlas/IdentifyFishingRegsDB.aspx?v=1&key=<LOC_ID>

which answers in XML, one `LOCATION_NO_OVERLAP` per rule:

| Field | What it is |
|---|---|
| `LOC_ID` | the number |
| `Water` | the water's name |
| `Specific_Area` | which part of it; empty or missing for many |
| `REG_ORDER` | a letter the rules are sorted by; missing on some rules, which the atlas lists first |
| `REG_DESC` | the rule |

A number without rules gives `<NewDataSet />`; a number that isn't valid gives the text `Invalid key`. The answer has no CORS header, so a web page can't read it. Only the build asks for it.

## The daily set: `data/regs.json`

`RD.regs` in `index.html`'s `reel-data` script makes it, and `build/build.mjs` runs it as one of the `DAILY` sets.

1. It lists the numbers on `NonDisplay2025` layers 5 (streams), 12 (lakes) and 13 (properties) and `FishingInfo2025` layer 19 (end markers). Nulls and numbers below 1 are dropped.
2. It looks each one up, at most 4 at a time. A failed request is sent once more. Lookups not started within 5 minutes count as failed.
3. It decodes the XML, sorts the rules by `REG_ORDER`, drops exact repeats and skips numbers without rules.

```json
{"v": 1, "built": "2026-12-19T15:59:56.780Z", "states": ["co"], "partial": false,
 "regs": {"cpw:300": {"st": "co", "water": "North Platte River", "area": "Within the Brownlee II or Verner State Wildlife Areas",
   "rules": ["Fishing is by artificial flies and lures only.", "The bag and possession limit for trout is two fish."]}}}
```

`area` is left out when CPW gives none. A `missed` list names the numbers whose lookup failed, when any did. On December 19, 2026 the set had 583 entries and was 145,505 bytes (about 16 KB compressed), from 590 requests in about 10 seconds.

The set is partial when more than 5% of the lookups fail, when one of the four lists doesn't load, or when it has fewer than half the entries of the last copy. As with the other sets, a complete copy less than 50 hours old is then kept instead. The build summary gives the count, and the reason when something failed.

## Corrections

A few of CPW's own records have a detail wrong or missing. `fixes`, in Colorado's entry in `STATES`, lists what to show instead, for this set and for the closures (see [fishing-closures.md](fishing-closures.md)). Each correction names the record, what CPW sends there now, and the replacement:

| Record | CPW sends | Shown instead |
|---|---|---|
| `cpw:188`, Gunnison River | no area | "From Morrow Point Reservoir dam downstream for 130 yards" |
| `cpw:282`, Montgomery Reservoir | no rule about the south side or the dam | the rule "On the south side of the reservoir and from the west face of the dam, fishing is prohibited, as posted." |

A correction is used only while CPW still sends what it expects, so a fix by CPW wins by itself. The build summary then says "Correction no longer applies", and the entry can be deleted. `RD.regs` corrects the set as it is built, and `RD.read.regs` does the same when the page or the build reads a copy, so a copy saved before a correction was added is corrected too.

## The card

- It comes after the closures and before Gold Medal water in the click order (`CLICKABLE`).
- Up to three waters show when one click hits several, such as a lake on a regulated stream. A line says so when there are more.
- Gold Medal water under the same click adds a Gold Medal line, when that layer is on.
- The page reads `regs.json` the first time the layer is switched on, and uses it for up to 8 days. Without a usable copy, or for a number that isn't in it, the card says "Special fishing regulations apply here." with the same links.
- Without the map tiles, the layer is a picture from CPW's server. A click then asks `NonDisplay2025` which numbers are there: layer 5 within the click's 6 pixels, layers 12 and 13 at the point. It asks only while the layer is on, and not when the click opens a card that comes before the regulations.

## Another state

What is CPW's own sits under `co` in `STATES`, in the same script: the agency's names, the atlas and regulations links, the prefix of its keys (`cpw:`), its layers, how to look up and read a number's rules, its time zone, the corrections, and which seasonal closures can be drawn. Another state is another entry with the same fields, plus its layers on the map.
