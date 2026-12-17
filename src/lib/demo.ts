/**
 * Données de démonstration du lot 1, pour voir les écrans de la maquette sur le téléphone.
 * Elles seront remplacées par les vraies données Supabase au lot 3.
 */
export type DemoMeetup = {
  id: string;
  title: string;
  placeName: string;
  arriveAt: Date;
  departAt: Date | null;
  tripLabel: string | null;
  people: { id: string; name: string }[];
  going: number;
  pending: number;
};

const at = (days: number, hours: number, minutes: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d;
};

export const demoMeetups: DemoMeetup[] = [
  {
    id: 'demo-1',
    title: 'Anniv de Karim',
    placeName: 'Le Perchoir, Paris 11e',
    arriveAt: at(0, 23, 30),
    departAt: at(0, 22, 52),
    tripLabel: '38 min en métro',
    people: [
      { id: 'l', name: 'Léa' },
      { id: 't', name: 'Tom' },
      { id: 'i', name: 'Inès' },
      { id: 'k', name: 'Karim' },
    ],
    going: 4,
    pending: 1,
  },
  {
    id: 'demo-2',
    title: 'Foot du jeudi',
    placeName: "Urban Soccer, Porte d'Ivry",
    arriveAt: at(8, 19, 0),
    departAt: null,
    tripLabel: null,
    people: [],
    going: 6,
    pending: 2,
  },
];
