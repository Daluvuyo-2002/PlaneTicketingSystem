const Plane = require('../models/Plane');
const fs = require('fs');
const path = require('path');
const CACHE_FILE_PATH = path.join(__dirname, 'cached_flights.json');

const AIRPORTS = {
  "JNB": { name: "JNB - OR Tambo Intl (Johannesburg)", city: "Johannesburg", lat: -26.139, lon: 28.246 },
  "CPT": { name: "CPT - Cape Town Intl (Cape Town)", city: "Cape Town", lat: -33.964, lon: 18.601 },
  "DUR": { name: "DUR - King Shaka Intl (Durban)", city: "Durban", lat: -29.614, lon: 31.119 },
  "LHR": { name: "LHR - Heathrow Airport (London)", city: "London", lat: 51.470, lon: -0.454 },
  "JFK": { name: "JFK - John F. Kennedy Intl (New York)", city: "New York", lat: 40.641, lon: -73.778 },
  "NRT": { name: "NRT - Narita Intl (Tokyo)", city: "Tokyo", lat: 35.776, lon: 140.386 },
  "SYD": { name: "SYD - Kingsford Smith (Sydney)", city: "Sydney", lat: -33.946, lon: 151.177 },
  "DXB": { name: "DXB - Dubai Intl (Dubai)", city: "Dubai", lat: 25.253, lon: 55.364 },
  "CDG": { name: "CDG - Charles de Gaulle (Paris)", city: "Paris", lat: 49.009, lon: 2.547 },
  "ORD": { name: "ORD - O'Hare Intl (Chicago)", city: "Chicago", lat: 41.974, lon: -87.907 },
  "LAX": { name: "LAX - Los Angeles Intl (Los Angeles)", city: "Los Angeles", lat: 33.942, lon: -118.408 },
  "GRU": { name: "GRU - Guarulhos Intl (São Paulo)", city: "São Paulo", lat: -23.435, lon: -46.473 },
  "PEK": { name: "PEK - Capital Intl (Beijing)", city: "Beijing", lat: 40.080, lon: 116.584 },
  "SIN": { name: "SIN - Changi Airport (Singapore)", city: "Singapore", lat: 1.364, lon: 103.991 },
  "HKG": { name: "HKG - Hong Kong Intl (Hong Kong)", city: "Hong Kong", lat: 22.308, lon: 113.914 },
  "MUC": { name: "MUC - Munich Airport (Munich)", city: "Munich", lat: 48.353, lon: 11.786 },
  "FRA": { name: "FRA - Frankfurt Airport (Frankfurt)", city: "Frankfurt", lat: 50.033, lon: 8.570 },
  "AMS": { name: "AMS - Schiphol Airport (Amsterdam)", city: "Amsterdam", lat: 52.308, lon: 4.763 },
  "CAI": { name: "CAI - Cairo Intl (Cairo)", city: "Cairo", lat: 30.122, lon: 31.405 },
  "HNL": { name: "HNL - Daniel K. Inouye (Honolulu)", city: "Honolulu", lat: 21.318, lon: -157.922 },
  "MAD": { name: "MAD - Adolfo Suárez Barajas (Madrid)", city: "Madrid", lat: 40.498, lon: -3.567 },
  "DEL": { name: "DEL - Indira Gandhi Intl (New Delhi)", city: "New Delhi", lat: 28.566, lon: 77.103 },
  "YVR": { name: "YVR - Vancouver Intl (Vancouver)", city: "Vancouver", lat: 49.193, lon: -123.184 },
  "GIG": { name: "GIG - Galeão Intl (Rio de Janeiro)", city: "Rio de Janeiro", lat: -22.810, lon: -43.250 },
  "CPH": { name: "CPH - Copenhagen Airport (Copenhagen)", city: "Copenhagen", lat: 55.618, lon: 12.650 },
  "IST": { name: "IST - Istanbul Airport (Istanbul)", city: "Istanbul", lat: 41.275, lon: 28.751 },
  "DFW": { name: "DFW - Dallas/Fort Worth Intl (Dallas)", city: "Dallas", lat: 32.899, lon: -97.040 },
  "DEN": { name: "DEN - Denver Intl (Denver)", city: "Denver", lat: 39.856, lon: -104.673 },
  "ATL": { name: "ATL - Hartsfield-Jackson Atlanta (Atlanta)", city: "Atlanta", lat: 33.640, lon: -84.427 },
  "SFO": { name: "SFO - San Francisco Intl (San Francisco)", city: "San Francisco", lat: 37.621, lon: -122.378 },
  "SEA": { name: "SEA - Seattle-Tacoma Intl (Seattle)", city: "Seattle", lat: 47.450, lon: -122.308 },
  "MCO": { name: "MCO - Orlando Intl (Orlando)", city: "Orlando", lat: 28.428, lon: -81.316 },
  "EWR": { name: "EWR - Newark Liberty Intl (Newark)", city: "Newark", lat: 40.689, lon: -74.174 },
  "IAH": { name: "IAH - George Bush Intercontinental (Houston)", city: "Houston", lat: 29.980, lon: -95.339 },
  "PHX": { name: "PHX - Phoenix Sky Harbor (Phoenix)", city: "Phoenix", lat: 33.434, lon: -112.008 },
  "CLT": { name: "CLT - Charlotte Douglas (Charlotte)", city: "Charlotte", lat: 35.214, lon: -80.947 },
  "MIA": { name: "MIA - Miami Intl (Miami)", city: "Miami", lat: 25.795, lon: -80.287 },
  "MEX": { name: "MEX - Mexico City Intl (Mexico City)", city: "Mexico City", lat: 19.436, lon: -99.072 },
  "BOG": { name: "BOG - El Dorado Intl (Bogotá)", city: "Bogotá", lat: 4.701, lon: -74.146 },
  "LIM": { name: "LIM - Jorge Chávez Intl (Lima)", city: "Lima", lat: -12.022, lon: -77.114 },
  "SCL": { name: "SCL - Comodoro Arturo Merino Benítez (Santiago)", city: "Santiago", lat: -33.393, lon: -70.786 },
  "FCO": { name: "FCO - Rome Fiumicino (Rome)", city: "Rome", lat: 41.800, lon: 12.239 },
  "ATH": { name: "ATH - Athens Intl (Athens)", city: "Athens", lat: 37.936, lon: 23.948 },
  "HEL": { name: "HEL - Helsinki Airport (Helsinki)", city: "Helsinki", lat: 60.317, lon: 24.963 },
  "ARN": { name: "ARN - Stockholm Arlanda (Stockholm)", city: "Stockholm", lat: 59.651, lon: 17.918 },
  "OSL": { name: "OSL - Oslo Airport (Oslo)", city: "Oslo", lat: 60.193, lon: 11.100 },
  "LIS": { name: "LIS - Lisbon Airport (Lisbon)", city: "Lisbon", lat: 38.774, lon: -9.134 },
  "ZRH": { name: "ZRH - Zurich Airport (Zurich)", city: "Zurich", lat: 47.464, lon: 8.549 },
  "VIE": { name: "VIE - Vienna Intl (Vienna)", city: "Vienna", lat: 48.110, lon: 16.569 },
  "DUB": { name: "DUB - Dublin Airport (Dublin)", city: "Dublin", lat: 53.421, lon: -6.270 }
};

const getAirportByCode = (code) => {
  const upperCode = code.toUpperCase();
  const airport = AIRPORTS[upperCode];
  if (airport) {
    return { ...airport, code: upperCode };
  }
  // Generate deterministic lat/lon based on IATA code to distribute globally
  const c1 = upperCode.charCodeAt(0) || 65;
  const c2 = upperCode.charCodeAt(1) || 65;
  const c3 = upperCode.charCodeAt(2) || 65;
  const val = (c1 * 31 * 31) + (c2 * 31) + c3;
  const lat = -50 + (val % 110); // range: -50 to 60
  const lon = -180 + ((val * 7) % 360); // range: -180 to 180
  
  return { 
    name: `${upperCode} Airport`, 
    code: upperCode, 
    city: `${upperCode} City`, 
    lat: Math.round(lat * 1000) / 1000, 
    lon: Math.round(lon * 1000) / 1000 
  };
};

let oauthToken = null;
let oauthExpiration = 0;

async function getAmadeusToken() {
  const clientId = process.env.AMADEUS_CLIENT_ID;
  const clientSecret = process.env.AMADEUS_CLIENT_SECRET;
  
  if (!clientId || !clientSecret) return null;
  
  if (oauthToken && Date.now() < oauthExpiration) {
    return oauthToken;
  }
  
  try {
    const res = await fetch("https://test.api.amadeus.com/v1/security/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret
      })
    });
    
    if (!res.ok) return null;
    
    const data = await res.json();
    oauthToken = data.access_token;
    oauthExpiration = Date.now() + (data.expires_in - 60) * 1000;
    return oauthToken;
  } catch (err) {
    console.warn("Amadeus Authentication failed, fallback to mock data:", err.message);
    return null;
  }
}

function generateMockFlights() {
  const routes = [
    { from: "JNB", to: "CPT", airline: "South African Airways", model: "Airbus A320", flightNo: "SA302", basePrice: 350 },
    { from: "CPT", to: "DUR", airline: "British Airways", model: "Boeing 737", flightNo: "BA6401", basePrice: 280 },
    { from: "JNB", to: "DUR", airline: "FlySafair", model: "Boeing 737-800", flightNo: "FA102", basePrice: 150 },
    { from: "LHR", to: "JFK", airline: "British Airways", model: "Boeing 777", flightNo: "BA175", basePrice: 620 },
    { from: "JFK", to: "NRT", airline: "Japan Airlines", model: "Boeing 787", flightNo: "JL005", basePrice: 980 },
    { from: "NRT", to: "SYD", airline: "Qantas Airways", model: "Airbus A380", flightNo: "QF022", basePrice: 750 },
    { from: "DXB", to: "CDG", airline: "Emirates", model: "Airbus A380", flightNo: "EK073", basePrice: 580 },
    { from: "LHR", to: "DXB", airline: "Virgin Atlantic", model: "Boeing 787", flightNo: "VS400", basePrice: 510 },
    { from: "JFK", to: "CPT", airline: "United Airlines", model: "Boeing 787", flightNo: "UA812", basePrice: 850 },
    
    // Additional routes to cover 25 airports
    { from: "CAI", to: "DXB", airline: "EgyptAir", model: "Boeing 777", flightNo: "MS910", basePrice: 420 },
    { from: "MAD", to: "LHR", airline: "Iberia", model: "Airbus A320", flightNo: "IB3166", basePrice: 190 },
    { from: "YVR", to: "LAX", airline: "Air Canada", model: "Boeing 737 MAX", flightNo: "AC554", basePrice: 210 },
    { from: "GIG", to: "GRU", airline: "LATAM Airlines", model: "Airbus A319", flightNo: "LA3402", basePrice: 95 },
    { from: "DEL", to: "SIN", airline: "Singapore Airlines", model: "Airbus A350", flightNo: "SQ403", basePrice: 450 },
    { from: "HNL", to: "LAX", airline: "Hawaiian Airlines", model: "Airbus A330", flightNo: "HA002", basePrice: 380 },
    { from: "CPH", to: "FRA", airline: "Lufthansa", model: "Airbus A321", flightNo: "LH825", basePrice: 240 },
    { from: "FRA", to: "AMS", airline: "KLM Royal Dutch Airlines", model: "Boeing 737", flightNo: "KL1768", basePrice: 130 },
    { from: "PEK", to: "NRT", airline: "Air China", model: "Boeing 777", flightNo: "CA925", basePrice: 310 },
    { from: "HKG", to: "SIN", airline: "Cathay Pacific", model: "Boeing 777", flightNo: "CX739", basePrice: 290 },
    { from: "ORD", to: "JFK", airline: "American Airlines", model: "Boeing 737", flightNo: "AA2405", basePrice: 150 },
    { from: "MUC", to: "CDG", airline: "Lufthansa", model: "Airbus A320", flightNo: "LH2228", basePrice: 210 },
    { from: "JNB", to: "LHR", airline: "South African Airways", model: "Airbus A330", flightNo: "SA234", basePrice: 720 },
    { from: "NRT", to: "JNB", airline: "Singapore Airlines", model: "Airbus A350", flightNo: "SQ478", basePrice: 910 },
    { from: "CPT", to: "CDG", airline: "Air France", model: "Boeing 777", flightNo: "AF995", basePrice: 890 },
    { from: "GRU", to: "LHR", airline: "LATAM Airlines", model: "Boeing 777", flightNo: "LA8084", basePrice: 820 },
    { from: "DEL", to: "DXB", airline: "Air India", model: "Boeing 787", flightNo: "AI995", basePrice: 270 },
    { from: "AMS", to: "LHR", airline: "British Airways", model: "Airbus A319", flightNo: "BA431", basePrice: 110 },
    { from: "LAX", to: "SYD", airline: "Delta Air Lines", model: "Airbus A350", flightNo: "DL041", basePrice: 1050 },
    
    // Additional routes to make 56 flights total
    { from: "CPT", to: "JNB", airline: "South African Airways", model: "Airbus A320", flightNo: "SA304", basePrice: 350 },
    { from: "DUR", to: "JNB", airline: "FlySafair", model: "Boeing 737", flightNo: "FA103", basePrice: 150 },
    { from: "JNB", to: "DXB", airline: "Emirates", model: "Boeing 777", flightNo: "EK762", basePrice: 520 },
    { from: "DXB", to: "LHR", airline: "Emirates", model: "Airbus A380", flightNo: "EK001", basePrice: 650 },
    { from: "JFK", to: "LAX", airline: "American Airlines", model: "Boeing 777", flightNo: "AA001", basePrice: 290 },
    { from: "LAX", to: "NRT", airline: "United Airlines", model: "Boeing 787", flightNo: "UA890", basePrice: 790 },
    { from: "SIN", to: "NRT", airline: "Singapore Airlines", model: "Airbus A350", flightNo: "SQ012", basePrice: 480 },
    { from: "PEK", to: "SIN", airline: "Singapore Airlines", model: "Airbus A350", flightNo: "SQ801", basePrice: 420 },
    { from: "HKG", to: "PEK", airline: "Air China", model: "Boeing 737", flightNo: "CA112", basePrice: 180 },
    { from: "LHR", to: "CDG", airline: "British Airways", model: "Airbus A320", flightNo: "BA306", basePrice: 110 },
    { from: "CDG", to: "FRA", airline: "Lufthansa", model: "Airbus A320", flightNo: "LH2230", basePrice: 140 },
    { from: "FRA", to: "MUC", airline: "Lufthansa", model: "Airbus A321", flightNo: "LH098", basePrice: 95 },
    { from: "MUC", to: "AMS", airline: "Lufthansa", model: "Airbus A320", flightNo: "LH2418", basePrice: 155 },
    { from: "AMS", to: "CPH", airline: "KLM Royal Dutch Airlines", model: "Boeing 737", flightNo: "KL1129", basePrice: 125 },
    { from: "CPH", to: "LHR", airline: "British Airways", model: "Airbus A320", flightNo: "BA812", basePrice: 165 },
    { from: "MAD", to: "CDG", airline: "Iberia", model: "Airbus A320", flightNo: "IB3402", basePrice: 135 },
    { from: "MAD", to: "GRU", airline: "Iberia", model: "Airbus A330", flightNo: "IB6827", basePrice: 780 },
    { from: "GRU", to: "GIG", airline: "LATAM Airlines", model: "Airbus A319", flightNo: "LA3403", basePrice: 90 },
    { from: "GIG", to: "JFK", airline: "American Airlines", model: "Boeing 777", flightNo: "AA974", basePrice: 810 },
    { from: "JFK", to: "ORD", airline: "United Airlines", model: "Boeing 737", flightNo: "UA342", basePrice: 160 },
    { from: "ORD", to: "LAX", airline: "American Airlines", model: "Boeing 737 MAX", flightNo: "AA105", basePrice: 220 },
    { from: "LAX", to: "HNL", airline: "United Airlines", model: "Boeing 777", flightNo: "UA200", basePrice: 390 },
    { from: "HNL", to: "NRT", airline: "Japan Airlines", model: "Boeing 787", flightNo: "JL073", basePrice: 550 },
    { from: "DEL", to: "LHR", airline: "Air India", model: "Boeing 787", flightNo: "AI111", basePrice: 590 },
    { from: "CAI", to: "LHR", airline: "EgyptAir", model: "Boeing 737", flightNo: "MS777", basePrice: 490 },
    { from: "YVR", to: "NRT", airline: "Air Canada", model: "Boeing 787", flightNo: "AC003", basePrice: 720 },
    { from: "SYD", to: "LAX", airline: "Qantas Airways", model: "Boeing 787", flightNo: "QF011", basePrice: 980 }
  ];

  return routes.map((route, i) => {
    const depAirport = getAirportByCode(route.from);
    const arrAirport = getAirportByCode(route.to);
    
    // Stagger departure dates
    const departureTime = new Date(Date.now() + (i * 8 + 4) * 60 * 60 * 1000);
    const arrivalTime = new Date(departureTime.getTime() + 2 * 60 * 60 * 1000);
    
    return {
      flightNumber: route.flightNo,
      airlineCompany: route.airline,
      planeModel: route.model,
      totalSeats: 150,
      availableSeats: 150 - Math.floor(Math.random() * 40),
      departureTime,
      arrivalTime,
      departureAirport: depAirport.name,
      departureCode: depAirport.code,
      departureCoordinates: { lat: depAirport.lat, lon: depAirport.lon },
      arrivalAirport: arrAirport.name,
      arrivalCode: arrAirport.code,
      arrivalCoordinates: { lat: arrAirport.lat, lon: arrAirport.lon },
      price: route.basePrice
    };
  });
}

async function searchAviationstackFlights(originCode, destinationCode, depDateStr) {
  const accessKey = process.env.AVIATIONSTACK_ACCESS_KEY;
  if (!accessKey || accessKey.includes('your_aviationstack')) {
    return null;
  }

  try {
    let url = `http://api.aviationstack.com/v1/flights?access_key=${accessKey}&limit=100`;
    if (originCode && destinationCode) {
      url += `&dep_iata=${originCode.toUpperCase()}&arr_iata=${destinationCode.toUpperCase()}`;
    }

    console.log("Querying Aviationstack API:", url);
    const res = await fetch(url);
    if (!res.ok) {
      console.warn("Aviationstack API error code:", res.status);
      return null;
    }

    const json = await res.json();
    
    // Check if the API returned an explicit error object (e.g. invalid key, monthly limits)
    if (json.error) {
      console.error("Aviationstack API Error:", json.error.code, "-", json.error.message);
      return null;
    }

    if (!json.data || json.data.length === 0) {
      console.log("No flight data returned from Aviationstack API.");
      return null;
    }

    // Filter out flights that don't have valid IATA codes
    const validFlights = json.data.filter(f => 
      f.departure && f.departure.iata && 
      f.arrival && f.arrival.iata
    );

    const mapped = validFlights.map(f => {
      const flightNumber = f.flight && f.flight.iata ? f.flight.iata : `${f.airline && f.airline.name ? f.airline.name.substring(0, 2).toUpperCase() : 'FL'}${f.flight && f.flight.number ? f.flight.number : Math.floor(Math.random() * 1000)}`;
      const airlineCompany = f.airline && f.airline.name ? f.airline.name : "Global Airlines";
      const planeModel = f.aircraft && f.aircraft.iata ? f.aircraft.iata + " Jet" : "Boeing 737 Jet";
      
      const depCode = f.departure.iata.toUpperCase();
      const arrCode = f.arrival.iata.toUpperCase();
      
      const depAirport = getAirportByCode(depCode);
      const arrAirport = getAirportByCode(arrCode);
      
      const basePrice = Math.floor(150 + Math.random() * 800);

      return {
        flightNumber,
        airlineCompany,
        planeModel,
        totalSeats: 150,
        availableSeats: 150 - Math.floor(Math.random() * 40),
        departureTime: new Date(f.departure.scheduled || Date.now() + 4 * 60 * 60 * 1000),
        arrivalTime: new Date(f.arrival.scheduled || Date.now() + 6 * 60 * 60 * 1000),
        departureAirport: f.departure.airport || depAirport.name,
        departureCode: depCode,
        departureCoordinates: { lat: depAirport.lat, lon: depAirport.lon },
        arrivalAirport: f.arrival.airport || arrAirport.name,
        arrivalCode: arrCode,
        arrivalCoordinates: { lat: arrAirport.lat, lon: arrAirport.lon },
        price: basePrice
      };
    });

    if (mapped && mapped.length > 0) {
      saveFlightsToLocalCache(mapped);
    }
    return mapped;
  } catch (err) {
    console.error("Failed to fetch from Aviationstack API:", err);
    return null;
  }
}

async function getCachedFlightsFallback(originCode, destinationCode) {
  try {
    const cached = await Plane.find({});
    if (cached && cached.length > 0) {
      console.log(`[DATABASE FALLBACK] API calls failed. Using ${cached.length} flights retrieved from the database cache.`);
      const plainFlights = cached.map(doc => doc.toObject ? doc.toObject() : doc);
      if (originCode && destinationCode) {
        const filtered = plainFlights.filter(f => 
          f.departureCode.toLowerCase() === originCode.toLowerCase() && 
          f.arrivalCode.toLowerCase() === destinationCode.toLowerCase()
        );
        if (filtered.length > 0) return filtered;
      }
      return plainFlights;
    }
  } catch (err) {
    console.error("Failed to retrieve cached flights from database:", err);
  }
  return null;
}

async function searchFlights(originCode, destinationCode, depDateStr, forceRefresh = false) {
  // If not forcing a refresh, check local cache sources first
  if (!forceRefresh) {
    // 1. Try database cache (planes stored in MongoDB)
    const cachedFlights = await getCachedFlightsFallback(originCode, destinationCode);
    if (cachedFlights && cachedFlights.length > 0) {
      console.log(`[CACHE HIT] Returning ${cachedFlights.length} flights from database cache.`);
      return cachedFlights;
    }

    // 2. Try local cache file (cached_flights.json)
    const fileCachedFlights = await getLocalCacheFlights(originCode, destinationCode);
    if (fileCachedFlights && fileCachedFlights.length > 0) {
      console.log(`[FILE CACHE HIT] Returning ${fileCachedFlights.length} flights from local cache file.`);
      return fileCachedFlights;
    }
  }

  console.log(forceRefresh ? "[FORCE REFRESH] Fetching fresh live flight data..." : "[CACHE MISS] Fetching fresh live flight data...");

  // 3. Try Aviationstack Live API first
  const aviationstackFlights = await searchAviationstackFlights(originCode, destinationCode, depDateStr);
  if (aviationstackFlights && aviationstackFlights.length > 0) {
    console.log(`Using live Aviationstack flights data (${aviationstackFlights.length} flights loaded)`);
    return aviationstackFlights;
  }

  // 4. Fallback to Amadeus API
  const token = await getAmadeusToken();
  if (token) {
    try {
      const origin = originCode.toUpperCase();
      const destination = destinationCode.toUpperCase();
      const date = depDateStr || new Date().toISOString().split('T')[0];
      
      const url = `https://test.api.amadeus.com/v2/shopping/flight-offers?originLocationCode=${origin}&destinationLocationCode=${destination}&departureDate=${date}&adults=1&max=5`;
      const res = await fetch(url, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      
      if (res.ok) {
        const data = await res.json();
        if (data.data && data.data.length > 0) {
          console.log(`Using live Amadeus flights data (${data.data.length} flights loaded)`);
          const mapped = data.data.map(offer => {
            const it = offer.itineraries[0];
            const segment = it.segments[0];
            
            const airlineCode = segment.carrierCode;
            const flightNumber = `${airlineCode}${segment.number}`;
            const departureCode = segment.departure.iataCode;
            const arrivalCode = segment.arrival.iataCode;
            
            const depAirport = getAirportByCode(departureCode);
            const arrAirport = getAirportByCode(arrivalCode);
            
            const price = parseFloat(offer.price.total);
            
            return {
              flightNumber,
              airlineCompany: getAirlineName(airlineCode),
              planeModel: offer.validatingCarrierCodes[0] + " Aircraft",
              totalSeats: 150,
              availableSeats: 120,
              departureTime: new Date(segment.departure.at),
              arrivalTime: new Date(segment.arrival.at),
              departureAirport: depAirport.name,
              departureCode: depAirport.code,
              departureCoordinates: { lat: depAirport.lat, lon: depAirport.lon },
              arrivalAirport: arrAirport.name,
              arrivalCode: arrAirport.code,
              arrivalCoordinates: { lat: arrAirport.lat, lon: arrAirport.lon },
              price: price
            };
          });

          if (mapped && mapped.length > 0) {
            saveFlightsToLocalCache(mapped);
          }
          return mapped;
        }
      }
    } catch (err) {
      console.warn("Amadeus API fetch failed:", err.message);
    }
  }

  // If forceRefresh was true but live APIs failed, try fallback cache as a last resort
  if (forceRefresh) {
    const cachedFlights = await getCachedFlightsFallback(originCode, destinationCode);
    if (cachedFlights && cachedFlights.length > 0) {
      console.log(`[REFRESH FALLBACK] APIs failed. Reverting to database cache.`);
      return cachedFlights;
    }

    const fileCachedFlights = await getLocalCacheFlights(originCode, destinationCode);
    if (fileCachedFlights && fileCachedFlights.length > 0) {
      console.log(`[REFRESH FALLBACK] APIs failed. Reverting to local cache file.`);
      return fileCachedFlights;
    }
  }

  // 5. Ultimate fallback to mock data (e.g. at first startup when database has no records yet)
  console.log("No cached flight data found. Using Mock Flight API Mode...");
  const mock = generateMockFlights();
  if (originCode && destinationCode) {
    return mock.filter(f => 
      f.departureCode.toLowerCase() === originCode.toLowerCase() && 
      f.arrivalCode.toLowerCase() === destinationCode.toLowerCase()
    );
  }
  return mock;
}

function getAirlineName(code) {
  const names = {
    "BA": "British Airways",
    "LH": "Lufthansa",
    "AF": "Air France",
    "EK": "Emirates",
    "QR": "Qatar Airways",
    "UA": "United Airlines",
    "AA": "American Airlines",
    "SA": "South African Airways",
    "DL": "Delta Air Lines"
  };
  return names[code.toUpperCase()] || `${code} Airline`;
}

function saveFlightsToLocalCache(newFlights) {
  try {
    let existingFlights = [];
    if (fs.existsSync(CACHE_FILE_PATH)) {
      try {
        const raw = fs.readFileSync(CACHE_FILE_PATH, 'utf8');
        existingFlights = JSON.parse(raw);
        if (!Array.isArray(existingFlights)) {
          existingFlights = [];
        }
      } catch (err) {
        existingFlights = [];
      }
    }
    
    // Merge new flights into existing, matching by flightNumber.
    const flightMap = new Map();
    for (const f of existingFlights) {
      if (f.flightNumber) {
        flightMap.set(f.flightNumber, f);
      }
    }
    for (const f of newFlights) {
      if (f.flightNumber) {
        flightMap.set(f.flightNumber, f);
      }
    }
    
    const mergedFlights = Array.from(flightMap.values());
    fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(mergedFlights, null, 2), 'utf8');
    console.log(`[FILE CACHE] Saved/Merged ${newFlights.length} flights. Total cached in local file: ${mergedFlights.length}`);
  } catch (err) {
    console.error("Failed to write to local cache file:", err);
  }
}

async function getLocalCacheFlights(originCode, destinationCode) {
  try {
    if (fs.existsSync(CACHE_FILE_PATH)) {
      const raw = fs.readFileSync(CACHE_FILE_PATH, 'utf8');
      const flights = JSON.parse(raw);
      if (flights && flights.length > 0) {
        console.log(`[FILE CACHE FALLBACK] Loaded ${flights.length} flights from local cache file.`);
        // Convert date strings back to Date objects
        const parsedFlights = flights.map(f => ({
          ...f,
          departureTime: new Date(f.departureTime),
          arrivalTime: new Date(f.arrivalTime)
        }));
        
        if (originCode && destinationCode) {
          const filtered = parsedFlights.filter(f => 
            f.departureCode.toLowerCase() === originCode.toLowerCase() && 
            f.arrivalCode.toLowerCase() === destinationCode.toLowerCase()
          );
          if (filtered.length > 0) return filtered;
        }
        return parsedFlights;
      }
    }
  } catch (err) {
    console.error("Failed to read from local cache file:", err);
  }
  return null;
}

module.exports = {
  searchFlights,
  generateMockFlights,
  getAirportByCode,
  AIRPORTS
};
