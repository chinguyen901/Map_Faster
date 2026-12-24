"use client";
import { useState, useEffect, createContext, useContext, useCallback } from "react";
import BottomNav from "./BottomNav";
import Buddy from "./Buddy";
import TransactionModal from "./TransactionModal";
import { BALANCE_CATEGORY, Transaction, TransactionType } from "@/types";
import { fetchTransactions, createTransaction, updateTransaction, deleteTransactionById } from "@/lib/api";
import { calcBalance } from "@/lib/calculations";
import { getTodayISO } from "@/lib/formatters";

type TransactionInput = { type: TransactionType; category: string; amount: number; note: string; date: string };

interface TxContextType {
  transactions: Transaction[];
  loading: boolean;
  loadError: boolean;
  deleteById: (id: string) => void;
  openEditModal: (tx: Transaction) => void;
  recordTransaction: (data: TransactionInput) => Promise<Transaction | null>;
  setBalance: (amount: number) => Promise<boolean>;
}

export const TxContext = createContext<TxContextType>({
  transactions: [],
  loading: true,
  loadError: false,
  deleteById: () => {},
  openEditModal: () => {},
  recordTransaction: async () => null,
  setBalance: async () => false,
});
export const useTx = () => useContext(TxContext);

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    fetchTransactions()
      .then((data) => {
        if (data) setTransactions(data);
        else setLoadError(true);
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, []);

  const openAddModal = useCallback(() => {
    setEditingTransaction(null);
    setModalOpen(true);
  }, []);

  const openEditModal = useCallback((tx: Transaction) => {
    setEditingTransaction(tx);
    setModalOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setModalOpen(false);
    setEditingTransaction(null);
  }, []);

  const recordTransaction = useCallback(async (data: TransactionInput) => {
    const created = await createTransaction(data);
    if (created) setTransactions((prev) => [created, ...prev]);
    return created;
  }, []);

  const handleSave = useCallback(
    async (data: TransactionInput) => {
      if (!editingTransaction) {
        await recordTransaction(data);
        return;
      }
      const updated = await updateTransaction(editingTransaction.id, data);
      if (updated) setTransactions((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    },
    [editingTransaction, recordTransaction]
  );

  const deleteById = useCallback(async (id: string) => {
    const ok = await deleteTransactionById(id);
    if (ok) setTransactions((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // "Tiền đang có" is never stored on its own: it is the sum of all transactions. Typing a new
  // amount records the difference as an adjustment, so no schema change is needed.
  const setBalance = useCallback(
    async (amount: number) => {
      const diff = amount - calcBalance(transactions);
      if (diff === 0) return true;
      const created = await recordTransaction({
        type: diff > 0 ? "income" : "expense",
        category: BALANCE_CATEGORY,
        amount: Math.abs(diff),
        note: "",
        date: getTodayISO(),
      });
      return created !== null;
    },
    [transactions, recordTransaction]
  );

  return (
    <TxContext.Provider value={{ transactions, loading, loadError, deleteById, openEditModal, recordTransaction, setBalance }}>
      <div className="safe-bottom">{children}</div>
      <Buddy transactions={transactions} ready={!loading && !loadError} />
      <BottomNav onAddClick={openAddModal} />
      <TransactionModal
        open={modalOpen}
        onClose={handleClose}
        onSave={handleSave}
        editingTransaction={editingTransaction}
      />
    </TxContext.Provider>
  );
}
