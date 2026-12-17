import type { MapStyleElement } from 'react-native-maps';

/** Style sombre de Google Maps (Android), accordé au fond #141113 de la maquette. */
export const darkMapStyle: MapStyleElement[] = [
  { elementType: 'geometry', stylers: [{ color: '#1d191b' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#b7acaf' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#141113' }] },
  { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#241f21' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#1f2a22' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#332c2f' }] },
  { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#1d191b' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#4a3a3f' }] },
  { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#2a2326' }] },
  { featureType: 'transit.station', elementType: 'labels.icon', stylers: [{ saturation: -60 }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f1a24' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#3a3235' }] },
];
