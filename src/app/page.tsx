'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import { FaSun, FaCloud, FaCloudRain, FaLocationDot, FaBell, FaClock } from 'react-icons/fa6';

// Dynamic import for Leaflet map (SSR disabled)
const Map = dynamic(() => import('@/components/Map'), { ssr: false });

// Types
interface Location {
  lat: number;
  lng: number;
}

interface WeatherData {
  current: {
    temp: number;
    condition: string;
    humidity: number;
    windSpeed: number;
    cloudCover: number;
  };
  hourly: Array<{
    time: string;
    cloudCover: number;
    condition: string;
  }>;
}

interface SunPrediction {
  time: Date;
  confidence: number;
  description: string;
}

// Main App Component
export default function SunCoverageTracker() {
  const [location, setLocation] = useState<Location | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [predictions, setPredictions] = useState<SunPrediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Get user location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (err) => {
          setError('Could not get location. Please enable GPS.');
          setLoading(false);
        }
      );
    } else {
      setError('Geolocation not supported');
      setLoading(false);
    }
  }, []);

  // Fetch weather data when location changes
  useEffect(() => {
    if (location) {
      fetchWeatherData(location);
    }
  }, [location]);

  // Calculate sun predictions when weather data changes
  useEffect(() => {
    if (weather) {
      calculatePredictions(weather);
    }
  }, [weather]);

  const fetchWeatherData = async (loc: Location) => {
    try {
      // Using Open-Meteo free weather API
      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lng}¤t=temperature_2m,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m&hourly=weather_code,cloud_cover&timezone=auto`
      );
      const data = await response.json();
      
      const weatherData: WeatherData = {
        current: {
          temp: data.current.temperature_2m,
          condition: getWeatherCondition(data.current.weather_code),
          humidity: data.current.relative_humidity_2m,
          windSpeed: data.current.wind_speed_10m,
          cloudCover: data.current.cloud_cover,
        },
        hourly: data.hourly.time.slice(0, 24).map((time: string, i: number) => ({
          time,
          cloudCover: data.hourly.cloud_cover[i],
          condition: getWeatherCondition(data.hourly.weather_code[i]),
        })),
      };
      
      setWeather(weatherData);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch weather data');
      setLoading(false);
    }
  };

  const getWeatherCondition = (code: number): string => {
    if (code === 0) return 'clear';
    if (code <= 3) return 'partly-cloudy';
    if (code <= 49) return 'fog';
    if (code <= 69) return 'rain';
    if (code <= 79) return 'snow';
    return 'cloudy';
  };

  const calculatePredictions = (weatherData: WeatherData) => {
    const predictions: SunPrediction[] = [];
    
    // Analyze hourly forecast for when clouds will clear
    let consecutiveClear = 0;
    
    weatherData.hourly.forEach((hour, index) => {
      const cloudCover = hour.cloudCover;
      
      if (cloudCover < 30) {
        consecutiveClear++;
        if (consecutiveClear >= 2) {
          predictions.push({
            time: new Date(hour.time),
            confidence: Math.min(95, 60 + consecutiveClear * 10),
            description: 'Sun expected to return',
          });
        }
      } else {
        consecutiveClear = 0;
      }
    });
    
    // If currently clear, predict when clouds may return
    if (weatherData.current.cloudCover < 30) {
      for (let i = 1; i < weatherData.hourly.length; i++) {
        if (weatherData.hourly[i].cloudCover > 50) {
          predictions.push({
            time: new Date(weatherData.hourly[i].time),
            confidence: Math.min(90, 80 - i * 3),
            description: 'Clouds may return',
          });
          break;
        }
      }
    }
    
    setPredictions(predictions);
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setNotificationsEnabled(permission === 'granted');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <FaSun className="sun-pulse text-6xl text-yellow-400 mx-auto mb-4" />
          <p className="text-white text-xl font-semibold">Getting your location...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card p-8 rounded-2xl max-w-md text-center">
          <FaCloud className="text-6xl text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Oops!</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-20">
      {/* Header */}
      <header className="glass-card m-4 rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FaSun className="text-3xl text-yellow-500" />
            <h1 className="text-xl font-bold text-gray-800">Sun Coverage Tracker</h1>
          </div>
          <button
            onClick={requestNotificationPermission}
            className={`p-2 rounded-full ${notificationsEnabled ? 'bg-yellow-400' : 'bg-gray-200'}`}
          >
            <FaBell className={notificationsEnabled ? 'text-white' : 'text-gray-500'} />
          </button>
        </div>
        
        {location && (
          <div className="flex items-center gap-2 mt-2 text-sm text-gray-600">
            <FaLocationDot />
            <span>{location.lat.toFixed(4)}°N, {location.lng.toFixed(4)}°W</span>
          </div>
        )}
      </header>

      {/* Current Weather */}
      {weather && (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mb-4"
        >
          <div className={`p-6 rounded-2xl ${weather.current.cloudCover < 30 ? 'sunny-bg' : 'cloudy-bg'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-5xl font-bold text-white">{Math.round(weather.current.temp)}°</p>
                <p className="text-white/90 text-lg">{weather.current.condition}</p>
              </div>
              <div className="text-white/80 text-right">
                <p>Cloud Cover: {weather.current.cloudCover}%</p>
                <p>Humidity: {weather.current.humidity}%</p>
                <p>Wind: {weather.current.windSpeed} km/h</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Map */}
      {location && (
        <div className="mx-4 mb-4 rounded-2xl overflow-hidden h-64">
          <Map center={location} />
        </div>
      )}

      {/* Predictions */}
      <div className="mx-4">
        <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
          <FaClock /> Sun Predictions
        </h2>
        
        <AnimatePresence>
          {predictions.length > 0 ? (
            <div className="space-y-3">
              {predictions.map((pred, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-card p-4 rounded-xl flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-gray-800">
                      {pred.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                    <p className="text-sm text-gray-600">{pred.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="badge badge-lg badge-primary">{pred.confidence}%</div>
                    <p className="text-xs text-gray-500 mt-1">confidence</p>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="glass-card p-6 rounded-xl text-center">
              <FaCloud className="text-4xl text-gray-400 mx-auto mb-2" />
              <p className="text-gray-600">Analyzing weather patterns...</p>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Hourly Forecast */}
      {weather && (
        <div className="mx-4 mt-6">
          <h2 className="text-lg font-bold text-gray-800 mb-3">Hourly Forecast</h2>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {weather.hourly.slice(0, 12).map((hour, index) => (
              <div
                key={index}
                className="flex-shrink-0 glass-card p-3 rounded-xl text-center min-w-[70px]"
              >
                <p className="text-xs text-gray-500">
                  {new Date(hour.time).getHours()}:00
                </p>
                {hour.cloudCover < 30 ? (
                  <FaSun className="text-yellow-500 mx-auto my-1" />
                ) : (
                  <FaCloud className="text-gray-400 mx-auto my-1" />
                )}
                <p className="text-xs font-semibold">{hour.cloudCover}%</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
