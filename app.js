// Three study locations in the Hazara region of Khyber Pakhtunkhwa, Pakistan.
const locations = [
  { name: "Abbottabad", latitude: 34.1688, longitude: 73.2215 },
  { name: "Mansehra", latitude: 34.3300, longitude: 73.1968 },
  { name: "Balakot", latitude: 34.5510, longitude: 73.3500 }
];

const weatherData = {};
let selected = null;
const weatherCards = document.getElementById("weatherCards");
const statusElement = document.getElementById("status");
const updatedAt = document.getElementById("updatedAt");

// Create the OpenLayers map and its OpenStreetMap base layer.
const map = new ol.Map({
  target: "map",
  layers: [
    new ol.layer.Tile({ source: new ol.source.OSM() })
  ],
  view: new ol.View({
    center: ol.proj.fromLonLat([73.27, 34.36]),
    zoom: 9
  })
});

// A vector layer will hold the three weather markers.
const markerSource = new ol.source.Vector();
const markerLayer = new ol.layer.Vector({ source: markerSource });
map.addLayer(markerLayer);

// Popup overlay used when a marker is clicked.
const popupElement = document.getElementById("popup");
const popupContent = document.getElementById("popupContent");
const popupOverlay = new ol.Overlay({
  element: popupElement,
  autoPan: { animation: { duration: 250 } }
});
map.addOverlay(popupOverlay);

document.getElementById("popupCloser").onclick = () => {
  popupOverlay.setPosition(undefined);
  selected = null; renderLocations();
};

function markerColour(temp) {
  if (temp < 15) return "#3286ce";
  if (temp <= 25) return "#19976c";
  return "#e88b39";
}

function addMarker(location, weather) {
  const feature = new ol.Feature({
    geometry: new ol.geom.Point(
      ol.proj.fromLonLat([location.longitude, location.latitude])
    ),
    locationName: location.name
  });

  feature.setStyle(new ol.style.Style({
    image: new ol.style.Circle({
      radius: Math.max(8, Math.min(22, 8 + (weather.temperature + 10) * 0.4)),
      fill: new ol.style.Fill({ color: markerColour(weather.temperature) }),
      stroke: new ol.style.Stroke({ color: "#ffffff", width: 3 })
    })
  }));

  feature.set("weather", weather);
  markerSource.addFeature(feature);
}

function showPopup(locationName, weather, coordinate) {
  popupContent.innerHTML = `
    <h3>${locationName}</h3>
    <p>🌡 Temperature: <b>${weather.temperature} °C</b></p>
    <p>💧 Relative humidity: <b>${weather.humidity} %</b></p>
    <p>💨 Wind speed: <b>${weather.wind} km/h</b></p>
    <p style="color:#68788c;font-size:11px">Weather model time: ${weather.time}</p>
  `;
  popupOverlay.setPosition(coordinate);
}

map.on("singleclick", function (event) {
  const feature = map.forEachFeatureAtPixel(event.pixel, item => item);
  if (!feature) {
    popupOverlay.setPosition(undefined);
  selected = null; renderLocations();
    return;
  }
  const name = feature.get("locationName");
  const weather = feature.get("weather");
  selected = name;
  renderLocations();
  showPopup(name, weather, feature.getGeometry().getCoordinates());
});

map.on("pointermove", function (event) {
  if (event.dragging) return;
  const hit = map.hasFeatureAtPixel(event.pixel);
  map.getTargetElement().style.cursor = hit ? "pointer" : "";
});

async function fetchWeather(location) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: location.latitude,
    longitude: location.longitude,
    current: "temperature_2m,relative_humidity_2m,wind_speed_10m",
    timezone: "Asia/Karachi"
  }).toString();

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Weather request failed for ${location.name}`);
  const data = await response.json();

  return {
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    wind: data.current.wind_speed_10m,
    time: data.current.time
  };
}

function renderCards() {
  weatherCards.innerHTML = "";
  locations.forEach(location => {
    const weather = weatherData[location.name];
    if (!weather) return;
    const card = document.createElement("article");
    card.className = "weather-card";
    card.innerHTML = `
      <h3>${location.name}</h3>
      <div class="temperature" style="color:${markerColour(weather.temperature)}">${weather.temperature}°C</div>
      <div class="metrics">
        <span>Humidity <b>${weather.humidity}%</b></span>
        <span>Wind <b>${weather.wind} km/h</b></span>
      </div>
    `;
    weatherCards.appendChild(card);
  });
}

async function loadWeather() {
  statusElement.textContent = "Updating…";
  document.getElementById("refreshBtn").disabled = true;

  try {
    const results = await Promise.all(locations.map(async location => ({
      location,
      weather: await fetchWeather(location)
    })));

    markerSource.clear();
    results.forEach(({ location, weather }) => {
      weatherData[location.name] = weather;
      addMarker(location, weather);
    });

    renderCards();
    renderLocations();
    if (selected) { const loc = locations.find(l => l.name === selected); showPopup(loc.name, weatherData[loc.name], ol.proj.fromLonLat([loc.longitude,loc.latitude])); }
    statusElement.textContent = "Weather updated";
    updatedAt.textContent = "Last updated: " + new Date().toLocaleString();
  } catch (error) {
    console.error(error);
    statusElement.textContent = "Could not load weather";
    weatherCards.innerHTML = '<article class="weather-card">Weather data could not be loaded. Check your internet connection and refresh the page.</article>';
  } finally {
    document.getElementById("refreshBtn").disabled = false;
  }
}

function renderLocations() {
  const list = document.getElementById('locationList');
  list.replaceChildren();
  locations.forEach(loc => {
    const w = weatherData[loc.name];
    const b = document.createElement('button');
    b.className = 'city' + (selected === loc.name ? ' active' : '');
    b.innerHTML = `<i style="background:${w ? markerColour(w.temperature) : '#aab7b1'}"></i><span class="name"><b>${loc.name}</b><small>Explore city</small></span><span class="temp">${w ? w.temperature + '°' : '—'}</span>`;
    b.onclick = () => {
      selected = loc.name; renderLocations(); popupOverlay.setPosition(undefined);
      const coord = ol.proj.fromLonLat([loc.longitude, loc.latitude]);
      map.getView().animate({center:coord, zoom:12, duration:650}, finished => {
        if (finished && selected === loc.name && weatherData[loc.name]) showPopup(loc.name, weatherData[loc.name], coord);
      });
    };
    list.appendChild(b);
  });
}
document.getElementById('reset').onclick = () => {
  selected = null; popupOverlay.setPosition(undefined); renderLocations();
  const extent = ol.extent.boundingExtent(locations.map(l => ol.proj.fromLonLat([l.longitude,l.latitude])));
  map.getView().fit(extent,{padding:[65,65,65,65],duration:650,maxZoom:10});
};
renderLocations();
document.getElementById("refreshBtn").addEventListener("click", loadWeather);
loadWeather();
