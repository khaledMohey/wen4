export type PaymentType = "cash" | "credit" | "partial";
export type CostType = "rent" | "maintenance" | "monthly_expense";

export interface Vehicle {
  id: number;
  name: string;
  plate_number: string;
  model: string | null;
  notes: string | null;
  created_at: string;
}

export interface Company {
  id: number;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
}

export interface Trip {
  id: number;
  vehicle_id: number;
  company_id: number | null;
  client_name: string | null;
  destination: string;
  amount: number;
  payment_type: PaymentType;
  paid_amount: number;
  trip_date: string;
  trip_time: string;
  notes: string | null;
  created_at: string;
  company_name?: string;
  vehicle_name?: string;
}

export interface VehicleExpense {
  id: number;
  vehicle_id: number;
  category: string;
  amount: number;
  description: string | null;
  expense_date: string;
  expense_time: string;
  created_at: string;
}

export interface MonthlyCost {
  id: number;
  vehicle_id: number;
  cost_type: CostType;
  amount: number;
  description: string | null;
  cost_date: string;
  created_at: string;
  vehicle_name?: string;
}

export interface MaintenanceSchedule {
  id: number;
  vehicle_id: number;
  scheduled_date: string;
  description: string | null;
  is_completed: number;
  completed_date: string | null;
  created_at: string;
  vehicle_name?: string;
}

export interface CompanyPayment {
  id: number;
  company_id: number;
  trip_id: number | null;
  amount: number;
  payment_date: string;
  notes: string | null;
  created_at: string;
}

export interface Employee {
  id: number;
  name: string;
  phone: string | null;
  salary: number;
  start_date: string;
  is_frozen: number;
  notes: string | null;
  created_at: string;
}

export interface EmployeeFreezePeriod {
  id: number;
  employee_id: number;
  frozen_from: string;
  frozen_until: string | null;
}

export interface EmployeeDeduction {
  id: number;
  employee_id: number;
  amount: number;
  reason: string | null;
  deduction_date: string;
  month: number;
  year: number;
  created_at: string;
}

export interface ProfitSummary {
  revenue: number;
  dailyExpenses: number;
  monthlyExpenses: number;
  totalExpenses: number;
  profit: number;
}
