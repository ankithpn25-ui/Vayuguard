import {
  buildPollutantMetrics,
  CITY_PRESETS,
  getAqiSeverity,
} from '../src/lib/aqiUtils.ts';
import type {
  AqiDashboardData,
  DataMode,
  HourlyPoint,
  WardBreakdown,
} from '../src/types.ts';

interface DemoSeed {
  id: string;
  displayName: string;
  region: string;
  latitude: number;
  longitude: number;
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
  hourlyMultipliers: number[];
  wards: Array<{
    id: string;
    wardName: string;
    sectorType: string;
    latOffset: number;
    lonOffset: number;
    pm25Factor: number;
    pm10Factor: number;
    no2Factor: number;
  }>;
}

const DEMO_SEEDS: Record<string, DemoSeed> = {
  'delhi-anand-vihar': {
    id: 'delhi-anand-vihar',
    displayName: 'Delhi (Anand Vihar)',
    region: 'East Delhi NCR, India',
    latitude: 28.6469,
    longitude: 77.316,
    pm25: 214.5,
    pm10: 368.0,
    no2: 54.2,
    so2: 18.4,
    co: 2.35,
    o3: 32.0,
    hourlyMultipliers: [
      1.08, 1.12, 1.15, 1.18, 1.16, 1.11, 1.06, 1.02, 0.96, 0.89, 0.82, 0.76,
      0.73, 0.71, 0.74, 0.79, 0.86, 0.94, 1.03, 1.09, 1.13, 1.11, 1.05, 1.0,
    ],
    wards: [
      {
        id: 'av-isbt',
        wardName: 'Anand Vihar ISBT Terminal',
        sectorType: 'Heavy Transit Hub',
        latOffset: 0.0,
        lonOffset: 0.0,
        pm25Factor: 1.06,
        pm10Factor: 1.09,
        no2Factor: 1.14,
      },
      {
        id: 'av-patparganj',
        wardName: 'Patparganj Industrial Area',
        sectorType: 'Industrial Corridor',
        latOffset: -0.018,
        lonOffset: -0.024,
        pm25Factor: 1.02,
        pm10Factor: 1.04,
        no2Factor: 1.05,
      },
      {
        id: 'av-karkardooma',
        wardName: 'Karkardooma Residential Park',
        sectorType: 'Urban Residential',
        latOffset: 0.016,
        lonOffset: -0.019,
        pm25Factor: 0.88,
        pm10Factor: 0.86,
        no2Factor: 0.84,
      },
    ],
  },
  'kharagpur-iit': {
    id: 'kharagpur-iit',
    displayName: 'Kharagpur (IIT Campus)',
    region: 'Paschim Medinipur, West Bengal',
    latitude: 22.3149,
    longitude: 87.3105,
    pm25: 68.4,
    pm10: 118.0,
    no2: 19.6,
    so2: 8.2,
    co: 0.88,
    o3: 44.5,
    hourlyMultipliers: [
      0.95, 0.98, 1.02, 1.05, 1.08, 1.06, 1.01, 0.94, 0.86, 0.78, 0.72, 0.69,
      0.68, 0.7, 0.74, 0.81, 0.88, 0.96, 1.04, 1.07, 1.05, 1.02, 0.99, 1.0,
    ],
    wards: [
      {
        id: 'kgp-main',
        wardName: 'IIT Kharagpur Academic Zone',
        sectorType: 'Green Campus Core',
        latOffset: 0.0,
        lonOffset: 0.0,
        pm25Factor: 0.86,
        pm10Factor: 0.84,
        no2Factor: 0.78,
      },
      {
        id: 'kgp-techmarket',
        wardName: 'Tech Market & Puri Gate',
        sectorType: 'Commercial & Traffic',
        latOffset: 0.014,
        lonOffset: 0.012,
        pm25Factor: 1.05,
        pm10Factor: 1.08,
        no2Factor: 1.15,
      },
      {
        id: 'kgp-station',
        wardName: 'Kharagpur Junction Ward',
        sectorType: 'Rail & Freight Corridor',
        latOffset: 0.028,
        lonOffset: 0.018,
        pm25Factor: 1.18,
        pm10Factor: 1.22,
        no2Factor: 1.24,
      },
    ],
  },
  'mumbai-bandra': {
    id: 'mumbai-bandra',
    displayName: 'Mumbai (Bandra)',
    region: 'Mumbai Suburban, Maharashtra',
    latitude: 19.0596,
    longitude: 72.8295,
    pm25: 62.8,
    pm10: 132.5,
    no2: 28.4,
    so2: 11.2,
    co: 1.18,
    o3: 39.2,
    hourlyMultipliers: [
      0.92, 0.9, 0.88, 0.89, 0.94, 1.02, 1.09, 1.12, 1.06, 0.94, 0.82, 0.76,
      0.74, 0.75, 0.79, 0.84, 0.93, 1.05, 1.14, 1.11, 1.06, 1.01, 0.98, 1.0,
    ],
    wards: [
      {
        id: 'bom-bkc',
        wardName: 'Bandra-Kurla Complex (BKC)',
        sectorType: 'Commercial & Arterial',
        latOffset: 0.008,
        lonOffset: 0.032,
        pm25Factor: 1.14,
        pm10Factor: 1.16,
        no2Factor: 1.25,
      },
      {
        id: 'bom-pali',
        wardName: 'Pali Hill & Carter Road',
        sectorType: 'Coastal Residential',
        latOffset: 0.004,
        lonOffset: -0.011,
        pm25Factor: 0.84,
        pm10Factor: 0.87,
        no2Factor: 0.79,
      },
      {
        id: 'bom-kherwadi',
        wardName: 'Bandra East / WEH Junction',
        sectorType: 'Expressway Corridor',
        latOffset: 0.006,
        lonOffset: 0.014,
        pm25Factor: 1.09,
        pm10Factor: 1.12,
        no2Factor: 1.19,
      },
    ],
  },
  'bengaluru-whitefield': {
    id: 'bengaluru-whitefield',
    displayName: 'Bengaluru (Whitefield)',
    region: 'Bengaluru Urban, Karnataka',
    latitude: 12.9698,
    longitude: 77.7499,
    pm25: 38.2,
    pm10: 76.4,
    no2: 18.2,
    so2: 5.4,
    co: 0.72,
    o3: 41.0,
    hourlyMultipliers: [
      0.84, 0.82, 0.81, 0.83, 0.88, 0.95, 1.04, 1.12, 1.08, 0.96, 0.85, 0.78,
      0.75, 0.74, 0.77, 0.83, 0.92, 1.06, 1.15, 1.1, 1.02, 0.96, 0.91, 1.0,
    ],
    wards: [
      {
        id: 'blr-itpl',
        wardName: 'ITPL Main Road & Graphite',
        sectorType: 'Tech Corridor',
        latOffset: 0.016,
        lonOffset: -0.015,
        pm25Factor: 1.08,
        pm10Factor: 1.12,
        no2Factor: 1.18,
      },
      {
        id: 'blr-hopefarm',
        wardName: 'Hope Farm Circle',
        sectorType: 'Transit Junction',
        latOffset: 0.014,
        lonOffset: 0.009,
        pm25Factor: 1.12,
        pm10Factor: 1.15,
        no2Factor: 1.21,
      },
      {
        id: 'blr-varthur',
        wardName: 'Varthur Lake Buffer Zone',
        sectorType: 'Green & Lakefront',
        latOffset: -0.022,
        lonOffset: -0.008,
        pm25Factor: 0.79,
        pm10Factor: 0.82,
        no2Factor: 0.74,
      },
    ],
  },
};

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildCustomDemoSeed(query: string): DemoSeed {
  const hash = hashString(query.toLowerCase());
  const pm25 = 24 + (hash % 150);
  const pm10 = pm25 * (1.55 + ((hash % 40) / 100));
  const no2 = 12 + (hash % 36);
  const so2 = 4 + (hash % 18);
  const co = 0.5 + ((hash % 22) / 10);
  const o3 = 26 + (hash % 34);
  const lat = 12 + ((hash % 1800) / 100);
  const lon = 72 + ((hash % 1600) / 100);

  return {
    id: `custom-${hash}`,
    displayName: query.trim(),
    region: 'Custom Hyperlocal Query',
    latitude: Number(lat.toFixed(4)),
    longitude: Number(lon.toFixed(4)),
    pm25,
    pm10,
    no2,
    so2,
    co,
    o3,
    hourlyMultipliers: [
      0.94, 0.97, 1.0, 1.03, 1.05, 1.04, 1.0, 0.95, 0.89, 0.82, 0.76, 0.73,
      0.72, 0.74, 0.78, 0.84, 0.91, 0.99, 1.06, 1.08, 1.04, 1.01, 0.97, 1.0,
    ],
    wards: [
      {
        id: 'ward-central',
        wardName: `${query.trim()} Central Transit`,
        sectorType: 'Urban Core',
        latOffset: 0,
        lonOffset: 0,
        pm25Factor: 1.08,
        pm10Factor: 1.1,
        no2Factor: 1.15,
      },
      {
        id: 'ward-industrial',
        wardName: `${query.trim()} Outer Arterial`,
        sectorType: 'Mixed Commercial',
        latOffset: 0.02,
        lonOffset: -0.02,
        pm25Factor: 1.01,
        pm10Factor: 1.03,
        no2Factor: 1.04,
      },
      {
        id: 'ward-green',
        wardName: `${query.trim()} Residential Belt`,
        sectorType: 'Residential & Parkland',
        latOffset: -0.02,
        lonOffset: 0.02,
        pm25Factor: 0.84,
        pm10Factor: 0.82,
        no2Factor: 0.8,
      },
    ],
  };
}

function buildDemoDashboard(seed: DemoSeed): AqiDashboardData {
  const { pollutants, overallAqi, dominantPollutant } = buildPollutantMetrics({
    pm25: seed.pm25,
    pm10: seed.pm10,
    no2: seed.no2,
    so2: seed.so2,
    co: seed.co,
    o3: seed.o3,
  });

  const now = new Date();
  const hourlyTrend: HourlyPoint[] = seed.hourlyMultipliers.map((mult, idx) => {
    const hoursAgo = 23 - idx;
    const t = new Date(now.getTime() - hoursAgo * 3600 * 1000);
    const pm25 = Number((seed.pm25 * mult).toFixed(1));
    const pm10 = Number((seed.pm10 * mult).toFixed(1));
    const no2 = Number((seed.no2 * (0.9 + (mult - 0.8) * 0.5)).toFixed(1));
    const o3 = Number((seed.o3 * (1.2 - (mult - 0.8) * 0.4)).toFixed(1));
    const pointMetrics = buildPollutantMetrics({
      pm25,
      pm10,
      no2,
      so2: seed.so2,
      co: seed.co,
      o3,
    });
    const hourLabel = `${String(t.getHours()).padStart(2, '0')}:00`;
    return {
      timestamp: t.toISOString(),
      hourLabel,
      aqi: pointMetrics.overallAqi,
      pm25,
      pm10,
      o3,
    };
  });

  const wards: WardBreakdown[] = seed.wards.map((w) => {
    const wardMetrics = buildPollutantMetrics({
      pm25: seed.pm25 * w.pm25Factor,
      pm10: seed.pm10 * w.pm10Factor,
      no2: seed.no2 * w.no2Factor,
      so2: seed.so2,
      co: seed.co,
      o3: seed.o3,
    });
    return {
      id: w.id,
      wardName: w.wardName,
      sectorType: w.sectorType,
      coordinates: `${(seed.latitude + w.latOffset).toFixed(3)}°N, ${(
        seed.longitude + w.lonOffset
      ).toFixed(3)}°E`,
      aqi: wardMetrics.overallAqi,
      severity: getAqiSeverity(wardMetrics.overallAqi),
      pm25: Number((seed.pm25 * w.pm25Factor).toFixed(1)),
      dominantPollutant: wardMetrics.dominantPollutant,
      deltaFromCity: wardMetrics.overallAqi - overallAqi,
    };
  });

  return {
    locationId: seed.id,
    displayName: seed.displayName,
    region: seed.region,
    latitude: seed.latitude,
    longitude: seed.longitude,
    dataMode: 'demo',
    sourceAttribution: 'Curated Hyperlocal Reference Profile (Demo Mode)',
    observedAt: now.toISOString(),
    aqi: overallAqi,
    severity: getAqiSeverity(overallAqi),
    dominantPollutant,
    pollutants,
    hourlyTrend,
    wards,
  };
}

interface GeoResult {
  displayName: string;
  region: string;
  latitude: number;
  longitude: number;
}

async function geocodeQuery(query: string): Promise<GeoResult | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

  const isPincode = /^\d{4,6}$/.test(trimmed);

  if (!isPincode) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', trimmed);
    url.searchParams.set('count', '3');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (res.ok) {
      const json = (await res.json()) as {
        results?: Array<{
          name: string;
          admin1?: string;
          country?: string;
          latitude: number;
          longitude: number;
        }>;
      };
      if (json.results && json.results.length > 0) {
        const best = json.results[0];
        return {
          displayName: best.name,
          region: [best.admin1, best.country].filter(Boolean).join(', '),
          latitude: best.latitude,
          longitude: best.longitude,
        };
      }
    }
  }

  // Fallback / Pincode search via OpenStreetMap Nominatim
  const nomUrl = new URL('https://nominatim.openstreetmap.org/search');
  nomUrl.searchParams.set('q', isPincode ? `${trimmed}, India` : trimmed);
  nomUrl.searchParams.set('format', 'json');
  nomUrl.searchParams.set('limit', '1');
  nomUrl.searchParams.set('addressdetails', '1');

  const nomRes = await fetch(nomUrl.toString(), {
    headers: { 'User-Agent': 'VayuGuardAI/1.0' },
    signal: AbortSignal.timeout(8000),
  });
  if (!nomRes.ok) return null;

  const nomJson = (await nomRes.json()) as Array<{
    display_name: string;
    lat: string;
    lon: string;
    address?: {
      city?: string;
      town?: string;
      village?: string;
      state_district?: string;
      state?: string;
      country?: string;
    };
  }>;
  if (!nomJson.length) return null;

  const first = nomJson[0];
  const addr = first.address;
  const locality =
    addr?.city || addr?.town || addr?.village || addr?.state_district || trimmed;
  const region = [addr?.state, addr?.country].filter(Boolean).join(', ');
  return {
    displayName: isPincode ? `${locality} (${trimmed})` : locality,
    region: region || first.display_name,
    latitude: Number(first.lat),
    longitude: Number(first.lon),
  };
}

interface OpenMeteoAirResponse {
  latitude: number;
  longitude: number;
  current?: {
    time: string;
    pm10?: number;
    pm2_5?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
  };
  hourly?: {
    time: string[];
    pm10?: Array<number | null>;
    pm2_5?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
  };
}

function convertOpenMeteoConcentrations(vals: {
  pm2_5?: number | null;
  pm10?: number | null;
  nitrogen_dioxide?: number | null;
  sulphur_dioxide?: number | null;
  carbon_monoxide?: number | null;
  ozone?: number | null;
}) {
  return {
    pm25: vals.pm2_5 ?? 0,
    pm10: vals.pm10 ?? 0,
    no2: (vals.nitrogen_dioxide ?? 0) / 1.88,
    so2: (vals.sulphur_dioxide ?? 0) / 2.62,
    co: (vals.carbon_monoxide ?? 0) / 1145,
    o3: (vals.ozone ?? 0) / 1.96,
  };
}

export async function fetchAqiData(params: {
  presetId?: string;
  query?: string;
  mode: DataMode;
}): Promise<AqiDashboardData> {
  const { presetId, query, mode } = params;

  const matchedPreset = presetId
    ? CITY_PRESETS.find((p) => p.id === presetId)
    : undefined;

  if (mode === 'demo') {
    if (matchedPreset && DEMO_SEEDS[matchedPreset.id]) {
      return buildDemoDashboard(DEMO_SEEDS[matchedPreset.id]);
    }
    if (query) {
      const normalized = query.trim().toLowerCase();
      const presetByName = CITY_PRESETS.find(
        (p) =>
          p.label.toLowerCase().includes(normalized) ||
          p.searchQuery.toLowerCase() === normalized
      );
      if (presetByName && DEMO_SEEDS[presetByName.id]) {
        return buildDemoDashboard(DEMO_SEEDS[presetByName.id]);
      }
      return buildDemoDashboard(buildCustomDemoSeed(query));
    }
    return buildDemoDashboard(DEMO_SEEDS['delhi-anand-vihar']);
  }

  // LIVE DATA MODE via Open-Meteo Air Quality API
  let displayName = matchedPreset?.label ?? '';
  let region = matchedPreset?.region ?? '';
  let lat = matchedPreset?.latitude ?? 0;
  let lon = matchedPreset?.longitude ?? 0;
  let locationId = matchedPreset?.id ?? 'custom-live';

  if (!matchedPreset) {
    if (!query || !query.trim()) {
      throw new Error('Please enter a city name or pincode to query live data.');
    }
    const geo = await geocodeQuery(query);
    if (!geo) {
      throw new Error(`Could not locate "${query.trim()}". Try a city name or 6-digit pincode.`);
    }
    displayName = geo.displayName;
    region = geo.region;
    lat = geo.latitude;
    lon = geo.longitude;
    locationId = `live-${lat.toFixed(3)}-${lon.toFixed(3)}`;
  }

  const seedForWards = matchedPreset ? DEMO_SEEDS[matchedPreset.id] : undefined;
  const wardMeta = seedForWards
    ? seedForWards.wards.map((w) => ({
        id: w.id,
        wardName: w.wardName,
        sectorType: w.sectorType,
        lat: Number((lat + w.latOffset).toFixed(4)),
        lon: Number((lon + w.lonOffset).toFixed(4)),
      }))
    : [
        {
          id: 'ward-central',
          wardName: `${displayName} Central Core`,
          sectorType: 'Urban Core',
          lat: Number(lat.toFixed(4)),
          lon: Number(lon.toFixed(4)),
        },
        {
          id: 'ward-north',
          wardName: `${displayName} North Transit Sector`,
          sectorType: 'Arterial Corridor',
          lat: Number((lat + 0.032).toFixed(4)),
          lon: Number((lon - 0.025).toFixed(4)),
        },
        {
          id: 'ward-south',
          wardName: `${displayName} South Residential Belt`,
          sectorType: 'Residential Buffer',
          lat: Number((lat - 0.028).toFixed(4)),
          lon: Number((lon + 0.029).toFixed(4)),
        },
      ];

  const latList = [lat, ...wardMeta.map((w) => w.lat)].join(',');
  const lonList = [lon, ...wardMeta.map((w) => w.lon)].join(',');

  const aqUrl = new URL('https://air-quality-api.open-meteo.com/v1/air-quality');
  aqUrl.searchParams.set('latitude', latList);
  aqUrl.searchParams.set('longitude', lonList);
  aqUrl.searchParams.set(
    'current',
    'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set(
    'hourly',
    'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  aqUrl.searchParams.set('past_days', '1');
  aqUrl.searchParams.set('forecast_days', '1');
  aqUrl.searchParams.set('timezone', 'auto');

  const aqRes = await fetch(aqUrl.toString(), { signal: AbortSignal.timeout(10000) });
  if (!aqRes.ok) {
    throw new Error(`Live air quality service returned HTTP ${aqRes.status}.`);
  }

  const rawPayload = (await aqRes.json()) as OpenMeteoAirResponse | OpenMeteoAirResponse[];
  const locations = Array.isArray(rawPayload) ? rawPayload : [rawPayload];
  const primary = locations[0];
  if (!primary?.current) {
    throw new Error('Live air quality feed did not return current pollutant readings.');
  }

  const currentConcs = convertOpenMeteoConcentrations(primary.current);
  const { pollutants, overallAqi, dominantPollutant } = buildPollutantMetrics(currentConcs);

  // Build 24-hour trend up to the current hour
  const hourly = primary.hourly;
  const hourlyTrend: HourlyPoint[] = [];
  if (hourly?.time?.length) {
    const currentIso = primary.current.time.slice(0, 13);
    let endIndex = hourly.time.findIndex((t) => t.startsWith(currentIso));
    if (endIndex < 0) {
      endIndex = Math.min(23, hourly.time.length - 1);
    }
    const startIndex = Math.max(0, endIndex - 23);
    for (let i = startIndex; i <= endIndex; i++) {
      const concs = convertOpenMeteoConcentrations({
        pm2_5: hourly.pm2_5?.[i],
        pm10: hourly.pm10?.[i],
        nitrogen_dioxide: hourly.nitrogen_dioxide?.[i],
        sulphur_dioxide: hourly.sulphur_dioxide?.[i],
        carbon_monoxide: hourly.carbon_monoxide?.[i],
        ozone: hourly.ozone?.[i],
      });
      const pt = buildPollutantMetrics(concs);
      const tStr = hourly.time[i];
      hourlyTrend.push({
        timestamp: tStr,
        hourLabel: tStr.slice(11, 16),
        aqi: pt.overallAqi,
        pm25: Number(concs.pm25.toFixed(1)),
        pm10: Number(concs.pm10.toFixed(1)),
        o3: Number(concs.o3.toFixed(1)),
      });
    }
  }

  const wards: WardBreakdown[] = wardMeta.map((meta, idx) => {
    const loc = locations[idx + 1] ?? primary;
    const concs = convertOpenMeteoConcentrations(loc.current ?? primary.current ?? {});
    const metrics = buildPollutantMetrics(concs);
    return {
      id: meta.id,
      wardName: meta.wardName,
      sectorType: meta.sectorType,
      coordinates: `${meta.lat.toFixed(3)}°N, ${meta.lon.toFixed(3)}°E`,
      aqi: metrics.overallAqi,
      severity: getAqiSeverity(metrics.overallAqi),
      pm25: Number(concs.pm25.toFixed(1)),
      dominantPollutant: metrics.dominantPollutant,
      deltaFromCity: metrics.overallAqi - overallAqi,
    };
  });

  return {
    locationId,
    displayName,
    region: region || `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`,
    latitude: lat,
    longitude: lon,
    dataMode: 'live',
    sourceAttribution: 'Open-Meteo CAMS / Global Air Quality Network (Live)',
    observedAt: new Date().toISOString(),
    aqi: overallAqi,
    severity: getAqiSeverity(overallAqi),
    dominantPollutant,
    pollutants,
    hourlyTrend,
    wards,
  };
}
