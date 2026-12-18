/** Data behind the customer profile (side panel and /account page). */

export type CustomerOrder = {
  id: string;
  number: number;
  reference: string;
  status: "PENDING" | "CONFIRMED" | "FULFILLED" | "CANCELLED";
  total: number;
  createdAt: string;
  items: Array<{ id: string; title: string; quantity: number; total: number }>;
};

export type CustomerPet = {
  id: string;
  name: string;
  breed: string | null;
  gender: "MALE" | "FEMALE" | null;
  /** yyyy-mm-dd */
  birthday: string | null;
  weightKg: number | null;
  notes: string | null;
  /** Photo URL; null = default cat tile. */
  image: string | null;
};

export type ProfileUser = {
  name: string | null;
  email: string;
  phone: string | null;
  image: string | null;
  isStaff: boolean;
  verified: boolean;
  memberSince: string;
};

export type AccountProfile = {
  user: ProfileUser;
  orders: CustomerOrder[];
  pets: CustomerPet[];
};
