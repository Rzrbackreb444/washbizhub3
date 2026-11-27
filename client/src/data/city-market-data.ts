export type CityMarketInfo = {
  region: string;
  startupCost: string;
  avgLease: string;
  stateTax: string;
};

export const CITY_MARKET_DATA: Record<string, CityMarketInfo> = {
  "houston-texas": { region: "South", startupCost: "$300K-$750K", avgLease: "$12-$24", stateTax: "None" },
  "chicago-illinois": { region: "Midwest", startupCost: "$350K-$850K", avgLease: "$16-$32", stateTax: "4.95%" },
  "los-angeles-california": { region: "West", startupCost: "$400K-$950K", avgLease: "$22-$42", stateTax: "Up to 13.3%" },
  "dallas-texas": { region: "South", startupCost: "$300K-$750K", avgLease: "$14-$28", stateTax: "None" },
  "atlanta-georgia": { region: "South", startupCost: "$325K-$780K", avgLease: "$16-$30", stateTax: "5.49%" },
  "miami-florida": { region: "South", startupCost: "$375K-$900K", avgLease: "$22-$40", stateTax: "None" },
  "phoenix-arizona": { region: "Southwest", startupCost: "$280K-$700K", avgLease: "$14-$26", stateTax: "2.5%" },
  "philadelphia-pennsylvania": { region: "Northeast", startupCost: "$350K-$850K", avgLease: "$14-$28", stateTax: "3.07%" },
  "san-antonio-texas": { region: "South", startupCost: "$275K-$630K", avgLease: "$8-$18", stateTax: "None" },
  "new-york-city": { region: "Northeast", startupCost: "$450K-$1.2M", avgLease: "$25-$50", stateTax: "Up to 10.9%" },
  "denver-colorado": { region: "West", startupCost: "$325K-$800K", avgLease: "$16-$30", stateTax: "4.4%" },
  "seattle-washington": { region: "Pacific", startupCost: "$375K-$900K", avgLease: "$22-$40", stateTax: "None" },
  "detroit-michigan": { region: "Midwest", startupCost: "$250K-$600K", avgLease: "$8-$18", stateTax: "4.25%" },
  "san-francisco-california": { region: "West", startupCost: "$500K-$1.3M", avgLease: "$30-$60", stateTax: "Up to 13.3%" },
  "nashville-tennessee": { region: "South", startupCost: "$300K-$720K", avgLease: "$16-$28", stateTax: "None" },
  "las-vegas-nevada": { region: "West", startupCost: "$300K-$720K", avgLease: "$14-$26", stateTax: "None" },
  "portland-oregon": { region: "Pacific", startupCost: "$350K-$850K", avgLease: "$18-$34", stateTax: "Up to 9.9%" },
  "tampa-florida": { region: "South", startupCost: "$300K-$720K", avgLease: "$14-$26", stateTax: "None" },
  "oklahoma-city-oklahoma": { region: "South", startupCost: "$250K-$580K", avgLease: "$8-$16", stateTax: "4.75%" },
  "columbus-ohio": { region: "Midwest", startupCost: "$275K-$650K", avgLease: "$12-$22", stateTax: "Up to 3.99%" },
  "minneapolis-minnesota": { region: "Midwest", startupCost: "$300K-$720K", avgLease: "$14-$26", stateTax: "Up to 9.85%" },
  "indianapolis-indiana": { region: "Midwest", startupCost: "$260K-$620K", avgLease: "$10-$20", stateTax: "3.05%" },
  "charlotte-north-carolina": { region: "South", startupCost: "$300K-$700K", avgLease: "$14-$26", stateTax: "4.5%" },
};
