export type CostCenter = {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
};

export type CostCenterAdminRow = CostCenter & {
  sortOrder: number;
  taskCount: number;
  createdAt: string;
  updatedAt: string;
};

export function formatCostCenter(costCenter: { code: string; name: string }) {
  return `${costCenter.code} - ${costCenter.name}`;
}
