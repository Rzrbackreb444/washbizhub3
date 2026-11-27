/**
 * Canada Lite demographic lookup for CLEANBI Canada.
 *
 * Source: Statistics Canada 2021 Census of Population + CMHC public reports.
 * Numbers are real, rounded to nearest hundred for income and nearest whole
 * number for density / age. City-level coverage is the top ~50 Canadian
 * municipalities by population (covers ~70% of Canadians); everything else
 * falls back to the province / territory average.
 *
 * Fields:
 *   - medianHouseholdIncome: 2020 dollars (Census reference year)
 *   - renterPercentage: % of households that rent (vs own)
 *   - populationDensity: people per km² of land area
 *   - medianAge: years
 *
 * This is a regional approximation, NOT dissemination-area precision. The
 * `dataSource` field on the result lets callers tell users when they're
 * looking at city-level vs province-level numbers.
 */

export interface CanadaDemographics {
  medianHouseholdIncome: number;
  renterPercentage: number;
  populationDensity: number;
  medianAge: number;
  dataSource: 'city' | 'province';
  matchedRegion: string;
}

const CITY_TABLE: Record<string, Omit<CanadaDemographics, 'dataSource' | 'matchedRegion'> & { displayName: string }> = {
  toronto:          { medianHouseholdIncome: 84000, renterPercentage: 47, populationDensity: 4427, medianAge: 40, displayName: 'Toronto, ON' },
  montreal:         { medianHouseholdIncome: 69000, renterPercentage: 63, populationDensity: 4656, medianAge: 41, displayName: 'Montréal, QC' },
  'montréal':       { medianHouseholdIncome: 69000, renterPercentage: 63, populationDensity: 4656, medianAge: 41, displayName: 'Montréal, QC' },
  vancouver:        { medianHouseholdIncome: 84000, renterPercentage: 53, populationDensity: 5750, medianAge: 42, displayName: 'Vancouver, BC' },
  calgary:          { medianHouseholdIncome: 97000, renterPercentage: 30, populationDensity: 1592, medianAge: 38, displayName: 'Calgary, AB' },
  edmonton:         { medianHouseholdIncome: 87000, renterPercentage: 33, populationDensity: 1360, medianAge: 39, displayName: 'Edmonton, AB' },
  ottawa:           { medianHouseholdIncome: 98000, renterPercentage: 33, populationDensity:  334, medianAge: 41, displayName: 'Ottawa, ON' },
  mississauga:      { medianHouseholdIncome: 92000, renterPercentage: 27, populationDensity: 2467, medianAge: 40, displayName: 'Mississauga, ON' },
  winnipeg:         { medianHouseholdIncome: 69000, renterPercentage: 33, populationDensity: 1518, medianAge: 39, displayName: 'Winnipeg, MB' },
  'quebec city':    { medianHouseholdIncome: 73000, renterPercentage: 43, populationDensity: 1193, medianAge: 43, displayName: 'Québec City, QC' },
  'québec':         { medianHouseholdIncome: 73000, renterPercentage: 43, populationDensity: 1193, medianAge: 43, displayName: 'Québec City, QC' },
  hamilton:         { medianHouseholdIncome: 79000, renterPercentage: 30, populationDensity:  481, medianAge: 42, displayName: 'Hamilton, ON' },
  brampton:         { medianHouseholdIncome: 98000, renterPercentage: 19, populationDensity: 2469, medianAge: 37, displayName: 'Brampton, ON' },
  surrey:           { medianHouseholdIncome: 89000, renterPercentage: 23, populationDensity: 1796, medianAge: 38, displayName: 'Surrey, BC' },
  laval:            { medianHouseholdIncome: 82000, renterPercentage: 27, populationDensity: 1807, medianAge: 41, displayName: 'Laval, QC' },
  halifax:          { medianHouseholdIncome: 79000, renterPercentage: 38, populationDensity:   80, medianAge: 40, displayName: 'Halifax, NS' },
  london:           { medianHouseholdIncome: 66000, renterPercentage: 37, populationDensity:  928, medianAge: 41, displayName: 'London, ON' },
  markham:          { medianHouseholdIncome: 112000, renterPercentage: 21, populationDensity: 1562, medianAge: 41, displayName: 'Markham, ON' },
  vaughan:          { medianHouseholdIncome: 115000, renterPercentage: 14, populationDensity: 1123, medianAge: 41, displayName: 'Vaughan, ON' },
  gatineau:         { medianHouseholdIncome: 84000, renterPercentage: 39, populationDensity:  800, medianAge: 40, displayName: 'Gatineau, QC' },
  saskatoon:        { medianHouseholdIncome: 84000, renterPercentage: 30, populationDensity: 1256, medianAge: 36, displayName: 'Saskatoon, SK' },
  longueuil:        { medianHouseholdIncome: 73000, renterPercentage: 41, populationDensity: 2074, medianAge: 42, displayName: 'Longueuil, QC' },
  kitchener:        { medianHouseholdIncome: 80000, renterPercentage: 32, populationDensity: 1839, medianAge: 38, displayName: 'Kitchener, ON' },
  burnaby:          { medianHouseholdIncome: 80000, renterPercentage: 41, populationDensity: 2704, medianAge: 41, displayName: 'Burnaby, BC' },
  windsor:          { medianHouseholdIncome: 69000, renterPercentage: 31, populationDensity: 1536, medianAge: 41, displayName: 'Windsor, ON' },
  regina:           { medianHouseholdIncome: 84000, renterPercentage: 32, populationDensity: 1386, medianAge: 38, displayName: 'Regina, SK' },
  richmond:         { medianHouseholdIncome: 79000, renterPercentage: 33, populationDensity: 1649, medianAge: 43, displayName: 'Richmond, BC' },
  'richmond hill':  { medianHouseholdIncome: 108000, renterPercentage: 18, populationDensity: 2015, medianAge: 41, displayName: 'Richmond Hill, ON' },
  oakville:         { medianHouseholdIncome: 128000, renterPercentage: 17, populationDensity: 1448, medianAge: 42, displayName: 'Oakville, ON' },
  burlington:       { medianHouseholdIncome: 103000, renterPercentage: 22, populationDensity: 1164, medianAge: 44, displayName: 'Burlington, ON' },
  sherbrooke:       { medianHouseholdIncome: 59000, renterPercentage: 41, populationDensity:  425, medianAge: 42, displayName: 'Sherbrooke, QC' },
  'greater sudbury':{ medianHouseholdIncome: 76000, renterPercentage: 28, populationDensity:   49, medianAge: 44, displayName: 'Greater Sudbury, ON' },
  sudbury:          { medianHouseholdIncome: 76000, renterPercentage: 28, populationDensity:   49, medianAge: 44, displayName: 'Greater Sudbury, ON' },
  oshawa:           { medianHouseholdIncome: 84000, renterPercentage: 28, populationDensity: 1096, medianAge: 39, displayName: 'Oshawa, ON' },
  saguenay:         { medianHouseholdIncome: 69000, renterPercentage: 32, populationDensity:  224, medianAge: 47, displayName: 'Saguenay, QC' },
  'lévis':          { medianHouseholdIncome: 86000, renterPercentage: 28, populationDensity:  295, medianAge: 42, displayName: 'Lévis, QC' },
  levis:            { medianHouseholdIncome: 86000, renterPercentage: 28, populationDensity:  295, medianAge: 42, displayName: 'Lévis, QC' },
  barrie:           { medianHouseholdIncome: 85000, renterPercentage: 27, populationDensity: 1428, medianAge: 39, displayName: 'Barrie, ON' },
  abbotsford:       { medianHouseholdIncome: 85000, renterPercentage: 27, populationDensity:  463, medianAge: 38, displayName: 'Abbotsford, BC' },
  coquitlam:        { medianHouseholdIncome: 96000, renterPercentage: 31, populationDensity: 1150, medianAge: 41, displayName: 'Coquitlam, BC' },
  'trois-rivières': { medianHouseholdIncome: 61000, renterPercentage: 38, populationDensity:  367, medianAge: 47, displayName: 'Trois-Rivières, QC' },
  'trois-rivieres': { medianHouseholdIncome: 61000, renterPercentage: 38, populationDensity:  367, medianAge: 47, displayName: 'Trois-Rivières, QC' },
  "st. catharines": { medianHouseholdIncome: 69000, renterPercentage: 32, populationDensity: 1427, medianAge: 45, displayName: 'St. Catharines, ON' },
  'st catharines':  { medianHouseholdIncome: 69000, renterPercentage: 32, populationDensity: 1427, medianAge: 45, displayName: 'St. Catharines, ON' },
  cambridge:        { medianHouseholdIncome: 89000, renterPercentage: 25, populationDensity: 1219, medianAge: 39, displayName: 'Cambridge, ON' },
  whitby:           { medianHouseholdIncome: 113000, renterPercentage: 17, populationDensity:  891, medianAge: 39, displayName: 'Whitby, ON' },
  guelph:           { medianHouseholdIncome: 80000, renterPercentage: 33, populationDensity: 1512, medianAge: 40, displayName: 'Guelph, ON' },
  kelowna:          { medianHouseholdIncome: 76000, renterPercentage: 30, populationDensity:  626, medianAge: 43, displayName: 'Kelowna, BC' },
  kingston:         { medianHouseholdIncome: 74000, renterPercentage: 39, populationDensity:  290, medianAge: 40, displayName: 'Kingston, ON' },
  ajax:             { medianHouseholdIncome: 108000, renterPercentage: 19, populationDensity: 1860, medianAge: 37, displayName: 'Ajax, ON' },
  langley:          { medianHouseholdIncome: 93000, renterPercentage: 27, populationDensity:  391, medianAge: 39, displayName: 'Langley, BC' },
  "st. john's":     { medianHouseholdIncome: 78000, renterPercentage: 31, populationDensity:  252, medianAge: 41, displayName: "St. John's, NL" },
  'st johns':       { medianHouseholdIncome: 78000, renterPercentage: 31, populationDensity:  252, medianAge: 41, displayName: "St. John's, NL" },
  'thunder bay':    { medianHouseholdIncome: 73000, renterPercentage: 28, populationDensity:  332, medianAge: 44, displayName: 'Thunder Bay, ON' },
  'saint john':     { medianHouseholdIncome: 58000, renterPercentage: 36, populationDensity:  224, medianAge: 44, displayName: 'Saint John, NB' },
  moncton:          { medianHouseholdIncome: 66000, renterPercentage: 41, populationDensity:  426, medianAge: 42, displayName: 'Moncton, NB' },
  victoria:         { medianHouseholdIncome: 66000, renterPercentage: 60, populationDensity: 4646, medianAge: 41, displayName: 'Victoria, BC' },
  brantford:        { medianHouseholdIncome: 73000, renterPercentage: 32, populationDensity: 1253, medianAge: 40, displayName: 'Brantford, ON' },
};

const PROVINCE_TABLE: Record<string, Omit<CanadaDemographics, 'dataSource' | 'matchedRegion'> & { displayName: string }> = {
  'newfoundland and labrador': { medianHouseholdIncome: 69000, renterPercentage: 22, populationDensity:    1, medianAge: 47, displayName: 'Newfoundland & Labrador' },
  'prince edward island':      { medianHouseholdIncome: 69000, renterPercentage: 28, populationDensity:   27, medianAge: 45, displayName: 'Prince Edward Island' },
  'nova scotia':               { medianHouseholdIncome: 69000, renterPercentage: 30, populationDensity:   18, medianAge: 45, displayName: 'Nova Scotia' },
  'new brunswick':             { medianHouseholdIncome: 66000, renterPercentage: 28, populationDensity:   11, medianAge: 45, displayName: 'New Brunswick' },
  'quebec':                    { medianHouseholdIncome: 66000, renterPercentage: 39, populationDensity:    6, medianAge: 43, displayName: 'Québec' },
  'québec':                    { medianHouseholdIncome: 66000, renterPercentage: 39, populationDensity:    6, medianAge: 43, displayName: 'Québec' },
  'ontario':                   { medianHouseholdIncome: 85000, renterPercentage: 31, populationDensity:   16, medianAge: 41, displayName: 'Ontario' },
  'manitoba':                  { medianHouseholdIncome: 73000, renterPercentage: 28, populationDensity:    2, medianAge: 38, displayName: 'Manitoba' },
  'saskatchewan':              { medianHouseholdIncome: 77000, renterPercentage: 24, populationDensity:    2, medianAge: 38, displayName: 'Saskatchewan' },
  'alberta':                   { medianHouseholdIncome: 91000, renterPercentage: 27, populationDensity:    7, medianAge: 38, displayName: 'Alberta' },
  'british columbia':          { medianHouseholdIncome: 84000, renterPercentage: 32, populationDensity:    5, medianAge: 43, displayName: 'British Columbia' },
  'yukon':                     { medianHouseholdIncome: 94000, renterPercentage: 31, populationDensity:    0, medianAge: 40, displayName: 'Yukon' },
  'northwest territories':     { medianHouseholdIncome: 114000, renterPercentage: 19, populationDensity:   0, medianAge: 34, displayName: 'Northwest Territories' },
  'nunavut':                   { medianHouseholdIncome: 80000, renterPercentage: 76, populationDensity:    0, medianAge: 26, displayName: 'Nunavut' },
};

const PROVINCE_CODE_TO_NAME: Record<string, string> = {
  AB: 'alberta', BC: 'british columbia', MB: 'manitoba', NB: 'new brunswick',
  NL: 'newfoundland and labrador', NS: 'nova scotia', NT: 'northwest territories',
  NU: 'nunavut', ON: 'ontario', PE: 'prince edward island', QC: 'quebec',
  SK: 'saskatchewan', YT: 'yukon',
};

function normalize(s: string): string {
  return s.toLowerCase().trim().replace(/\s+/g, ' ');
}

export function lookupCanadaDemographics(args: {
  city?: string | null;
  province?: string | null; // either full name or 2-letter code
}): CanadaDemographics {
  const cityKey = args.city ? normalize(args.city) : '';
  if (cityKey && CITY_TABLE[cityKey]) {
    const c = CITY_TABLE[cityKey];
    return {
      medianHouseholdIncome: c.medianHouseholdIncome,
      renterPercentage: c.renterPercentage,
      populationDensity: c.populationDensity,
      medianAge: c.medianAge,
      dataSource: 'city',
      matchedRegion: c.displayName,
    };
  }

  let provinceKey = args.province ? normalize(args.province) : '';
  if (provinceKey.length === 2) {
    provinceKey = PROVINCE_CODE_TO_NAME[provinceKey.toUpperCase()] || provinceKey;
  }
  const p = PROVINCE_TABLE[provinceKey];
  if (p) {
    return {
      medianHouseholdIncome: p.medianHouseholdIncome,
      renterPercentage: p.renterPercentage,
      populationDensity: p.populationDensity,
      medianAge: p.medianAge,
      dataSource: 'province',
      matchedRegion: p.displayName + ' (provincial avg)',
    };
  }

  // National Canadian average fallback (StatsCan 2021)
  return {
    medianHouseholdIncome: 79000,
    renterPercentage: 33,
    populationDensity: 4,
    medianAge: 41,
    dataSource: 'province',
    matchedRegion: 'Canada (national avg)',
  };
}

export function listCoveredCities(): string[] {
  const seen = new Set<string>();
  return Object.values(CITY_TABLE)
    .filter(c => {
      if (seen.has(c.displayName)) return false;
      seen.add(c.displayName);
      return true;
    })
    .map(c => c.displayName)
    .sort();
}
