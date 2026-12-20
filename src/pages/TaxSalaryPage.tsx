import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  db,
  formatCurrency,
  formatDateTime,
  generateDocId,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { AdminLockBanner, EmptyState } from '../components/EmptyState';
import type { PlayerAccount, TaxSalaryRecord } from '../types';

const ENTRY_LABELS: Record<TaxSalaryRecord['entryType'], string> = {
  salary: 'Nhận lương',
  tax: 'Đóng thuế',
  bonus: 'Thưởng thêm',
  fine: 'Phạt / Khấu trừ',
};

export function TaxSalaryPage() {
  const { isAdmin } = useAuth();
  const [records, setRecords] = useState<TaxSalaryRecord[]>([]);
  const [accounts, setAccounts] = useState<PlayerAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const [playerUsernameKey, setPlayerUsernameKey] = useState('');
  const [ocName, setOcName] = useState('');
  const [entryType, setEntryType] = useState<TaxSalaryRecord['entryType']>('salary');
  const [currencyType, setCurrencyType] = useState<'balance' | 'points'>('balance');
  const [grossAmount, setGrossAmount] = useState('');
  const [taxRate, setTaxRate] = useState('10');
  const [period, setPeriod] = useState('Tháng 12/2026');
  const [note, setNote] = useState('');
  const [applyToAccount, setApplyToAccount] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!isAdmin) return;
    const q = query(
      collection(db, 'taxSalaryRecords'),
      orderBy('createdAt', 'desc'),
      limit(120),
    );
    const unsub1 = onSnapshot(
      q,
      (snap) => {
        setRecords(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TaxSalaryRecord, 'id'>),
          })),
        );
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'taxSalaryRecords');
      },
    );
    const unsub2 = onSnapshot(
      query(collection(db, 'playerAccounts'), limit(150)),
      (snap) => {
        setAccounts(snap.docs.map((d) => d.data() as PlayerAccount));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'playerAccounts'),
    );
    return () => {
      unsub1();
      unsub2();
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <AdminLockBanner
        title="Trang Thuế & Nhận lương chỉ dành cho Quản trị viên"
        description="Toàn bộ sổ sách thuế, lương, thưởng và khấu trừ được bảo mật hoàn toàn và chỉ truy cập được bằng Gmail quản trị đã xác thực."
      />
    );
  }

  const gross = Number(grossAmount) || 0;
  const rate = Math.max(0, Math.min(100, Number(taxRate) || 0));
  const netAmount =
    entryType === 'salary' || entryType === 'bonus'
      ? Math.round(gross * (1 - rate / 100))
      : Math.round(gross);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerUsernameKey || gross <= 0) return;
    setSaving(true);
    setFeedback('');
    const id = generateDocId('tax');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'taxSalaryRecords', id), {
        playerUsernameKey,
        ocName: ocName.trim().slice(0, 150) || playerUsernameKey,
        entryType,
        currencyType,
        grossAmount: gross,
        taxRate: entryType === 'salary' || entryType === 'bonus' ? rate : 0,
        netAmount,
        period: period.trim().slice(0, 60),
        note: note.trim().slice(0, 600),
        appliedToAccount: applyToAccount,
        createdAt: serverTimestamp(),
      });

      if (applyToAccount) {
        const delta =
          entryType === 'salary' || entryType === 'bonus' ? netAmount : -netAmount;
        batch.update(doc(db, 'playerAccounts', playerUsernameKey), {
          [currencyType]: increment(delta),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setGrossAmount('');
      setNote('');
      setFeedback('Đã ghi nhận sổ Thuế & Nhận lương.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `taxSalaryRecords/${id}`);
    } finally {
      setSaving(false);
    }
  };

  const removeRecord = async (rec: TaxSalaryRecord) => {
    try {
      await deleteDoc(doc(db, 'taxSalaryRecords', rec.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `taxSalaryRecords/${rec.id}`);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#E5E0D8] pb-6">
        <p className="text-xs font-medium text-[#7C2332] mb-2">
          Quyền hạn độc quyền · Quản trị viên
        </p>
        <h1 className="font-display text-3xl font-semibold text-[#181615]">
          Thuế & Nhận lương
        </h1>
        <p className="text-sm text-[#66605A] mt-1.5">
          Ghi nhận kỳ nhận lương, khấu trừ thuế, thưởng hoặc phạt và tuỳ chọn cộng/trừ trực tiếp vào tài khoản người chơi.
        </p>
      </div>

      {feedback && (
        <div className="px-4 py-3 bg-white border border-[#E5E0D8] text-sm text-[#181615]">
          {feedback}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white border border-[#E5E0D8] p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#181615]">
          Lập chứng từ mới
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Tài khoản người chơi
            </label>
            <select
              required
              value={playerUsernameKey}
              onChange={(e) => setPlayerUsernameKey(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            >
              <option value="">-- Chọn tài khoản --</option>
              {accounts.map((acc) => (
                <option key={acc.usernameKey} value={acc.usernameKey}>
                  {acc.displayUsername} ({formatCurrency(acc.balance)} đ /{' '}
                  {formatCurrency(acc.points)} điểm)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Tên OC / Doanh nghiệp
            </label>
            <input
              type="text"
              required
              value={ocName}
              onChange={(e) => setOcName(e.target.value)}
              placeholder="Tên hiển thị trong sổ"
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Kỳ quyết toán
            </label>
            <input
              type="text"
              required
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Loại giao dịch
            </label>
            <select
              value={entryType}
              onChange={(e) =>
                setEntryType(e.target.value as TaxSalaryRecord['entryType'])
              }
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            >
              {Object.entries(ENTRY_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Đơn vị
            </label>
            <select
              value={currencyType}
              onChange={(e) => setCurrencyType(e.target.value as 'balance' | 'points')}
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] bg-white focus:outline-none focus:border-[#7C2332]"
            >
              <option value="balance">Tiền (đ)</option>
              <option value="points">Điểm hoạt động</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Số tiền / Điểm gốc
            </label>
            <input
              type="number"
              required
              min={1}
              value={grossAmount}
              onChange={(e) => setGrossAmount(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          {(entryType === 'salary' || entryType === 'bonus') && (
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1.5">
                Thuế suất khấu trừ (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
              />
            </div>
          )}
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#181615] mb-1.5">
              Ghi chú
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Diễn giải ngắn gọn..."
              className="w-full px-3 py-2 text-sm border border-[#E5E0D8] focus:outline-none focus:border-[#7C2332]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#E5E0D8]">
          <label className="inline-flex items-center gap-2 text-sm text-[#443F3A] cursor-pointer">
            <input
              type="checkbox"
              checked={applyToAccount}
              onChange={(e) => setApplyToAccount(e.target.checked)}
              className="accent-[#7C2332]"
            />
            Tự động cộng / trừ trực tiếp vào số dư tài khoản người chơi
          </label>
          <div className="flex items-center gap-4">
            <span className="font-mono tabular-nums text-sm text-[#181615]">
              Thực nhận/thu:{' '}
              <strong className="text-[#7C2332]">
                {formatCurrency(netAmount)} {currencyType === 'balance' ? 'đ' : 'điểm'}
              </strong>
            </span>
            <button
              type="submit"
              disabled={saving || accounts.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-medium bg-[#7C2332] text-white hover:bg-[#631B27] disabled:opacity-60 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Đang lưu...' : 'Ghi sổ'}
            </button>
          </div>
        </div>
      </form>

      {loading ? (
        <div className="h-32 bg-white border border-[#E5E0D8] animate-pulse" />
      ) : records.length === 0 ? (
        <EmptyState
          title="Chưa có chứng từ thuế / lương nào"
          description="Mọi giao dịch phát lương, đóng thuế, thưởng hoặc phạt sẽ được lưu trữ riêng tư tại đây."
        />
      ) : (
        <div className="bg-white border border-[#E5E0D8] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-[#E5E0D8] text-xs font-medium text-[#66605A] bg-[#F9F7F4]">
                <th className="py-3 px-4">Kỳ</th>
                <th className="py-3 px-4">Loại</th>
                <th className="py-3 px-4">OC / Tài khoản</th>
                <th className="py-3 px-4 text-right">Gốc</th>
                <th className="py-3 px-4 text-right">Thuế (%)</th>
                <th className="py-3 px-4 text-right">Thực tế</th>
                <th className="py-3 px-4">Ngày lập</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E0D8] text-sm">
              {records.map((rec) => (
                <tr key={rec.id} className="hover:bg-[#F9F7F4]/60">
                  <td className="py-3 px-4 text-xs text-[#443F3A]">{rec.period}</td>
                  <td className="py-3 px-4 text-xs font-medium text-[#181615]">
                    {ENTRY_LABELS[rec.entryType]}
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-sm text-[#181615]">{rec.ocName}</p>
                    <p className="text-[11px] font-mono text-[#66605A]">
                      {rec.playerUsernameKey}
                      {rec.note ? ` · ${rec.note}` : ''}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                    {formatCurrency(rec.grossAmount)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">
                    {rec.taxRate}%
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono tabular-nums text-xs font-semibold ${
                      rec.entryType === 'salary' || rec.entryType === 'bonus'
                        ? 'text-[#14532D]'
                        : 'text-[#7C2332]'
                    }`}
                  >
                    {rec.entryType === 'salary' || rec.entryType === 'bonus' ? '+' : '-'}
                    {formatCurrency(rec.netAmount)}{' '}
                    {rec.currencyType === 'balance' ? 'đ' : 'điểm'}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs text-[#66605A]">
                    {formatDateTime(rec.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => removeRecord(rec)}
                      className="p-1.5 text-[#66605A] hover:text-[#7C2332] cursor-pointer"
                      aria-label="Xoá chứng từ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
