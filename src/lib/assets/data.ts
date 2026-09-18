import "server-only";

export const assetTypes = ["Dominio", "Hosting", "Servidor", "Aplicación"] as const;
export type AssetType = (typeof assetTypes)[number];

export type AssetStatus = "Operativo" | "Revisar" | "Pendiente";

export type Asset = {
  id: string;
  name: string;
  type: AssetType;
  provider: string;
  environment: string;
  status: AssetStatus;
  lastVerified: string;
};

export const demoAssets: Asset[] = [
  {
    id: "asset-demo-001",
    name: "ejemplo-agencia.test",
    type: "Dominio",
    provider: "Proveedor pendiente",
    environment: "Producción",
    status: "Revisar",
    lastVerified: "Sin verificar",
  },
  {
    id: "asset-demo-002",
    name: "Hosting de demostración",
    type: "Hosting",
    provider: "Proveedor pendiente",
    environment: "Producción",
    status: "Pendiente",
    lastVerified: "Sin verificar",
  },
  {
    id: "asset-demo-003",
    name: "Servidor de demostración",
    type: "Servidor",
    provider: "Proveedor pendiente",
    environment: "Pendiente",
    status: "Pendiente",
    lastVerified: "Sin verificar",
  },
  {
    id: "asset-demo-004",
    name: "Aplicación HERO CONTROL",
    type: "Aplicación",
    provider: "Local",
    environment: "Desarrollo",
    status: "Operativo",
    lastVerified: "2026-09-17",
  },
];

export function getAssetSummary() {
  return {
    total: demoAssets.length,
    operational: demoAssets.filter((asset) => asset.status === "Operativo").length,
    needsReview: demoAssets.filter((asset) => asset.status === "Revisar").length,
    pending: demoAssets.filter((asset) => asset.status === "Pendiente").length,
  };
}
