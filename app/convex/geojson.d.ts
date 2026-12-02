// Fisierele .geojson se importa ca JSON (vezi importData.ts).
declare module "*.geojson" {
  const value: unknown;
  export default value;
}
