# Sun Coverage Tracker

A Next.js application that uses local GPS and weather data to predict when the sun will come back out or when clouds will move back over.

## Features

- 🌞 **GPS Location** - Automatically detects user location
- 🌤️ **Weather Data** - Uses Open-Meteo API for weather forecasts
- 🗺️ **Local Map** - Interactive map showing current location
- ⏰ **Hourly Forecast** - 12-hour cloud cover predictions
- 🔔 **Push Notifications** - Get notified when sun conditions change
- 📱 **Mobile Friendly** - Works great on all devices

## Tech Stack

- React
- Next.js 14
- TypeScript
- Tailwind CSS + DaisyUI
- Leaflet (OpenStreetMap)
- Framer Motion
- Open-Meteo Weather API

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build
```

## Deployment

Deploy to Vercel:

```bash
npx vercel deploy --prod
```

## API

Uses Open-Meteo free weather API - no API key required.

---
Built by Gerald 🤖
