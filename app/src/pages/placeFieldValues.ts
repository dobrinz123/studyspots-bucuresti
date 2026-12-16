import type { Place, PlaceType } from "../placeMeta";

export type PlaceFieldValues = {
  name: string;
  type: PlaceType;
  address: string;
  description: string;
  openingHours: string;
  website: string;
};

export const emptyFields: PlaceFieldValues = { name: "", type: "cafe", address: "", description: "", openingHours: "", website: "" };

export const fieldsOf = (p: Place): PlaceFieldValues => ({
  name: p.name,
  type: p.type,
  address: p.address,
  description: p.description ?? "",
  openingHours: p.openingHours ?? "",
  website: p.website ?? "",
});
