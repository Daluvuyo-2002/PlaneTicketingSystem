require('dotenv').config();
const accessKey = process.env.AVIATIONSTACK_ACCESS_KEY;
console.log("Access Key from env:", accessKey);

const url = `https://api.aviationstack.com/v1/flights?access_key=${accessKey}&limit=200`;
console.log("Querying URL:", url);

fetch(url)
  .then(res => res.json())
  .then(json => {
    console.log("API Response Status / Keys:", Object.keys(json));
    if (json.error) {
      console.error("API Error:", json.error);
    } else {
      console.log("Data count:", json.data ? json.data.length : 0);
      if (json.data && json.data.length > 0) {
        console.log("First flight sample:", JSON.stringify(json.data[0], null, 2));
      }
    }
  })
  .catch(err => {
    console.error("Fetch Error:", err);
  });
