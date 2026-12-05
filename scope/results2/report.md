# PMTiles scoping measurements

Run 2026-12-05T14:48:59.335Z to 2026-12-05T15:06:35.954Z (17.6 min) on GitHub's runner, over Colorado's box -109.1,36.95,-102.0,41.05.

| Layer | Count | Downloaded | GeoJSON MB | gzip MB | Download s | PMTiles MB | Zooms | Note |
|---|---|---|---|---|---|---|---|---|
| sma_limited | 39 | 39 | 87.32 | 24.13 | 18 | 107.81 | 5–14 |  |
| cpw_admin | 921 |  |  |  |  |  |  |  |
| sma | 39 | 39 | 87.32 | 24.13 | 263 | 105.23 | 5–14 |  |
| nhdplus_hr_all | 1014686 |  |  |  |  |  | 14–14 | HTTP 504 |

## Grouped archives

| Archive | Layers | Count | GeoJSON MB | PMTiles MB |
|---|---|---|---|---|

## Elevation: EPQS vs terrain tiles (meters)

| Spot | EPQS | z12 | z14 | z15 | EPQS s |
|---|---|---|---|---|---|

## NHDPlus HR bulk downloads (HU4)


## Terms

- https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_Cached_without_PriUnk/MapServer
  - copyright: BLM Energy, Minerals & Realty Management, Headquarters (HQ)
  - license: PUBLIC. BLM. These data are considered public domain. These data are provided by Bureau of Land Management (BLM) “as is” and might contain errors or omissions. The User assumes the entire risk associated with its use of these data and bears all responsibility in determining whether these data are fit for the User’s intended use. The information contained in these data is dynamic and may change over time. The data are not better than the sources from which they were derived, and both scale and accuracy may vary across the data set. These data might not have the accuracy, resolution, completeness, timeliness, or other characteristics appropriate for applications that potential users of the data may contemplate. The User is encouraged to carefully consider the content of the metadata file associated with these data. These data are neither legal documents nor land surveys, and must not be used as such. Official records may be referenced at most BLM offices. Please report any errors in the data to the BLM office from which it was obtained. The BLM should be cited as the data source in any products derived from these data. Any Users wishing to modify the data should describe the types of modifications they have performed. The User should not misrepresent the data, nor imply that changes made were approved or endorsed by BLM. This data may be updated by the BLM without notification. The SMA data contained in this dataset are extracted from Federal land status records. The official F
  - access: BLM Energy, Minerals & Realty Management, Headquarters (HQ)
- https://gis.blm.gov/arcgis/rest/services/lands/BLM_Natl_SMA_LimitedScale/MapServer
  - copyright: BLM Energy, Minerals & Realty Management, Bureau of Land Management (BLM), Headquarters (HQ)
  - license: PUBLIC. BLM. These data are provided by Bureau of Land Management (BLM) “as is” and might contain errors or omissions. The User assumes the entire risk associated with its use of these data and bears all responsibility in determining whether these data are fit for the User’s intended use. The information contained in these data is dynamic and may change over time. The data are not better than the sources from which they were derived, and both scale and accuracy may vary across the data set. These data might not have the accuracy, resolution, completeness, timeliness, or other characteristics appropriate for applications that potential users of the data may contemplate. The User is encouraged to carefully consider the content of the metadata file associated with these data. These data are neither legal documents nor land surveys, and must not be used as such. Official records may be referenced at most BLM offices. Please report any errors in the data to the BLM office from which it was obtained. The BLM should be cited as the data source in any products derived from these data. Any Users wishing to modify the data should describe the types of modifications they have performed. The User should not misrepresent the data, nor imply that changes made were approved or endorsed by BLM. This data may be updated by the BLM without notification.
  - access: BLM Energy, Minerals & Realty Management, Bureau of Land Management (BLM), Headquarters (HQ)
- https://hydro.nationalmap.gov/arcgis/rest/services/NHDPlus_HR/MapServer
  - copyright: USGS TNM – National Hydrography Dataset Plus High Resolution (NHDPlus HR). Data refreshed October, 2022.
  - license: —
  - access: USGS TNM – National Hydrography Dataset Plus High Resolution (NHDPlus HR). Data refreshed October, 2022.
- https://services5.arcgis.com/ttNGmDvKQA7oeDQ3/ArcGIS/rest/services/CPWAdminData/FeatureServer
  - copyright: Colorado Parks and Wildlife
  - license: This map is a product and property of the Colorado Parks and Wildlife, a division of the Colorado Department of Natural Resources. Care should be taken in interpreting these data. Written documents may accompany this map and should be referenced. The Colorado Department of Natural Resources is not responsible and shall not be liable to the user for damages of any kind arising out of the use of data or information provided by the Department, including the installation of the data or information, its use, or the results obtained from its use. ANY DATA OR INFORMATION PROVIDED BY THE DEPARTMENT OF NATURAL RESOURCES IS PROVIDED "AS IS" WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MECHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE. Data or information provided by the Department of Natural Resources shall be used and relied upon only at the user's sole risk, and the user agrees to indemnify and hold harmless the Department of Natural Resources, its officials, officers and employees from any liability arising out of the use of the data or information provided.
  - access: Colorado Parks and Wildlife
