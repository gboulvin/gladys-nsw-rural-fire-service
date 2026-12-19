export const feature = (guid, category, lon, lat, extra = {}) => ({
  type: 'Feature',
  geometry: {
    type: 'GeometryCollection',
    geometries: [
      { type: 'Point', coordinates: [lon, lat] },
      { type: 'GeometryCollection', geometries: [{ type: 'Polygon', coordinates: [[[0, 0]]] }] },
    ],
  },
  properties: {
    title: `Fire ${guid}`,
    link: 'https://www.rfs.nsw.gov.au/fire-information/fires-near-me',
    category,
    guid,
    description: `ALERT LEVEL: ${category} <br />LOCATION: MAIN RD, TOWN 2330 <br />COUNCIL AREA: Singleton <br />STATUS: Under control <br />TYPE: Bush Fire <br />FIRE: Yes <br />SIZE: 5 ha <br />RESPONSIBLE AGENCY: Rural Fire Service <br />UPDATED: 19 Dec 2026 13:59`,
    ...extra,
  },
});

// Home is Sydney: Newcastle is about 117 km away, Parramatta about 20 km.
export const FEED = {
  type: 'FeatureCollection',
  features: [
    feature('a', 'Advice', 151.2, -32.9),
    feature('b', 'Emergency Warning', 151.0, -33.82),
    { type: 'Feature', geometry: null, properties: { guid: 'c', category: 'Advice' } },
  ],
};
