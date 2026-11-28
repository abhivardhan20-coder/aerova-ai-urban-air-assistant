# Environmental data and provenance

AEROVA reports the US Air Quality Index supplied by Open-Meteo. Live air and weather values are estimates for a model grid cell. A household, street, school or person can experience different conditions. Station observations and official local advisories have their own locations, reporting times and scales. [Open-Meteo air quality documentation](https://open-meteo.com/en/docs/air-quality-api)

## Source register

The following primary sources were checked from 26 to 28 November 2026. The API documentation and licence pages are maintained online and do not specify a single publication date.

| ID | Source and scope | How AEROVA uses it | Limitation |
| --- | --- | --- | --- |
| ENV-AIR | Open-Meteo Air Quality API, global | Regional and global CAMS estimates of US AQI and the six pollutants in the table below | Near-surface model output. The provider describes a roughly 45 km global grid in India and a roughly 11 km European regional grid. Hourly values can be interpolated from coarser model output. [API and model table](https://open-meteo.com/en/docs/air-quality-api) |
| ENV-CAMS | Copernicus Atmosphere Monitoring Service, implemented by ECMWF, global and European products | Attribution for the atmospheric composition fields distributed by Open-Meteo | The global forecast runs twice daily. A new hourly validity time may belong to an existing model run. The European product uses the CAMS ENSEMBLE data providers. [Global dataset](https://ads.atmosphere.copernicus.eu/datasets/cams-global-atmospheric-composition-forecasts?tab=overview), [European ensemble documentation and contributors](https://confluence.ecmwf.int/spaces/CKB/pages/202173092/CAMS+Regional+European+air+quality+analysis+and+forecast+data+documentation) |
| ENV-WEATHER | Open-Meteo Weather Forecast API, worldwide | Current temperature and relative humidity at 2 m and wind speed at 10 m | Open-Meteo selects a weather model appropriate to the coordinates. Air and weather use independent grids and update schedules. [Weather API](https://open-meteo.com/en/docs) |
| ENV-GEO | Open-Meteo Geocoding API with GeoNames, worldwide | City and locality search, administrative area, country, representative coordinates and IANA time zone | Similar names may identify different places. Coordinates represent a locality and are rounded to two decimal places. Language coverage varies. [Geocoding API](https://open-meteo.com/en/docs/geocoding-api), [GeoNames attribution](https://www.geonames.org/export/) |
| ENV-AQI | US EPA / AirNow, US reporting standard | The six US AQI categories and severity-based outdoor precautions in Overview and Family Care | Use this standard wherever the app displays Open-Meteo US AQI. Indian authorities may report the same area under India's National AQI using other thresholds. [AirNow AQI basics](https://www.airnow.gov/aqi/aqi-basics/) · [Particle pollution activity guide](https://www.airnow.gov/sites/default/files/2023-03/air-quality-guide-for-particle-pollution_0.pdf) |

## Variables and units

| Displayed field | Provider field | Application unit |
| --- | --- | --- |
| Overall air quality index | `us_aqi` | US AQI, rounded to a whole index point |
| PM2.5 | `pm2_5` | µg/m³ |
| PM10 | `pm10` | µg/m³ |
| Nitrogen dioxide | `nitrogen_dioxide` | µg/m³ |
| Ozone | `ozone` | µg/m³ |
| Sulphur dioxide | `sulphur_dioxide` | µg/m³ |
| Carbon monoxide | `carbon_monoxide` | µg/m³ |
| Temperature, humidity, wind speed | `temperature_2m`, `relative_humidity_2m`, `wind_speed_10m` | °C, %, km/h |

The provider calculates the consolidated US AQI from pollutant-specific indices with their required averaging periods. In particular, the particulate matter index uses a preceding 24-hour average. The displayed PM2.5 value is an instantaneous modeled concentration. It cannot reproduce the US AQI by itself. AEROVA reads the supplied index and checks its unit. A missing index stays unavailable even when a particulate concentration exists. [Open-Meteo averaging rules](https://open-meteo.com/en/docs/air-quality-api)

| US AQI | Label |
| --- | --- |
| 0–50 | Good |
| 51–100 | Moderate |
| 101–150 | Unhealthy for Sensitive Groups |
| 151–200 | Unhealthy |
| 201–300 | Very Unhealthy |
| 301 and above | Hazardous |

Missing and invalid index values have the label “Unavailable.” The adapter validates each unit and finite number independently. It converts an explicitly labelled mg/m³ concentration to µg/m³ by multiplying by 1,000. Unsupported gas units such as ppb and negative concentrations yield JSON `null`. A reported zero remains zero. [US EPA reporting bands](https://www.airnow.gov/aqi/aqi-basics/)

## Requests and freshness

The air request asks for current US AQI and six pollutants plus four local calendar days of hourly US AQI and PM2.5. Some hours belong to the elapsed portion of the case day. Consumers use time stamps to identify future hours. Weather and place search are separate provider requests. The provider resolves the coordinates with `timezone=auto` and returns Unix seconds. The adapter converts these instants to ISO 8601 UTC strings. Local display uses the returned IANA zone, including half-hour offsets and daylight-saving changes. [Air Quality API time parameters](https://open-meteo.com/en/docs/air-quality-api), [Weather API time parameters](https://open-meteo.com/en/docs)

- `updatedAt` is the time represented by the air estimate. `fetchedAt` is the time AEROVA obtained the response. Neither is a station sampling time or a model initialization time.
- The server reuses a location snapshot for 15 minutes and coalesces concurrent requests. When model age exceeds two hours the data becomes stale. After a failed refresh, a prior snapshot carries its original times and a stale flag. The next retry can occur after one minute. At 24 hours of model or retrieval age it expires.
- The browser also reuses a recent forecast for the same city in the current tab within the server's freshness window. Manual refresh checks the server immediately.
- A weather outage leaves the air snapshot usable with weather values unavailable. Missing hourly values remain gaps. A failed air request with no usable cached snapshot returns HTTP 503. Live mode always retains its own provenance.
- Air and geocoding caches retain up to 256 entries each per server instance. Place search reuses a match for one day, or up to seven days on failure. Digests of normalized search strings serve as the cache keys. Coordinate requests are rounded to two decimal places before transmission. Independent instances have independent caches.
- Provider URLs come from a fixed HTTPS allowlist. Redirects are blocked. Requests have a 3.2-second deadline per attempt and an upstream response size limit of 256 KiB. A network failure, HTTP 408 or a server error can trigger one retry after 150 ms. An upstream rate limit ends that attempt sequence.
- The ChatGPT Sites release requests the normalized live forecast from AEROVA's Render backend. Sites sends rounded coordinates and the selected time zone. The forecast request has a 10-second deadline. [Deployment settings](DEPLOYMENT.md)

Open-Meteo receives the rounded area coordinates for the forecasts and the entered city search text for place lookup. These requests contain no household profile or assistant conversation. Its terms describe technical logs that may contain coordinates and are deleted after 90 days. [Open-Meteo privacy terms](https://open-meteo.com/en/terms)

## Reproducing an API check

With the app running locally, these requests use the same service as the dashboard. The live response varies with the provider's current model run.

```sh
curl "http://localhost:3000/api/geocode?q=New%20Delhi"
curl "http://localhost:3000/api/air-quality?lat=28.61&lon=77.21&mode=live"
curl "http://localhost:3000/api/air-quality?lat=28.61&lon=77.21&mode=demo&timezone=Asia%2FKolkata"
```

A live adapter check on **26 November 2026 at 10:42 UTC** returned New Delhi, Asia/Kolkata, six pollutant values and 96 hourly entries. The current air estimate represented 10:00 UTC and reported US AQI 198 and PM2.5 46.8 µg/m³. Weather returned 22.9 °C, 48% relative humidity and 3.3 km/h wind. The three public provider endpoints responded successfully. This dated record is excluded from the live data path.

Demo mode uses an authored four-day scenario beginning 26 November 2026 at local midnight. The snapshot represents 08:00 and gives New Delhi a sample US AQI of 168. Preset cities have illustrative values for exercising comparisons. Other coordinates share a reference scenario. All demo output is synthetic. Only explicit demo mode accesses those values.

## Attribution and hosting

Credit Open-Meteo and Copernicus CAMS alongside live air data. Credit Open-Meteo for weather and GeoNames for place search. Open-Meteo requires a link alongside displays of its data. The data licence is CC BY 4.0. AEROVA rounds coordinates and US AQI, normalizes units and timestamps, selects forecast fields and adds freshness labels. [Open-Meteo licence and required credit](https://open-meteo.com/en/licence), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [GeoNames](https://www.geonames.org/)

The configured public API service is for noncommercial use. At retrieval, Open-Meteo listed limits of 600 calls/minute, 5,000/hour and 10,000/day, with possible earlier limits on shared hosting. A commercial deployment needs the applicable subscription. Providing its key through the server-only `OPEN_METEO_API_KEY` selects the documented customer endpoint for each service. The live check above used the public service. [Terms and privacy](https://open-meteo.com/en/terms), [current plans and usage limits](https://open-meteo.com/en/pricing)
