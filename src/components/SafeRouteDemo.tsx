import { useState } from "react";
import { ArrowLeft, MapPin, Navigation, Shield, TrendingDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { MapContainer, TileLayer, Marker, Popup, Polyline } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

interface SafeRouteDemoProps {
  onBack: () => void;
}

interface RouteResult {
  safety: number;
  durationMinutes: number;
  distanceKm: number;
  description: string;
  policeStations?: number;
  warning?: string;
}

interface Coordinates {
  lat: number;
  lng: number;
}

// Fix Leaflet default icon issue
const iconRetinaUrl = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png';
const iconUrl = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png';
const shadowUrl = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

export const SafeRouteDemo = ({ onBack }: SafeRouteDemoProps) => {
  const [currentLocation, setCurrentLocation] = useState("");
  const [destination, setDestination] = useState("");
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [routeResult, setRouteResult] = useState<RouteResult | null>(null);
  const [showRouteComparison, setShowRouteComparison] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<Coordinates | null>(null);
  const [destinationCoords, setDestinationCoords] = useState<Coordinates | null>(null);
  const [routePolyline, setRoutePolyline] = useState<[number, number][]>([]);

  // Get current location using GPS
  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Geolocation is not supported by your browser");
      return;
    }

    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        
        try {
          // Reverse geocoding using Nominatim (OpenStreetMap) - free, no API key needed
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
            {
              headers: {
                'User-Agent': 'SafeGuard-App/1.0'
              }
            }
          );
          
          const data = await response.json();
          
          if (data && data.display_name) {
            const address = data.display_name;
            setCurrentLocation(address);
            setCurrentCoords({ lat: latitude, lng: longitude });
            toast.success("Location retrieved successfully");
          } else {
            // Fallback to coordinates if reverse geocoding fails
            const coordsStr = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            setCurrentLocation(coordsStr);
            setCurrentCoords({ lat: latitude, lng: longitude });
            toast.success("Location retrieved (coordinates)");
          }
        } catch (error) {
          // Fallback to coordinates if reverse geocoding fails
          const coordsStr = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          setCurrentLocation(coordsStr);
          setCurrentCoords({ lat: latitude, lng: longitude });
          toast.success("Location retrieved (coordinates)");
        } finally {
          setIsGettingLocation(false);
        }
      },
      (error) => {
        setIsGettingLocation(false);
        let errorMessage = "Failed to get your location";
        
        switch (error.code) {
          case error.PERMISSION_DENIED:
            errorMessage = "Location access denied. Please enable location permissions.";
            break;
          case error.POSITION_UNAVAILABLE:
            errorMessage = "Location information unavailable.";
            break;
          case error.TIMEOUT:
            errorMessage = "Location request timed out.";
            break;
        }
        
        toast.error(errorMessage);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  // Geocode destination address to coordinates
  const geocodeAddress = async (address: string): Promise<Coordinates | null> => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`,
        {
          headers: {
            'User-Agent': 'SafeGuard-App/1.0'
          }
        }
      );
      
      const data = await response.json();
      
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon)
        };
      }
      return null;
    } catch (error) {
      console.error("Geocoding error:", error);
      return null;
    }
  };

  // Get route from OSRM (free routing service)
  const getRoute = async (start: Coordinates, end: Coordinates): Promise<[number, number][] | null> => {
    try {
      const response = await fetch(
        `https://router.project-osrm.org/route/v1/driving/${start.lng},${start.lat};${end.lng},${end.lat}?overview=full&geometries=geojson`
      );
      
      const data = await response.json();
      
      if (data.code === "Ok" && data.routes && data.routes.length > 0) {
        const route = data.routes[0];
        const coordinates = route.geometry.coordinates.map((coord: number[]) => [coord[1], coord[0]] as [number, number]);
        return coordinates;
      }
      return null;
    } catch (error) {
      console.error("Routing error:", error);
      return null;
    }
  };

  // Calculate safest route
  const handleFindRoute = async () => {
    if (!currentLocation.trim()) {
      toast.error("Please enter or get your current location");
      return;
    }

    if (!destination.trim()) {
      toast.error("Please enter a destination");
      return;
    }

    setIsCalculatingRoute(true);
    setRouteResult(null);
    setShowRouteComparison(false);
    setRoutePolyline([]);
    setDestinationCoords(null);

    try {
      // Get current coordinates if not already set
      let startCoords = currentCoords;
      if (!startCoords) {
        // Try to parse coordinates from current location string
        const coordsMatch = currentLocation.match(/(-?\d+\.?\d*),\s*(-?\d+\.?\d*)/);
        if (coordsMatch) {
          startCoords = {
            lat: parseFloat(coordsMatch[1]),
            lng: parseFloat(coordsMatch[2])
          };
        } else {
          // Geocode current location
          const geocoded = await geocodeAddress(currentLocation);
          if (!geocoded) {
            toast.error("Could not find coordinates for current location");
            setIsCalculatingRoute(false);
            return;
          }
          startCoords = geocoded;
          setCurrentCoords(startCoords);
        }
      }

      // Geocode destination
      const endCoords = await geocodeAddress(destination);
      if (!endCoords) {
        toast.error("Could not find coordinates for destination");
        setIsCalculatingRoute(false);
        return;
      }
      setDestinationCoords(endCoords);

      // Get route
      const route = await getRoute(startCoords, endCoords);
      if (route) {
        setRoutePolyline(route);
      } else {
        // Fallback: create a simple straight line if routing fails
        setRoutePolyline([
          [startCoords.lat, startCoords.lng],
          [endCoords.lat, endCoords.lng]
        ]);
      }

      // Calculate distance and duration (mock for now, OSRM provides this but we'll use mock for demo)
      const distance = route ? route.length * 0.01 : 5.2; // Rough estimate
      const duration = Math.floor(distance * 3.5); // Rough estimate: ~3.5 min per km

      // Generate route result
      const mockRoute: RouteResult = {
        safety: Math.floor(Math.random() * 20) + 85, // 85-100
        durationMinutes: duration,
        distanceKm: distance,
        description: "Via Main Road → Police Station Area → Well-lit Avenue",
        policeStations: Math.floor(Math.random() * 2) + 1,
      };

      setRouteResult(mockRoute);
      setShowRouteComparison(true);
      toast.success("Safest route calculated!");
    } catch (error) {
      toast.error("Error calculating route. Please try again.");
      console.error("Route calculation error:", error);
    } finally {
      setIsCalculatingRoute(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">Safe Zone Routing</h1>
            <p className="text-sm text-muted-foreground">
              AI-optimized routes for maximum safety
            </p>
          </div>
        </div>

        {/* Location Inputs */}
        <Card className="p-4 space-y-3">
          <div className="space-y-2">
            <label className="text-sm font-medium">Current Location</label>
            <div className="flex gap-2">
              <Input
                placeholder="Connaught Place, New Delhi"
                className="flex-1"
                value={currentLocation}
                onChange={(e) => setCurrentLocation(e.target.value)}
              />
              <Button 
                variant="outline" 
                size="icon"
                onClick={handleGetCurrentLocation}
                disabled={isGettingLocation}
              >
                {isGettingLocation ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Navigation className="w-4 h-4" />
                )}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Destination</label>
            <Input 
              placeholder="Enter destination address" 
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
          </div>
          <Button 
            className="w-full" 
            size="lg"
            onClick={handleFindRoute}
            disabled={isCalculatingRoute || !currentLocation.trim() || !destination.trim()}
          >
            {isCalculatingRoute ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Calculating Route...
              </>
            ) : (
              "Find Safest Route"
            )}
          </Button>
        </Card>

        {/* Map */}
        {(currentCoords || destinationCoords) && (
          <Card className="p-0 overflow-hidden">
            <div className="h-[400px] w-full relative">
              <MapContainer
                center={
                  currentCoords && destinationCoords
                    ? [(currentCoords.lat + destinationCoords.lat) / 2, (currentCoords.lng + destinationCoords.lng) / 2]
                    : currentCoords
                    ? [currentCoords.lat, currentCoords.lng]
                    : [28.6139, 77.2090]
                }
                zoom={
                  currentCoords && destinationCoords
                    ? 12
                    : currentCoords
                    ? 13
                    : 10
                }
                style={{ height: "100%", width: "100%", zIndex: 0 }}
                key={`${currentCoords?.lat}-${currentCoords?.lng}-${destinationCoords?.lat}-${destinationCoords?.lng}`}
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                

                {/* Current Location Marker */}
                {currentCoords && (
                  <Marker position={[currentCoords.lat, currentCoords.lng]}>
                    <Popup>
                      <div className="font-semibold">Current Location</div>
                      <div className="text-sm text-muted-foreground">{currentLocation || "Your location"}</div>
                    </Popup>
                  </Marker>
                )}

                {/* Destination Marker */}
                {destinationCoords && (
                  <Marker position={[destinationCoords.lat, destinationCoords.lng]}>
                    <Popup>
                      <div className="font-semibold">Destination</div>
                      <div className="text-sm text-muted-foreground">{destination}</div>
                    </Popup>
                  </Marker>
                )}

                {/* Route Polyline */}
                {routePolyline.length > 0 && (
                  <Polyline
                    positions={routePolyline}
                    pathOptions={{
                      color: "hsl(142, 71%, 45%)",
                      weight: 5,
                      opacity: 0.8
                    }}
                  />
                )}
              </MapContainer>
            </div>
          </Card>
        )}

        {/* Safety Index Explanation */}
        <Card className="p-4 bg-primary/5 border-primary/20">
          <div className="flex gap-3">
            <div className="p-2 bg-primary/10 rounded-lg h-fit">
              <Shield className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold mb-2">Safety Index Algorithm</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Our routing engine calculates safety scores based on multiple real-time factors:
              </p>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Crime Density (NCRB Data)</span>
                  <span className="font-medium">35% weight</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Population Density</span>
                  <span className="font-medium">30% weight</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Emergency Services Proximity</span>
                  <span className="font-medium">20% weight</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Street Lighting & Infrastructure</span>
                  <span className="font-medium">15% weight</span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Route Comparison */}
        {showRouteComparison && routeResult && (
          <div className="space-y-3">
            <h2 className="font-semibold">Route Comparison</h2>
            
            {/* Safe Route */}
            <Card className="p-4 border-safe/50 bg-safe/5">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-safe/20 rounded-lg">
                  <Shield className="w-5 h-5 text-safe" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-safe">Recommended Safe Route</h3>
                    <span className="text-xs bg-safe/20 text-safe px-2 py-1 rounded-full font-medium">
                      Safety: {routeResult.safety}/100
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    {routeResult.description}
                  </p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>⏱️ {routeResult.durationMinutes} min</span>
                    <span>📍 {routeResult.distanceKm.toFixed(1)} km</span>
                    {routeResult.policeStations && (
                      <span>🚨 {routeResult.policeStations} police station{routeResult.policeStations > 1 ? 's' : ''} nearby</span>
                    )}
                  </div>
                </div>
              </div>
            </Card>

            {/* Standard Route */}
            <Card className="p-4 border-muted">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-muted rounded-lg">
                  <TrendingDown className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium">Fastest Route (Not Recommended)</h3>
                    <span className="text-xs bg-destructive/20 text-destructive px-2 py-1 rounded-full font-medium">
                      Safety: {routeResult.safety - 30}/100
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Via Shortcut → Isolated Area → Dark Street
                  </p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>⏱️ {routeResult.durationMinutes - 6} min</span>
                    <span>📍 {(routeResult.distanceKm - 1).toFixed(1)} km</span>
                    <span>⚠️ High crime density area</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Example Route Comparison (shown when no route is calculated) */}
        {!showRouteComparison && (
          <div className="space-y-3">
            <h2 className="font-semibold">Route Comparison (Demo)</h2>
            
            {/* Safe Route */}
            <Card className="p-4 border-safe/50 bg-safe/5">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-safe/20 rounded-lg">
                  <Shield className="w-5 h-5 text-safe" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-safe">Recommended Safe Route</h3>
                    <span className="text-xs bg-safe/20 text-safe px-2 py-1 rounded-full font-medium">
                      Safety: 92/100
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Via Main Road → Police Station Area → Well-lit Avenue
                  </p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>⏱️ 18 min</span>
                    <span>📍 5.2 km</span>
                    <span>🚨 2 police stations nearby</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Standard Route */}
            <Card className="p-4 border-muted">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-muted rounded-lg">
                  <TrendingDown className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium">Fastest Route (Not Recommended)</h3>
                    <span className="text-xs bg-destructive/20 text-destructive px-2 py-1 rounded-full font-medium">
                      Safety: 64/100
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Via Shortcut → Isolated Area → Dark Street
                  </p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    <span>⏱️ 12 min</span>
                    <span>📍 4.1 km</span>
                    <span>⚠️ High crime density area</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* Risk Factors */}
        <Card className="p-4">
          <h3 className="font-semibold mb-3">Real-time Risk Assessment</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm">Crime Incident Rate</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-safe/20 rounded-full overflow-hidden">
                  <div className="h-full bg-safe w-1/4" />
                </div>
                <span className="text-xs font-medium text-safe">Low</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Street Lighting Coverage</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-safe/20 rounded-full overflow-hidden">
                  <div className="h-full bg-safe w-5/6" />
                </div>
                <span className="text-xs font-medium text-safe">High</span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Current Crowd Density</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 bg-primary/20 rounded-full overflow-hidden">
                  <div className="h-full bg-primary w-3/5" />
                </div>
                <span className="text-xs font-medium text-primary">Moderate</span>
              </div>
            </div>
          </div>
        </Card>

        <p className="text-xs text-center text-muted-foreground">
          Note: This is a UI prototype. Production version requires integration with
          NCRB crime data, real-time population density APIs, and geospatial analysis.
        </p>
      </div>
    </div>
  );
};
