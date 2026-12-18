import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Branch } from '../lib/types';

const pin = (active: boolean) => L.divIcon({
  className: '',
  html: `<div style="transform:translate(-50%,-100%);width:34px;height:44px">
    <svg viewBox="0 0 34 44" width="34" height="44"><path d="M17 0C7.6 0 0 7.6 0 17c0 12 17 27 17 27s17-15 17-27C34 7.6 26.4 0 17 0z" fill="${active ? '#FFD000' : '#D71920'}" stroke="#fff" stroke-width="2"/>
    <circle cx="17" cy="17" r="6" fill="${active ? '#D71920' : '#FFD000'}"/></svg></div>`,
  iconSize: [0, 0],
});

function Fit({ branches, focus }: { branches: Branch[]; focus?: Branch | null }) {
  const map = useMap();
  useEffect(() => {
    const pts = branches.filter((b) => b.latitude != null).map((b) => [b.latitude!, b.longitude!] as [number, number]);
    if (focus?.latitude != null) map.flyTo([focus.latitude, focus.longitude!], 13, { duration: 0.8 });
    else if (pts.length) map.fitBounds(pts, { padding: [40, 40], maxZoom: 12 });
  }, [branches, focus, map]);
  return null;
}

export default function BranchMap({ branches, focus, onSelect }: { branches: Branch[]; focus?: Branch | null; onSelect: (b: Branch) => void }) {
  return (
    <MapContainer center={[10.8, 78.8]} zoom={7} scrollWheelZoom={false} className="h-full w-full">
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Fit branches={branches} focus={focus} />
      {branches.filter((b) => b.latitude != null).map((b) => (
        <Marker key={b.id} position={[b.latitude!, b.longitude!]} icon={pin(focus?.id === b.id)} eventHandlers={{ click: () => onSelect(b) }}>
          <Popup><b>{b.name}</b><br />{b.address}<br />{b.phone}</Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
