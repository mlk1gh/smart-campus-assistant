import { useState, useEffect } from "react";
import { useListLocations } from "@workspace/api-client-react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { MapPin, Search, Clock, Building2, ExternalLink, Navigation } from "lucide-react";

// Fix Leaflet default icon in bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const selectedIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const TYPE_ICONS: Record<string, string> = {
  library: "📚",
  lab: "🔬",
  admin: "🏛️",
  cafeteria: "🍽️",
  gym: "🏋️",
  medical: "🏥",
  sports: "⚽",
  other: "📍",
};

const KFU_CENTER: [number, number] = [25.33411, 49.60233];

function FlyToLocation({ coords }: { coords: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.flyTo(coords, 17, { duration: 1.2 });
    }
  }, [coords, map]);
  return null;
}

type Location = {
  id: number;
  name: string;
  description?: string | null;
  buildingCode?: string | null;
  type?: string | null;
  floor?: string | null;
  hours?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  address?: string | null;
};

export default function Locations() {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);

  const { data: locations = [], isLoading } = useListLocations(
    selectedType !== "All" ? { type: selectedType } : search ? { search } : {}
  ) as { data: Location[]; isLoading: boolean };

  const filtered: Location[] = search && selectedType === "All"
    ? locations.filter((l) =>
        l.name.toLowerCase().includes(search.toLowerCase()) ||
        (l.description ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : locations;

  const mappable = filtered.filter((l) => l.latitude && l.longitude);
  const availableTypes = [...new Set(locations.map((l) => l.type).filter(Boolean))] as string[];

  const selectedLocation = filtered.find((l) => l.id === selectedId) ?? null;

  const handleSelectLocation = (loc: Location) => {
    setSelectedId(loc.id);
    if (loc.latitude && loc.longitude) {
      setFlyTo([parseFloat(loc.latitude), parseFloat(loc.longitude)]);
    }
    setTimeout(() => {
      document.getElementById(`loc-card-${loc.id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 200);
  };

  const googleMapsUrl = (loc: Location) => {
    if (loc.latitude && loc.longitude) {
      return `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
    }
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.name + " King Faisal University Al-Ahsa Saudi Arabia")}`;
  };

  const directionsUrl = (loc: Location) => {
    if (loc.latitude && loc.longitude) {
      return `https://www.google.com/maps/dir/?api=1&destination=${loc.latitude},${loc.longitude}`;
    }
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(loc.name + " King Faisal University Al-Ahsa")}`;
  };

  return (
    <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Campus Locations</h1>
        <p className="text-muted-foreground">Interactive map of King Faisal University — Al-Ahsa campus.</p>
      </div>

      {/* Interactive Map */}
      <div className="rounded-xl overflow-hidden border shadow-sm" style={{ height: 400 }}>
        {isLoading ? (
          <Skeleton className="h-full w-full rounded-xl" />
        ) : (
          <MapContainer
            center={KFU_CENTER}
            zoom={15}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <FlyToLocation coords={flyTo} />
            {mappable.map((loc) => (
              <Marker
                key={loc.id}
                position={[parseFloat(loc.latitude!), parseFloat(loc.longitude!)]}
                icon={selectedId === loc.id ? selectedIcon : new L.Icon.Default()}
                eventHandlers={{
                  click: () => handleSelectLocation(loc),
                }}
              >
                <Popup>
                  <div className="min-w-[180px]">
                    <p className="font-semibold text-sm">{loc.name}</p>
                    {loc.hours && <p className="text-xs text-gray-500 mt-1">🕐 {loc.hours}</p>}
                    <div className="flex gap-2 mt-2">
                      <a
                        href={googleMapsUrl(loc)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        View on Maps
                      </a>
                      <span className="text-gray-300">|</span>
                      <a
                        href={directionsUrl(loc)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Directions
                      </a>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search locations..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSelectedType("All"); }}
            className="pl-9"
            data-testid="input-location-search"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge
          variant={selectedType === "All" ? "default" : "outline"}
          className="cursor-pointer"
          onClick={() => { setSelectedType("All"); setSearch(""); }}
        >
          All
        </Badge>
        {availableTypes.map((type) => (
          <Badge
            key={type}
            variant={selectedType === type ? "default" : "outline"}
            className="cursor-pointer capitalize"
            onClick={() => { setSelectedType(type); setSearch(""); }}
          >
            {TYPE_ICONS[type] ?? "📍"} {type}
          </Badge>
        ))}
      </div>

      {/* Location Cards */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array(6).fill(0).map((_, i) => (
            <Card key={i}><CardHeader><Skeleton className="h-5 w-3/4 mb-1" /><Skeleton className="h-4 w-1/2" /></CardHeader><CardContent><Skeleton className="h-12 w-full" /></CardContent></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground bg-white border border-dashed rounded-lg">
          <MapPin className="h-10 w-10 mx-auto mb-3 opacity-40" />
          <p className="font-medium">No locations found</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((loc) => (
            <Card
              id={`loc-card-${loc.id}`}
              key={loc.id}
              className={`cursor-pointer transition-all hover:shadow-md ${selectedId === loc.id ? "ring-2 ring-primary shadow-md" : ""}`}
              onClick={() => handleSelectLocation(loc)}
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-2xl" role="img">{TYPE_ICONS[loc.type ?? "other"] ?? "📍"}</span>
                  {loc.type && <Badge variant="secondary" className="text-xs capitalize">{loc.type}</Badge>}
                </div>
                <CardTitle className="text-base">{loc.name}</CardTitle>
                {loc.description && (
                  <CardDescription className="text-xs line-clamp-2">{loc.description}</CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-1.5">
                {loc.buildingCode && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span>Building {loc.buildingCode}</span>
                  </div>
                )}
                {loc.hours && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3 shrink-0" />
                    <span>{loc.hours}</span>
                  </div>
                )}
                {loc.address && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="line-clamp-1">{loc.address}</span>
                  </div>
                )}
                <div className="flex gap-2 pt-2" onClick={(e) => e.stopPropagation()}>
                  <Button size="sm" variant="outline" className="text-xs h-7 gap-1" asChild>
                    <a href={googleMapsUrl(loc)} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3 w-3" />
                      View on Google Maps
                    </a>
                  </Button>
                  <Button size="sm" className="text-xs h-7 gap-1" asChild>
                    <a href={directionsUrl(loc)} target="_blank" rel="noopener noreferrer">
                      <Navigation className="h-3 w-3" />
                      Directions
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
