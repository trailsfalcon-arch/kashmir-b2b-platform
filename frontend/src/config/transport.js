// Human labels for transport enums, so no screen shows raw snake_case.
import { Car, Van, Bus, Jeep, AirplaneTakeoff, ArrowsLeftRight, ArrowRight, Sun, CalendarDots } from '@phosphor-icons/react';

export const VEHICLE_TYPES = [
  { value: 'hatchback',       label: 'Hatchback',       seats: '4',     icon: Car },
  { value: 'sedan',           label: 'Sedan',           seats: '4',     icon: Car },
  { value: 'suv',             label: 'SUV',             seats: '6 to 7', icon: Jeep },
  { value: 'tempo_traveller', label: 'Tempo Traveller', seats: '12 to 17', icon: Van },
  { value: 'minibus',         label: 'Minibus',         seats: '20 to 26', icon: Bus },
  { value: 'bus',             label: 'Coach',           seats: '35+',   icon: Bus },
];

export const TRIP_TYPES = [
  { value: 'one_way',          label: 'One way',            icon: ArrowRight },
  { value: 'round_trip',       label: 'Round trip',         icon: ArrowsLeftRight },
  { value: 'airport_transfer', label: 'Airport transfer',   icon: AirplaneTakeoff },
  { value: 'full_day_local',   label: 'Full day, local',    icon: Sun },
  { value: 'multi_day',        label: 'Multi-day tour',     icon: CalendarDots },
];

export const AVAILABILITY = [
  { value: 'available', label: 'Available' },
  { value: 'on_trip',   label: 'On trip' },
  { value: 'off_duty',  label: 'Off duty' },
];

export const TRANSPORT_HUBS = [
  'Srinagar', 'Srinagar Airport', 'Gulmarg', 'Pahalgam', 'Sonmarg',
  'Doodhpathri', 'Yusmarg', 'Jammu', 'Katra', 'Leh',
];

export const vehicleLabel = (v) => VEHICLE_TYPES.find((t) => t.value === v)?.label || v;
export const vehicleIcon  = (v) => VEHICLE_TYPES.find((t) => t.value === v)?.icon || Car;
export const tripLabel    = (v) => TRIP_TYPES.find((t) => t.value === v)?.label || v;
export const tripIcon     = (v) => TRIP_TYPES.find((t) => t.value === v)?.icon || ArrowRight;
