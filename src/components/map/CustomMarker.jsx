import React from "react";
import L from "leaflet";
import { Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import MarkerUrl from "../../assets/mapMarker.svg";

function CustomMarker({ position, children }) {
  const customIcon = L.icon({
    iconUrl: MarkerUrl,
    iconSize: [50, 50],
    iconAnchor: [25, 50],
  });

  return (
    <Marker position={position} icon={customIcon}>
      {children}
    </Marker>
  );
}

export default CustomMarker;
