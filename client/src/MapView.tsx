import { useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';
import type { LatLngExpression } from 'leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type MapCoordinates = [longitude: number, latitude: number];

export type MapIssue = {
 id: string;
 title: string;
 location: string;
 priority: string;
 status: string;
 coordinates?: MapCoordinates;
};

type Props = {
 issues?: MapIssue[];
 variant: 'compact' | 'full' | 'picker';
 selectedCoordinates?: MapCoordinates | null;
 onPick?: (coordinates: MapCoordinates) => void;
 onSelect?: (issueId: string) => void;
};

const LAHORE_CENTER: LatLngExpression = [31.5204, 74.3587];
const tileAttribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function MapClickHandler({ onPick }: { onPick?: Props['onPick'] }) {
 useMapEvents({ click: event => onPick?.([event.latlng.lng, event.latlng.lat]) });
 return null;
}

function SelectedPoint({ coordinates }: { coordinates: MapCoordinates }) {
 return <Marker position={[coordinates[1], coordinates[0]]}/>;
}

export default function MapView({ issues = [], variant, selectedCoordinates, onPick, onSelect }: Props) {
 const issueMarkers = useMemo(() => issues.filter(issue => issue.coordinates), [issues]);
 const center: LatLngExpression = selectedCoordinates
  ? [selectedCoordinates[1], selectedCoordinates[0]]
  : LAHORE_CENTER;
 const zoom = selectedCoordinates ? 15 : variant === 'full' ? 12 : 11;

 return <MapContainer className={`leaflet-map ${variant}`} center={center} zoom={zoom} scrollWheelZoom={variant !== 'picker'}>
  <TileLayer attribution={tileAttribution} url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"/>
  <MapClickHandler onPick={onPick}/>
  {issueMarkers.map(issue => <Marker
   key={issue.id}
   position={[issue.coordinates![1], issue.coordinates![0]]}
   icon={L.divIcon({
    className: 'complaint-marker-icon',
    html: `<span class="complaint-marker ${issue.status === 'Resolved' ? 'resolved' : issue.priority === 'Critical' ? 'critical' : 'active'}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9]
   })}
  >
   <Popup><div className="map-popup"><b>{issue.title}</b><span>{issue.location}</span><small>{issue.status} · {issue.priority}</small>{onSelect&&<button type="button" onClick={()=>onSelect(issue.id)}>View complaint</button>}</div></Popup>
  </Marker>)}
  {selectedCoordinates&&<SelectedPoint coordinates={selectedCoordinates}/>}
 </MapContainer>;
}
