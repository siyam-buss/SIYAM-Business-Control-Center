export interface ScopeState {
  organizationId: string;
  businessId: string;
  branchId: string;
  warehouseId: string;
}

export type ActiveTab =
  | 'overview'
  | 'hierarchy'
  | 'accounts'
  | 'approvals'
  | 'audit'
  | 'security';
