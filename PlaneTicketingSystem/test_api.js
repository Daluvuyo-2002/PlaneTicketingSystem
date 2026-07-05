require('dotenv').config();
const flightService = require('./config/flightService');

async function test() {
  console.log("Testing searchFlights function from flightService...");
  try {
    const flights = await flightService.searchFlights();
    console.log("Success! Retrieved flights count:", flights ? flights.length : 0);
    if (flights && flights.length > 0) {
      console.log("Sample flight structure:");
      console.log(JSON.stringify(flights[0], null, 2));
    } else {
      console.log("No flights returned!");
    }
  } catch (err) {
    console.error("Test failed:", err);
  }
}

test();
