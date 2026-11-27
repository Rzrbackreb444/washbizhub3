// Top laundromat markets by state — used for programmatic SEO city pages and sitemap
export interface USCity {
  city: string;
  slug: string;
  state: string;
  stateSlug: string;
  stateCode: string;
  population: number;
  renterRate: number; // % of housing units that are renter-occupied
}

export const US_CITIES: USCity[] = [
  // ALABAMA
  { city: "Birmingham", slug: "birmingham", state: "Alabama", stateSlug: "alabama", stateCode: "AL", population: 212237, renterRate: 52 },
  { city: "Montgomery", slug: "montgomery", state: "Alabama", stateSlug: "alabama", stateCode: "AL", population: 198218, renterRate: 49 },
  { city: "Huntsville", slug: "huntsville", state: "Alabama", stateSlug: "alabama", stateCode: "AL", population: 215006, renterRate: 42 },
  { city: "Mobile", slug: "mobile", state: "Alabama", stateSlug: "alabama", stateCode: "AL", population: 187041, renterRate: 47 },
  { city: "Tuscaloosa", slug: "tuscaloosa", state: "Alabama", stateSlug: "alabama", stateCode: "AL", population: 101553, renterRate: 58 },
  // ALASKA
  { city: "Anchorage", slug: "anchorage", state: "Alaska", stateSlug: "alaska", stateCode: "AK", population: 291247, renterRate: 40 },
  { city: "Fairbanks", slug: "fairbanks", state: "Alaska", stateSlug: "alaska", stateCode: "AK", population: 32515, renterRate: 44 },
  { city: "Juneau", slug: "juneau", state: "Alaska", stateSlug: "alaska", stateCode: "AK", population: 32255, renterRate: 38 },
  // ARIZONA
  { city: "Phoenix", slug: "phoenix", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 1608139, renterRate: 42 },
  { city: "Tucson", slug: "tucson", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 542629, renterRate: 50 },
  { city: "Mesa", slug: "mesa", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 504258, renterRate: 38 },
  { city: "Chandler", slug: "chandler", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 261165, renterRate: 35 },
  { city: "Scottsdale", slug: "scottsdale", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 258069, renterRate: 38 },
  { city: "Glendale", slug: "glendale", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 252381, renterRate: 44 },
  { city: "Tempe", slug: "tempe", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 185038, renterRate: 56 },
  { city: "Peoria", slug: "peoria", state: "Arizona", stateSlug: "arizona", stateCode: "AZ", population: 190985, renterRate: 30 },
  // ARKANSAS
  { city: "Little Rock", slug: "little-rock", state: "Arkansas", stateSlug: "arkansas", stateCode: "AR", population: 202591, renterRate: 47 },
  { city: "Fort Smith", slug: "fort-smith", state: "Arkansas", stateSlug: "arkansas", stateCode: "AR", population: 89142, renterRate: 45 },
  { city: "Fayetteville", slug: "fayetteville", state: "Arkansas", stateSlug: "arkansas", stateCode: "AR", population: 93949, renterRate: 54 },
  { city: "Springdale", slug: "springdale", state: "Arkansas", stateSlug: "arkansas", stateCode: "AR", population: 87507, renterRate: 42 },
  // CALIFORNIA
  { city: "Los Angeles", slug: "los-angeles", state: "California", stateSlug: "california", stateCode: "CA", population: 3898747, renterRate: 64 },
  { city: "San Diego", slug: "san-diego", state: "California", stateSlug: "california", stateCode: "CA", population: 1386932, renterRate: 52 },
  { city: "San Jose", slug: "san-jose", state: "California", stateSlug: "california", stateCode: "CA", population: 1013240, renterRate: 45 },
  { city: "San Francisco", slug: "san-francisco", state: "California", stateSlug: "california", stateCode: "CA", population: 873965, renterRate: 64 },
  { city: "Fresno", slug: "fresno", state: "California", stateSlug: "california", stateCode: "CA", population: 542107, renterRate: 52 },
  { city: "Sacramento", slug: "sacramento", state: "California", stateSlug: "california", stateCode: "CA", population: 524943, renterRate: 54 },
  { city: "Long Beach", slug: "long-beach", state: "California", stateSlug: "california", stateCode: "CA", population: 466742, renterRate: 59 },
  { city: "Oakland", slug: "oakland", state: "California", stateSlug: "california", stateCode: "CA", population: 440646, renterRate: 62 },
  { city: "Bakersfield", slug: "bakersfield", state: "California", stateSlug: "california", stateCode: "CA", population: 403455, renterRate: 43 },
  { city: "Anaheim", slug: "anaheim", state: "California", stateSlug: "california", stateCode: "CA", population: 346824, renterRate: 55 },
  { city: "Riverside", slug: "riverside", state: "California", stateSlug: "california", stateCode: "CA", population: 314998, renterRate: 42 },
  { city: "Stockton", slug: "stockton", state: "California", stateSlug: "california", stateCode: "CA", population: 320804, renterRate: 52 },
  // COLORADO
  { city: "Denver", slug: "denver", state: "Colorado", stateSlug: "colorado", stateCode: "CO", population: 715522, renterRate: 52 },
  { city: "Colorado Springs", slug: "colorado-springs", state: "Colorado", stateSlug: "colorado", stateCode: "CO", population: 478961, renterRate: 40 },
  { city: "Aurora", slug: "aurora", state: "Colorado", stateSlug: "colorado", stateCode: "CO", population: 386261, renterRate: 44 },
  { city: "Fort Collins", slug: "fort-collins", state: "Colorado", stateSlug: "colorado", stateCode: "CO", population: 169810, renterRate: 48 },
  { city: "Lakewood", slug: "lakewood", state: "Colorado", stateSlug: "colorado", stateCode: "CO", population: 163839, renterRate: 46 },
  { city: "Pueblo", slug: "pueblo", state: "Colorado", stateSlug: "colorado", stateCode: "CO", population: 111127, renterRate: 43 },
  // CONNECTICUT
  { city: "Bridgeport", slug: "bridgeport", state: "Connecticut", stateSlug: "connecticut", stateCode: "CT", population: 148654, renterRate: 62 },
  { city: "New Haven", slug: "new-haven", state: "Connecticut", stateSlug: "connecticut", stateCode: "CT", population: 130250, renterRate: 67 },
  { city: "Hartford", slug: "hartford", state: "Connecticut", stateSlug: "connecticut", stateCode: "CT", population: 121054, renterRate: 72 },
  { city: "Stamford", slug: "stamford", state: "Connecticut", stateSlug: "connecticut", stateCode: "CT", population: 136522, renterRate: 54 },
  { city: "Waterbury", slug: "waterbury", state: "Connecticut", stateSlug: "connecticut", stateCode: "CT", population: 114403, renterRate: 58 },
  // DELAWARE
  { city: "Wilmington", slug: "wilmington", state: "Delaware", stateSlug: "delaware", stateCode: "DE", population: 70898, renterRate: 60 },
  { city: "Dover", slug: "dover", state: "Delaware", stateSlug: "delaware", stateCode: "DE", population: 39403, renterRate: 44 },
  // FLORIDA
  { city: "Jacksonville", slug: "jacksonville", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 949611, renterRate: 40 },
  { city: "Miami", slug: "miami", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 442241, renterRate: 68 },
  { city: "Tampa", slug: "tampa", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 384959, renterRate: 53 },
  { city: "Orlando", slug: "orlando", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 307573, renterRate: 59 },
  { city: "St. Petersburg", slug: "st-petersburg", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 258308, renterRate: 48 },
  { city: "Hialeah", slug: "hialeah", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 223109, renterRate: 65 },
  { city: "Tallahassee", slug: "tallahassee", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 196169, renterRate: 57 },
  { city: "Fort Lauderdale", slug: "fort-lauderdale", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 184245, renterRate: 56 },
  { city: "Pembroke Pines", slug: "pembroke-pines", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 171178, renterRate: 42 },
  { city: "Clearwater", slug: "clearwater", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 117292, renterRate: 49 },
  { city: "Hollywood", slug: "hollywood", state: "Florida", stateSlug: "florida", stateCode: "FL", population: 153627, renterRate: 52 },
  // GEORGIA
  { city: "Atlanta", slug: "atlanta", state: "Georgia", stateSlug: "georgia", stateCode: "GA", population: 498715, renterRate: 56 },
  { city: "Columbus", slug: "columbus", state: "Georgia", stateSlug: "georgia", stateCode: "GA", population: 202824, renterRate: 47 },
  { city: "Savannah", slug: "savannah", state: "Georgia", stateSlug: "georgia", stateCode: "GA", population: 147780, renterRate: 54 },
  { city: "Augusta", slug: "augusta", state: "Georgia", stateSlug: "georgia", stateCode: "GA", population: 202081, renterRate: 48 },
  { city: "Athens", slug: "athens", state: "Georgia", stateSlug: "georgia", stateCode: "GA", population: 126913, renterRate: 60 },
  { city: "Macon", slug: "macon", state: "Georgia", stateSlug: "georgia", stateCode: "GA", population: 157346, renterRate: 49 },
  // HAWAII
  { city: "Honolulu", slug: "honolulu", state: "Hawaii", stateSlug: "hawaii", stateCode: "HI", population: 350964, renterRate: 52 },
  { city: "Pearl City", slug: "pearl-city", state: "Hawaii", stateSlug: "hawaii", stateCode: "HI", population: 47698, renterRate: 30 },
  // IDAHO
  { city: "Boise", slug: "boise", state: "Idaho", stateSlug: "idaho", stateCode: "ID", population: 235684, renterRate: 42 },
  { city: "Nampa", slug: "nampa", state: "Idaho", stateSlug: "idaho", stateCode: "ID", population: 100200, renterRate: 36 },
  { city: "Meridian", slug: "meridian", state: "Idaho", stateSlug: "idaho", stateCode: "ID", population: 117635, renterRate: 28 },
  // ILLINOIS
  { city: "Chicago", slug: "chicago", state: "Illinois", stateSlug: "illinois", stateCode: "IL", population: 2696555, renterRate: 56 },
  { city: "Aurora", slug: "aurora", state: "Illinois", stateSlug: "illinois", stateCode: "IL", population: 180542, renterRate: 44 },
  { city: "Joliet", slug: "joliet", state: "Illinois", stateSlug: "illinois", stateCode: "IL", population: 152469, renterRate: 44 },
  { city: "Rockford", slug: "rockford", state: "Illinois", stateSlug: "illinois", stateCode: "IL", population: 143691, renterRate: 48 },
  { city: "Springfield", slug: "springfield", state: "Illinois", stateSlug: "illinois", stateCode: "IL", population: 114230, renterRate: 43 },
  { city: "Peoria", slug: "peoria", state: "Illinois", stateSlug: "illinois", stateCode: "IL", population: 110426, renterRate: 46 },
  // INDIANA
  { city: "Indianapolis", slug: "indianapolis", state: "Indiana", stateSlug: "indiana", stateCode: "IN", population: 887642, renterRate: 46 },
  { city: "Fort Wayne", slug: "fort-wayne", state: "Indiana", stateSlug: "indiana", stateCode: "IN", population: 270402, renterRate: 40 },
  { city: "Evansville", slug: "evansville", state: "Indiana", stateSlug: "indiana", stateCode: "IN", population: 118414, renterRate: 42 },
  { city: "South Bend", slug: "south-bend", state: "Indiana", stateSlug: "indiana", stateCode: "IN", population: 103453, renterRate: 50 },
  // IOWA
  { city: "Des Moines", slug: "des-moines", state: "Iowa", stateSlug: "iowa", stateCode: "IA", population: 214237, renterRate: 45 },
  { city: "Cedar Rapids", slug: "cedar-rapids", state: "Iowa", stateSlug: "iowa", stateCode: "IA", population: 136440, renterRate: 40 },
  { city: "Davenport", slug: "davenport", state: "Iowa", stateSlug: "iowa", stateCode: "IA", population: 101724, renterRate: 44 },
  // KANSAS
  { city: "Wichita", slug: "wichita", state: "Kansas", stateSlug: "kansas", stateCode: "KS", population: 389255, renterRate: 42 },
  { city: "Overland Park", slug: "overland-park", state: "Kansas", stateSlug: "kansas", stateCode: "KS", population: 197238, renterRate: 37 },
  { city: "Kansas City", slug: "kansas-city", state: "Kansas", stateSlug: "kansas", stateCode: "KS", population: 156607, renterRate: 48 },
  // KENTUCKY
  { city: "Louisville", slug: "louisville", state: "Kentucky", stateSlug: "kentucky", stateCode: "KY", population: 633045, renterRate: 44 },
  { city: "Lexington", slug: "lexington", state: "Kentucky", stateSlug: "kentucky", stateCode: "KY", population: 322570, renterRate: 47 },
  { city: "Bowling Green", slug: "bowling-green", state: "Kentucky", stateSlug: "kentucky", stateCode: "KY", population: 72294, renterRate: 52 },
  // LOUISIANA
  { city: "New Orleans", slug: "new-orleans", state: "Louisiana", stateSlug: "louisiana", stateCode: "LA", population: 383997, renterRate: 55 },
  { city: "Baton Rouge", slug: "baton-rouge", state: "Louisiana", stateSlug: "louisiana", stateCode: "LA", population: 221599, renterRate: 50 },
  { city: "Shreveport", slug: "shreveport", state: "Louisiana", stateSlug: "louisiana", stateCode: "LA", population: 186326, renterRate: 48 },
  { city: "Metairie", slug: "metairie", state: "Louisiana", stateSlug: "louisiana", stateCode: "LA", population: 142491, renterRate: 42 },
  // MAINE
  { city: "Portland", slug: "portland", state: "Maine", stateSlug: "maine", stateCode: "ME", population: 68408, renterRate: 55 },
  { city: "Lewiston", slug: "lewiston", state: "Maine", stateSlug: "maine", stateCode: "ME", population: 38196, renterRate: 58 },
  // MARYLAND
  { city: "Baltimore", slug: "baltimore", state: "Maryland", stateSlug: "maryland", stateCode: "MD", population: 585708, renterRate: 52 },
  { city: "Columbia", slug: "columbia", state: "Maryland", stateSlug: "maryland", stateCode: "MD", population: 104681, renterRate: 34 },
  { city: "Germantown", slug: "germantown", state: "Maryland", stateSlug: "maryland", stateCode: "MD", population: 86395, renterRate: 40 },
  { city: "Silver Spring", slug: "silver-spring", state: "Maryland", stateSlug: "maryland", stateCode: "MD", population: 81015, renterRate: 58 },
  // MASSACHUSETTS
  { city: "Boston", slug: "boston", state: "Massachusetts", stateSlug: "massachusetts", stateCode: "MA", population: 675647, renterRate: 68 },
  { city: "Worcester", slug: "worcester", state: "Massachusetts", stateSlug: "massachusetts", stateCode: "MA", population: 206518, renterRate: 58 },
  { city: "Springfield", slug: "springfield", state: "Massachusetts", stateSlug: "massachusetts", stateCode: "MA", population: 155929, renterRate: 62 },
  { city: "Lowell", slug: "lowell", state: "Massachusetts", stateSlug: "massachusetts", stateCode: "MA", population: 115554, renterRate: 60 },
  { city: "Cambridge", slug: "cambridge", state: "Massachusetts", stateSlug: "massachusetts", stateCode: "MA", population: 118403, renterRate: 72 },
  { city: "New Bedford", slug: "new-bedford", state: "Massachusetts", stateSlug: "massachusetts", stateCode: "MA", population: 101079, renterRate: 56 },
  // MICHIGAN
  { city: "Detroit", slug: "detroit", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 632464, renterRate: 55 },
  { city: "Grand Rapids", slug: "grand-rapids", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 198917, renterRate: 50 },
  { city: "Warren", slug: "warren", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 135358, renterRate: 32 },
  { city: "Sterling Heights", slug: "sterling-heights", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 134346, renterRate: 28 },
  { city: "Lansing", slug: "lansing", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 112644, renterRate: 52 },
  { city: "Ann Arbor", slug: "ann-arbor", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 123851, renterRate: 57 },
  { city: "Flint", slug: "flint", state: "Michigan", stateSlug: "michigan", stateCode: "MI", population: 81252, renterRate: 55 },
  // MINNESOTA
  { city: "Minneapolis", slug: "minneapolis", state: "Minnesota", stateSlug: "minnesota", stateCode: "MN", population: 429606, renterRate: 56 },
  { city: "Saint Paul", slug: "saint-paul", state: "Minnesota", stateSlug: "minnesota", stateCode: "MN", population: 311527, renterRate: 51 },
  { city: "Rochester", slug: "rochester", state: "Minnesota", stateSlug: "minnesota", stateCode: "MN", population: 121395, renterRate: 38 },
  { city: "Duluth", slug: "duluth", state: "Minnesota", stateSlug: "minnesota", stateCode: "MN", population: 90872, renterRate: 50 },
  // MISSISSIPPI
  { city: "Jackson", slug: "jackson", state: "Mississippi", stateSlug: "mississippi", stateCode: "MS", population: 153701, renterRate: 50 },
  { city: "Gulfport", slug: "gulfport", state: "Mississippi", stateSlug: "mississippi", stateCode: "MS", population: 72926, renterRate: 44 },
  { city: "Southaven", slug: "southaven", state: "Mississippi", stateSlug: "mississippi", stateCode: "MS", population: 55558, renterRate: 34 },
  // MISSOURI
  { city: "Kansas City", slug: "kansas-city", state: "Missouri", stateSlug: "missouri", stateCode: "MO", population: 508090, renterRate: 47 },
  { city: "St. Louis", slug: "st-louis", state: "Missouri", stateSlug: "missouri", stateCode: "MO", population: 300576, renterRate: 56 },
  { city: "Springfield", slug: "springfield", state: "Missouri", stateSlug: "missouri", stateCode: "MO", population: 169176, renterRate: 48 },
  { city: "Columbia", slug: "columbia", state: "Missouri", stateSlug: "missouri", stateCode: "MO", population: 126254, renterRate: 52 },
  // MONTANA
  { city: "Billings", slug: "billings", state: "Montana", stateSlug: "montana", stateCode: "MT", population: 117116, renterRate: 38 },
  { city: "Missoula", slug: "missoula", state: "Montana", stateSlug: "montana", stateCode: "MT", population: 73489, renterRate: 52 },
  { city: "Great Falls", slug: "great-falls", state: "Montana", stateSlug: "montana", stateCode: "MT", population: 60442, renterRate: 40 },
  // NEBRASKA
  { city: "Omaha", slug: "omaha", state: "Nebraska", stateSlug: "nebraska", stateCode: "NE", population: 486051, renterRate: 44 },
  { city: "Lincoln", slug: "lincoln", state: "Nebraska", stateSlug: "nebraska", stateCode: "NE", population: 295222, renterRate: 46 },
  { city: "Bellevue", slug: "bellevue", state: "Nebraska", stateSlug: "nebraska", stateCode: "NE", population: 64176, renterRate: 32 },
  // NEVADA
  { city: "Las Vegas", slug: "las-vegas", state: "Nevada", stateSlug: "nevada", stateCode: "NV", population: 641903, renterRate: 48 },
  { city: "Henderson", slug: "henderson", state: "Nevada", stateSlug: "nevada", stateCode: "NV", population: 320189, renterRate: 36 },
  { city: "Reno", slug: "reno", state: "Nevada", stateSlug: "nevada", stateCode: "NV", population: 264165, renterRate: 50 },
  { city: "North Las Vegas", slug: "north-las-vegas", state: "Nevada", stateSlug: "nevada", stateCode: "NV", population: 262527, renterRate: 45 },
  // NEW HAMPSHIRE
  { city: "Manchester", slug: "manchester", state: "New Hampshire", stateSlug: "new-hampshire", stateCode: "NH", population: 115644, renterRate: 50 },
  { city: "Nashua", slug: "nashua", state: "New Hampshire", stateSlug: "new-hampshire", stateCode: "NH", population: 91322, renterRate: 46 },
  // NEW JERSEY
  { city: "Newark", slug: "newark", state: "New Jersey", stateSlug: "new-jersey", stateCode: "NJ", population: 311549, renterRate: 72 },
  { city: "Jersey City", slug: "jersey-city", state: "New Jersey", stateSlug: "new-jersey", stateCode: "NJ", population: 292449, renterRate: 70 },
  { city: "Paterson", slug: "paterson", state: "New Jersey", stateSlug: "new-jersey", stateCode: "NJ", population: 159732, renterRate: 72 },
  { city: "Elizabeth", slug: "elizabeth", state: "New Jersey", stateSlug: "new-jersey", stateCode: "NJ", population: 137298, renterRate: 70 },
  { city: "Trenton", slug: "trenton", state: "New Jersey", stateSlug: "new-jersey", stateCode: "NJ", population: 90871, renterRate: 68 },
  // NEW MEXICO
  { city: "Albuquerque", slug: "albuquerque", state: "New Mexico", stateSlug: "new-mexico", stateCode: "NM", population: 564559, renterRate: 44 },
  { city: "Las Cruces", slug: "las-cruces", state: "New Mexico", stateSlug: "new-mexico", stateCode: "NM", population: 111385, renterRate: 46 },
  { city: "Rio Rancho", slug: "rio-rancho", state: "New Mexico", stateSlug: "new-mexico", stateCode: "NM", population: 104046, renterRate: 30 },
  // NEW YORK
  { city: "New York City", slug: "new-york-city", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 8336817, renterRate: 68 },
  { city: "Brooklyn", slug: "brooklyn", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 2736074, renterRate: 74 },
  { city: "Queens", slug: "queens", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 2405464, renterRate: 68 },
  { city: "Bronx", slug: "bronx", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 1472654, renterRate: 80 },
  { city: "Buffalo", slug: "buffalo", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 276806, renterRate: 58 },
  { city: "Rochester", slug: "rochester", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 211328, renterRate: 66 },
  { city: "Yonkers", slug: "yonkers", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 211569, renterRate: 62 },
  { city: "Syracuse", slug: "syracuse", state: "New York", stateSlug: "new-york", stateCode: "NY", population: 148620, renterRate: 68 },
  // NORTH CAROLINA
  { city: "Charlotte", slug: "charlotte", state: "North Carolina", stateSlug: "north-carolina", stateCode: "NC", population: 874579, renterRate: 44 },
  { city: "Raleigh", slug: "raleigh", state: "North Carolina", stateSlug: "north-carolina", stateCode: "NC", population: 467665, renterRate: 46 },
  { city: "Greensboro", slug: "greensboro", state: "North Carolina", stateSlug: "north-carolina", stateCode: "NC", population: 296710, renterRate: 49 },
  { city: "Durham", slug: "durham", state: "North Carolina", stateSlug: "north-carolina", stateCode: "NC", population: 278993, renterRate: 50 },
  { city: "Winston-Salem", slug: "winston-salem", state: "North Carolina", stateSlug: "north-carolina", stateCode: "NC", population: 247945, renterRate: 46 },
  { city: "Fayetteville", slug: "fayetteville", state: "North Carolina", stateSlug: "north-carolina", stateCode: "NC", population: 211657, renterRate: 48 },
  // NORTH DAKOTA
  { city: "Fargo", slug: "fargo", state: "North Dakota", stateSlug: "north-dakota", stateCode: "ND", population: 125990, renterRate: 46 },
  { city: "Bismarck", slug: "bismarck", state: "North Dakota", stateSlug: "north-dakota", stateCode: "ND", population: 73529, renterRate: 38 },
  // OHIO
  { city: "Columbus", slug: "columbus", state: "Ohio", stateSlug: "ohio", stateCode: "OH", population: 905748, renterRate: 48 },
  { city: "Cleveland", slug: "cleveland", state: "Ohio", stateSlug: "ohio", stateCode: "OH", population: 372624, renterRate: 54 },
  { city: "Cincinnati", slug: "cincinnati", state: "Ohio", stateSlug: "ohio", stateCode: "OH", population: 309317, renterRate: 56 },
  { city: "Toledo", slug: "toledo", state: "Ohio", stateSlug: "ohio", stateCode: "OH", population: 270871, renterRate: 48 },
  { city: "Akron", slug: "akron", state: "Ohio", stateSlug: "ohio", stateCode: "OH", population: 190469, renterRate: 50 },
  { city: "Dayton", slug: "dayton", state: "Ohio", stateSlug: "ohio", stateCode: "OH", population: 137644, renterRate: 54 },
  // OKLAHOMA
  { city: "Oklahoma City", slug: "oklahoma-city", state: "Oklahoma", stateSlug: "oklahoma", stateCode: "OK", population: 681054, renterRate: 40 },
  { city: "Tulsa", slug: "tulsa", state: "Oklahoma", stateSlug: "oklahoma", stateCode: "OK", population: 413066, renterRate: 46 },
  { city: "Norman", slug: "norman", state: "Oklahoma", stateSlug: "oklahoma", stateCode: "OK", population: 128026, renterRate: 46 },
  { city: "Broken Arrow", slug: "broken-arrow", state: "Oklahoma", stateSlug: "oklahoma", stateCode: "OK", population: 113540, renterRate: 32 },
  // OREGON
  { city: "Portland", slug: "portland", state: "Oregon", stateSlug: "oregon", stateCode: "OR", population: 652503, renterRate: 54 },
  { city: "Eugene", slug: "eugene", state: "Oregon", stateSlug: "oregon", stateCode: "OR", population: 176654, renterRate: 54 },
  { city: "Salem", slug: "salem", state: "Oregon", stateSlug: "oregon", stateCode: "OR", population: 174365, renterRate: 46 },
  { city: "Gresham", slug: "gresham", state: "Oregon", stateSlug: "oregon", stateCode: "OR", population: 113103, renterRate: 50 },
  { city: "Hillsboro", slug: "hillsboro", state: "Oregon", stateSlug: "oregon", stateCode: "OR", population: 106447, renterRate: 44 },
  // PENNSYLVANIA
  { city: "Philadelphia", slug: "philadelphia", state: "Pennsylvania", stateSlug: "pennsylvania", stateCode: "PA", population: 1603797, renterRate: 60 },
  { city: "Pittsburgh", slug: "pittsburgh", state: "Pennsylvania", stateSlug: "pennsylvania", stateCode: "PA", population: 302971, renterRate: 56 },
  { city: "Allentown", slug: "allentown", state: "Pennsylvania", stateSlug: "pennsylvania", stateCode: "PA", population: 125845, renterRate: 58 },
  { city: "Erie", slug: "erie", state: "Pennsylvania", stateSlug: "pennsylvania", stateCode: "PA", population: 94831, renterRate: 52 },
  { city: "Reading", slug: "reading", state: "Pennsylvania", stateSlug: "pennsylvania", stateCode: "PA", population: 95112, renterRate: 66 },
  // RHODE ISLAND
  { city: "Providence", slug: "providence", state: "Rhode Island", stateSlug: "rhode-island", stateCode: "RI", population: 190934, renterRate: 64 },
  { city: "Cranston", slug: "cranston", state: "Rhode Island", stateSlug: "rhode-island", stateCode: "RI", population: 82934, renterRate: 42 },
  // SOUTH CAROLINA
  { city: "Columbia", slug: "columbia", state: "South Carolina", stateSlug: "south-carolina", stateCode: "SC", population: 136632, renterRate: 50 },
  { city: "Charleston", slug: "charleston", state: "South Carolina", stateSlug: "south-carolina", stateCode: "SC", population: 150227, renterRate: 48 },
  { city: "Greenville", slug: "greenville", state: "South Carolina", stateSlug: "south-carolina", stateCode: "SC", population: 72669, renterRate: 54 },
  { city: "North Charleston", slug: "north-charleston", state: "South Carolina", stateSlug: "south-carolina", stateCode: "SC", population: 117787, renterRate: 50 },
  // SOUTH DAKOTA
  { city: "Sioux Falls", slug: "sioux-falls", state: "South Dakota", stateSlug: "south-dakota", stateCode: "SD", population: 192517, renterRate: 38 },
  { city: "Rapid City", slug: "rapid-city", state: "South Dakota", stateSlug: "south-dakota", stateCode: "SD", population: 74703, renterRate: 40 },
  // TENNESSEE
  { city: "Nashville", slug: "nashville", state: "Tennessee", stateSlug: "tennessee", stateCode: "TN", population: 689447, renterRate: 46 },
  { city: "Memphis", slug: "memphis", state: "Tennessee", stateSlug: "tennessee", stateCode: "TN", population: 633104, renterRate: 52 },
  { city: "Knoxville", slug: "knoxville", state: "Tennessee", stateSlug: "tennessee", stateCode: "TN", population: 190740, renterRate: 50 },
  { city: "Chattanooga", slug: "chattanooga", state: "Tennessee", stateSlug: "tennessee", stateCode: "TN", population: 181099, renterRate: 47 },
  { city: "Clarksville", slug: "clarksville", state: "Tennessee", stateSlug: "tennessee", stateCode: "TN", population: 166722, renterRate: 48 },
  // TEXAS
  { city: "Houston", slug: "houston", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 2304580, renterRate: 52 },
  { city: "San Antonio", slug: "san-antonio", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 1434625, renterRate: 44 },
  { city: "Dallas", slug: "dallas", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 1304379, renterRate: 56 },
  { city: "Austin", slug: "austin", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 978908, renterRate: 54 },
  { city: "Fort Worth", slug: "fort-worth", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 935508, renterRate: 44 },
  { city: "El Paso", slug: "el-paso", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 678815, renterRate: 42 },
  { city: "Arlington", slug: "arlington", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 394266, renterRate: 48 },
  { city: "Corpus Christi", slug: "corpus-christi", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 317863, renterRate: 40 },
  { city: "Laredo", slug: "laredo", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 255205, renterRate: 42 },
  { city: "Lubbock", slug: "lubbock", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 254564, renterRate: 44 },
  { city: "Plano", slug: "plano", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 285494, renterRate: 40 },
  { city: "Irving", slug: "irving", state: "Texas", stateSlug: "texas", stateCode: "TX", population: 256684, renterRate: 52 },
  // UTAH
  { city: "Salt Lake City", slug: "salt-lake-city", state: "Utah", stateSlug: "utah", stateCode: "UT", population: 199723, renterRate: 52 },
  { city: "West Valley City", slug: "west-valley-city", state: "Utah", stateSlug: "utah", stateCode: "UT", population: 140230, renterRate: 44 },
  { city: "Provo", slug: "provo", state: "Utah", stateSlug: "utah", stateCode: "UT", population: 115162, renterRate: 56 },
  { city: "West Jordan", slug: "west-jordan", state: "Utah", stateSlug: "utah", stateCode: "UT", population: 116961, renterRate: 30 },
  { city: "Ogden", slug: "ogden", state: "Utah", stateSlug: "utah", stateCode: "UT", population: 87321, renterRate: 48 },
  // VERMONT
  { city: "Burlington", slug: "burlington", state: "Vermont", stateSlug: "vermont", stateCode: "VT", population: 44743, renterRate: 62 },
  { city: "South Burlington", slug: "south-burlington", state: "Vermont", stateSlug: "vermont", stateCode: "VT", population: 20419, renterRate: 42 },
  // VIRGINIA
  { city: "Virginia Beach", slug: "virginia-beach", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 459470, renterRate: 38 },
  { city: "Norfolk", slug: "norfolk", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 238005, renterRate: 54 },
  { city: "Chesapeake", slug: "chesapeake", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 249422, renterRate: 28 },
  { city: "Richmond", slug: "richmond", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 226610, renterRate: 58 },
  { city: "Newport News", slug: "newport-news", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 186247, renterRate: 44 },
  { city: "Alexandria", slug: "alexandria", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 159428, renterRate: 58 },
  { city: "Hampton", slug: "hampton", state: "Virginia", stateSlug: "virginia", stateCode: "VA", population: 137148, renterRate: 46 },
  // WASHINGTON
  { city: "Seattle", slug: "seattle", state: "Washington", stateSlug: "washington", stateCode: "WA", population: 737255, renterRate: 56 },
  { city: "Spokane", slug: "spokane", state: "Washington", stateSlug: "washington", stateCode: "WA", population: 222081, renterRate: 50 },
  { city: "Tacoma", slug: "tacoma", state: "Washington", stateSlug: "washington", stateCode: "WA", population: 219346, renterRate: 52 },
  { city: "Vancouver", slug: "vancouver", state: "Washington", stateSlug: "washington", stateCode: "WA", population: 190915, renterRate: 46 },
  { city: "Bellevue", slug: "bellevue", state: "Washington", stateSlug: "washington", stateCode: "WA", population: 151854, renterRate: 44 },
  { city: "Kirkland", slug: "kirkland", state: "Washington", stateSlug: "washington", stateCode: "WA", population: 92175, renterRate: 48 },
  // WEST VIRGINIA
  { city: "Charleston", slug: "charleston", state: "West Virginia", stateSlug: "west-virginia", stateCode: "WV", population: 46536, renterRate: 46 },
  { city: "Huntington", slug: "huntington", state: "West Virginia", stateSlug: "west-virginia", stateCode: "WV", population: 44310, renterRate: 50 },
  { city: "Morgantown", slug: "morgantown", state: "West Virginia", stateSlug: "west-virginia", stateCode: "WV", population: 30855, renterRate: 68 },
  // WISCONSIN
  { city: "Milwaukee", slug: "milwaukee", state: "Wisconsin", stateSlug: "wisconsin", stateCode: "WI", population: 577222, renterRate: 56 },
  { city: "Madison", slug: "madison", state: "Wisconsin", stateSlug: "wisconsin", stateCode: "WI", population: 269840, renterRate: 54 },
  { city: "Green Bay", slug: "green-bay", state: "Wisconsin", stateSlug: "wisconsin", stateCode: "WI", population: 107395, renterRate: 46 },
  { city: "Kenosha", slug: "kenosha", state: "Wisconsin", stateSlug: "wisconsin", stateCode: "WI", population: 99889, renterRate: 44 },
  { city: "Racine", slug: "racine", state: "Wisconsin", stateSlug: "wisconsin", stateCode: "WI", population: 77816, renterRate: 52 },
  // WYOMING
  { city: "Cheyenne", slug: "cheyenne", state: "Wyoming", stateSlug: "wyoming", stateCode: "WY", population: 63624, renterRate: 36 },
  { city: "Casper", slug: "casper", state: "Wyoming", stateSlug: "wyoming", stateCode: "WY", population: 57461, renterRate: 38 },
];

// Group cities by state for easy lookup
export const CITIES_BY_STATE = US_CITIES.reduce<Record<string, USCity[]>>((acc, city) => {
  if (!acc[city.stateSlug]) acc[city.stateSlug] = [];
  acc[city.stateSlug].push(city);
  return acc;
}, {});
