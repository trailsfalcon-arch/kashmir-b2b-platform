/** Vehicle classes used across Kashmir tourism transport. */
export enum VehicleType {
  HATCHBACK = 'hatchback',
  SEDAN = 'sedan',
  SUV = 'suv',              // Innova, Xylo, Scorpio
  TEMPO_TRAVELLER = 'tempo_traveller',
  MINIBUS = 'minibus',
  BUS = 'bus',
}

/** What the published route rate covers. */
export enum TripType {
  ONE_WAY = 'one_way',
  ROUND_TRIP = 'round_trip',
  AIRPORT_TRANSFER = 'airport_transfer',
  FULL_DAY_LOCAL = 'full_day_local',   // at disposal within one town
  MULTI_DAY = 'multi_day',
}

/**
 * Driver-set availability. Deliberately manual: a toggle a driver sets once a
 * day works on any phone, where live GPS depends on them keeping an app open.
 */
export enum VehicleAvailability {
  AVAILABLE = 'available',
  ON_TRIP = 'on_trip',
  OFF_DUTY = 'off_duty',
}

export enum TransportBookingStatus {
  REQUESTED = 'requested',   // agent asked, transporter has not answered
  ACCEPTED = 'accepted',     // transporter committed a vehicle
  DECLINED = 'declined',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
  NO_SHOW = 'no_show',
}
