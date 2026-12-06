HAZARA ENVIRONMENTAL MONITORING WEB GIS
========================================

Files
-----
index.html  Main web page
style.css   Dashboard styling
app.js      OpenLayers map, Open-Meteo API requests and popups
Report.pdf  Assignment report draft with a screenshot space

Selected locations
------------------
Abbottabad: 34.1688, 73.2215
Mansehra:   34.3300, 73.1968
Balakot:    34.5510, 73.3500

How to run
----------
1. Extract the ZIP file.
2. Keep index.html, style.css and app.js in the same folder.
3. Open index.html in a modern browser while connected to the internet.
4. If the browser blocks API requests when opening the file directly, use
   VS Code Live Server or another simple local web server.
5. Click a marker to open its weather popup. Use Refresh weather to update.

API request pattern
-------------------
https://api.open-meteo.com/v1/forecast?latitude=34.1688&longitude=73.2215&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=Asia%2FKarachi

Change latitude and longitude for the other two locations.
The application makes one request for each location.

Important
---------
The API is keyless for non-commercial use. The dashboard needs an internet
connection because OpenLayers, map tiles and weather data are loaded online.
Add your own screenshot to the blank area in Report.pdf before submission.

Version 2: Light theme, city sidebar, animated city-centred zoom and reset extent. Marker radius increases with temperature. City zoom is an approximate viewing extent, not an administrative boundary.
