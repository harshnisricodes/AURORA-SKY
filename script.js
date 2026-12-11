
// ==========================================
// AURORA SKY - LIVE WEATHER DASHBOARD
// ==========================================

// HTML Elements
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchButton = document.getElementById("searchButton");
const statusMessage = document.getElementById("statusMessage");

const weatherContent = document.getElementById("weatherContent");
const emptyState = document.getElementById("emptyState");
const forecastContainer = document.getElementById("forecastContainer");

// API URLs
const GEOCODING_API =
    "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_API =
    "https://api.open-meteo.com/v1/forecast";

// Weather information
const weatherCodes = {
    0: { description: "Clear Sky", icon: "☀️" },
    1: { description: "Mainly Clear", icon: "🌤️" },
    2: { description: "Partly Cloudy", icon: "⛅" },
    3: { description: "Overcast", icon: "☁️" },
    45: { description: "Foggy", icon: "🌫️" },
    48: { description: "Rime Fog", icon: "🌫️" },
    51: { description: "Light Drizzle", icon: "🌦️" },
    53: { description: "Moderate Drizzle", icon: "🌦️" },
    55: { description: "Dense Drizzle", icon: "🌧️" },
    61: { description: "Light Rain", icon: "🌧️" },
    63: { description: "Moderate Rain", icon: "🌧️" },
    65: { description: "Heavy Rain", icon: "🌧️" },
    71: { description: "Light Snow", icon: "🌨️" },
    73: { description: "Moderate Snow", icon: "❄️" },
    75: { description: "Heavy Snow", icon: "❄️" },
    80: { description: "Rain Showers", icon: "🌦️" },
    81: { description: "Moderate Showers", icon: "🌧️" },
    82: { description: "Heavy Showers", icon: "⛈️" },
    95: { description: "Thunderstorm", icon: "⛈️" },
    96: { description: "Thunderstorm with Hail", icon: "⛈️" },
    99: { description: "Heavy Thunderstorm", icon: "⛈️" }
};

// Get weather information for a weather code
function getWeatherInfo(code) {
    return weatherCodes[code] || {
        description: "Unknown Condition",
        icon: "🌡️"
    };
}

// ==========================================
// STEP 1: FIND CITY
// ==========================================

async function findCity(cityName) {
    const url = `${GEOCODING_API}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to find the city. Please try again.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please check the spelling.");
    }

    return data.results[0];
}

// ==========================================
// STEP 2: GET WEATHER DATA
// ==========================================

async function getWeather(latitude, longitude) {
    const url =
        `${WEATHER_API}?latitude=${latitude}` +
        `&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
        `&forecast_days=5&timezone=auto`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to load weather data. Please try again.");
    }

    return await response.json();
}

// ==========================================
// STEP 3: DISPLAY CURRENT WEATHER
// ==========================================

function displayCurrentWeather(city, weather) {
    const current = weather.current;
    const info = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent =
        `${city.name}, ${city.country}`;

    document.getElementById("currentDate").textContent =
        new Date(current.time).toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long"
        });

    document.getElementById("currentIcon").textContent = info.icon;

    document.getElementById("currentTemperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;

    document.getElementById("weatherDescription").textContent =
        info.description;

    document.getElementById("feelsLike").textContent =
        `${Math.round(current.apparent_temperature)}°C`;

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("windSpeed").textContent =
        `${Math.round(current.wind_speed_10m)} km/h`;
}

// ==========================================
// STEP 4: DISPLAY 5-DAY FORECAST
// ==========================================

function displayForecast(weather) {
    const daily = weather.daily;

    forecastContainer.innerHTML = "";

    daily.time.forEach((date, index) => {
        const info = getWeatherInfo(daily.weather_code[index]);

        const dayName = new Date(`${date}T12:00:00`)
            .toLocaleDateString("en-IN", {
                weekday: "short"
            });

        const forecastCard = document.createElement("div");
        forecastCard.className = "forecast-card";

        const day = document.createElement("p");
        day.className = "forecast-day";
        day.textContent = index === 0 ? "Today" : dayName;

        const icon = document.createElement("span");
        icon.className = "forecast-icon";
        icon.textContent = info.icon;

        const condition = document.createElement("p");
        condition.className = "forecast-condition";
        condition.textContent = info.description;

        const temperatures = document.createElement("div");
        temperatures.className = "forecast-temperatures";

        const maximum = document.createElement("strong");
        maximum.textContent =
            `${Math.round(daily.temperature_2m_max[index])}°`;

        const minimum = document.createElement("span");
        minimum.className = "forecast-low";
        minimum.textContent =
            `${Math.round(daily.temperature_2m_min[index])}°`;

        temperatures.append(maximum, minimum);

        forecastCard.append(
            day,
            icon,
            condition,
            temperatures
        );

        forecastContainer.appendChild(forecastCard);
    });
}

// ==========================================
// STEP 5: SEARCH AND DISPLAY WEATHER
// ==========================================

async function searchWeather(cityName) {
    try {
        statusMessage.textContent = "Exploring the skies... Please wait.";
        searchButton.disabled = true;
        searchButton.textContent = "Loading...";

        const city = await findCity(cityName);

        const weather = await getWeather(
            city.latitude,
            city.longitude
        );

        displayCurrentWeather(city, weather);
        displayForecast(weather);

        weatherContent.hidden = false;
        emptyState.hidden = true;

        statusMessage.textContent =
            `Weather updated successfully for ${city.name}.`;

        localStorage.setItem("lastCity", city.name);

    } catch (error) {
        weatherContent.hidden = true;
        emptyState.hidden = false;

        statusMessage.textContent =
            error instanceof TypeError
                ? "Network problem. Please check your internet connection."
                : error.message;

    } finally {
        searchButton.disabled = false;
        searchButton.textContent = "Explore Weather";
    }
}

// ==========================================
// STEP 6: FORM SUBMISSION
// ==========================================

searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const cityName = cityInput.value.trim();

    if (!cityName) {
        statusMessage.textContent =
            "Please enter a city name before searching.";
        cityInput.focus();
        return;
    }

    searchWeather(cityName);
});

// ==========================================
// STEP 7: REMEMBER LAST SEARCHED CITY
// ==========================================

const lastCity = localStorage.getItem("lastCity");

if (lastCity) {
    cityInput.value = lastCity;
    searchWeather(lastCity);
}
