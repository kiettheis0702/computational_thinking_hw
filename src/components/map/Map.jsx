import React, { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Popup,
  useMapEvents,
} from "react-leaflet";
import CustomMarker from "./CustomMarker";
import Route from "./Route";

const DEFAULT_CENTER = [51.505, -0.09];

function Map() {
  function LocationMarker() {
    const [position, setPosition] = useState(null);

    const map = useMapEvents({
      click(e) {
        setPosition(e.latlng);
        map.flyTo(e.latlng, map.getZoom());
      },
    });

    if (!position) return null;

    return (
      <CustomMarker position={position}>
        <Popup>You clicked here</Popup>
      </CustomMarker>
    );
  }

  // 2 điểm mẫu để vẽ route
  const source = [51.505, -0.09];
  const destination = [51.515, -0.1];

  return (
    <MapContainer center={DEFAULT_CENTER} zoom={13} scrollWheelZoom={false}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <LocationMarker />
      <Route source={source} destination={destination} />
    </MapContainer>
  );
}

export default Map;
