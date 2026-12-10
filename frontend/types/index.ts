// [ASSUMED] API contract types until confirmed by the backend team.

export type Role = "resident" | "school_admin" | "mosir_admin";

export type ReservationStatus = "pending" | "paid" | "expired" | "cancelled";

export type CodeStatus = "active" | "revoked" | "expired";

export type FacilityState = "free" | "booked" | "school_hours" | "closed";

export type FacilityType = "pool" | "orlik" | "gym";

export interface Facility {
  id: number;
  name: string;
  type: FacilityType;
  address: string;
  lat: number;
  lng: number;
  price_per_hour: number;
  status: FacilityState;
  school_name: string;
}

export interface AvailabilitySlot {
  start: string;
  end: string;
  state: FacilityState;
  reason?: string;
}

export interface FacilityAvailability {
  date: string;
  slots: AvailabilitySlot[];
}

export interface CreateReservationRequest {
  facility: number;
  start: string;
  end: string;
}

export interface Reservation {
  id: number;
  facility: number;
  start: string;
  end: string;
  status: ReservationStatus;
  expires_at: string;
  price: number;
}

export interface PayReservationResponse {
  status: "paid";
}

export interface Ticket {
  code: string;
  qr_payload: string;
  valid_from: string;
  valid_until: string;
  status: CodeStatus;
}

export interface LockOpenRequest {
  code: string;
}

export interface LockOpenResponse {
  result: "granted" | "denied";
  reason: string;
}

export interface ApiErrorResponse {
  detail: string;
}

// Person B domain types [ASSUMED]
export interface User {
  id: number;
  username: string;
  role: Role;
  school_id: number | null;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  user: User;
}

/** Reservation as seen by the MOSiR operator (GET /api/operator/reservations/). */
export interface OperatorReservation {
  id: number;
  facility: number;
  /** [ASSUMED] username of the resident who booked. */
  user: string;
  start: string;
  end: string;
  status: ReservationStatus;
  price: number;
}

export type AlertType = "wrong_attempts";

export interface SchoolBlock {
  id: number;
  facility: number;
  weekday: number;
  start_time: string;
  end_time: string;
}

export interface ClosedDate {
  id: number;
  facility: number;
  date: string;
  reason: string;
}

export interface Restrictions {
  min_age?: number;
  max_group_size?: number;
}

export interface AccessEvent {
  id: number;
  facility: number;
  code_entered: string;
  result: "granted" | "denied";
  reason: string;
  timestamp: string;
}

export interface Alert {
  id: number;
  facility: number;
  /** Known values in AlertType; kept open in case the backend adds more. */
  type: AlertType | (string & {});
  created_at: string;
  resolved: boolean;
}
