export type WalletType = "cash" | "bank" | "qris" | "other";
export type CategoryType = "income" | "expense";
export type TransactionType = "income" | "expense" | "transfer";
export type SavingsStatus = "active" | "completed";
export type DebtType = "debt" | "receivable";
export type DebtStatus = "unpaid" | "partial" | "paid";

export interface Profile {
  id: string;
  full_name: string | null;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  name: string;
  type: WalletType;
  balance: number;
  icon: string;
  color: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  is_default: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  wallet_id: string;
  to_wallet_id: string | null;
  category_id: string | null;
  note: string | null;
  transaction_date: string;
  created_at: string;
  updated_at: string;
  wallet?: Pick<Wallet, "id" | "name" | "type" | "color" | "icon"> | null;
  to_wallet?: Pick<Wallet, "id" | "name" | "type" | "color" | "icon"> | null;
  category?: Pick<Category, "id" | "name" | "type" | "color" | "icon"> | null;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  amount_limit: number;
  month: number;
  year: number;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, "id" | "name" | "color" | "icon"> | null;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  icon: string;
  color: string;
  status: SavingsStatus;
  created_at: string;
  updated_at: string;
}

export interface SavingsContribution {
  id: string;
  user_id: string;
  goal_id: string;
  wallet_id: string | null;
  amount: number;
  note: string | null;
  contributed_at: string;
  created_at: string;
  wallet?: Pick<Wallet, "id" | "name" | "type"> | null;
}

export interface Debt {
  id: string;
  user_id: string;
  type: DebtType;
  person_name: string;
  total_amount: number;
  remaining_amount: number;
  due_date: string | null;
  status: DebtStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
}

export interface DebtPayment {
  id: string;
  user_id: string;
  debt_id: string;
  wallet_id: string | null;
  amount: number;
  paid_at: string;
  note: string | null;
  created_at: string;
  wallet?: Pick<Wallet, "id" | "name" | "type"> | null;
}
