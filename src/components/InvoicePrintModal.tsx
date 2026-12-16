import React from 'react';
import { X, Printer, CheckCircle } from 'lucide-react';
import type { Invoice } from '../services/api';
import { UnivLabsMark } from './UnivLabsMark';

interface InvoicePrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
  onRecordPayment?: (invoice: Invoice) => void;
  onApprove?: (invoice: Invoice) => void;
}

const COMPANY = {
  name: 'UnivLabs Technologies Private Limited',
  address: 'Plot No. 42, Sector 4, IMT Manesar, Gurugram, Haryana 122052, India',
  registration: 'GSTIN 06AABCU9876Q1ZT · PAN AABCU9876Q · CIN U33110DL2015PTC284910',
  contact: 'accounts@univlabs.in · www.univlabs.in',
  bank: 'HDFC Bank Ltd, Green Park, New Delhi · A/c 50200028194821 (current) · IFSC HDFC0000240',
};

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const SIZES: [number, string][] = [[10_000_000, 'Crore'], [100_000, 'Lakh'], [1_000, 'Thousand'], [100, 'Hundred']];

function whole(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim();
  const [size, name] = SIZES.find(([s]) => n >= s) as [number, string];
  return `${whole(Math.floor(n / size))} ${name} ${whole(n % size)}`.trim();
}

function inWords(amount: number): string {
  const total = Math.round((Number(amount) || 0) * 100);
  const rupees = Math.floor(total / 100);
  const paise = total % 100;
  return `Rupees ${whole(rupees) || 'Zero'}${paise ? ` and ${whole(paise)} Paise` : ''} Only`;
}

const INR = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });
const money = (n: number): string => INR.format(n || 0);

function formatDay(value: string | null | undefined): string {
  const t = value ? new Date(value) : null;
  return t && !Number.isNaN(t.getTime())
    ? t.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';
}

function monthName(label: string): string {
  const t = new Date(`${label}-01T00:00:00Z`);
  return Number.isNaN(t.getTime())
    ? label
    : t.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  isOpen,
  onClose,
  invoice,
  onRecordPayment,
  onApprove,
}) => {
  if (!isOpen || !invoice) return null;

  const isZeroAmount = Number(invoice.totalPayable ?? 0) <= 0 || Boolean(invoice.noPaymentRequired);
  const isAdvance = invoice.kind === 'ADVANCE' || (invoice.invoiceNumber || '').startsWith('ADV-');
  const canApprove = (invoice.status === 'PENDING_APPROVAL' || invoice.status === 'DRAFT') && Boolean(onApprove);
  const canRecordPay =
    !['PAID', 'CANCELLED', 'DRAFT', 'PENDING_APPROVAL'].includes(invoice.status) &&
    Number(invoice.balanceDue ?? 0) > 0 &&
    !isZeroAmount &&
    Boolean(onRecordPayment);

  const minutesUsed = Number(invoice.totalMinutesUsed ?? (invoice as any).total_minutes ?? 0);
  const durationSec = Number(invoice.totalDurationSec ?? (invoice as any).total_duration_sec ?? 0);
  const formatUsageTime = (mins: number, sec: number): string => {
    if (sec > 0) {
      const m = Math.floor(sec / 60);
      const s = Math.round(sec % 60);
      return s > 0 ? `${m}m ${s}s (${mins.toLocaleString('en-IN')} mins)` : `${m}m (${mins.toLocaleString('en-IN')} mins)`;
    }
    return `${mins.toLocaleString('en-IN')} minutes`;
  };
  const surgeriesCount = Number(invoice.surgeriesCount ?? (invoice as any).surgeries_count ?? 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-4xl bg-zinc-950 border border-white/20 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Action Header (Excluded in print) */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 bg-zinc-900/90 no-print">
          <div className="flex items-center gap-3">
            <UnivLabsMark className="w-8 h-8" />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Tax invoice</h3>
                <span className="text-xs text-gray-400 font-mono">({invoice.invoiceNumber})</span>
              </div>
              <p className="text-xs text-gray-400">HSN/SAC: {invoice.hsnSacCode || '997312'} · {invoice.status}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canApprove && onApprove && (
              <button
                onClick={() => onApprove(invoice)}
                className="px-3.5 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-semibold shadow-lg shadow-green-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Approve Invoice
              </button>
            )}

            {canRecordPay && onRecordPayment && (
              <button
                onClick={() => onRecordPayment(invoice)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Record Payment
              </button>
            )}

            <button
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-lg shadow-blue-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Paper matching Intralink InvoicePaper */}
        <div className="flex-1 overflow-y-auto bg-white p-4 sm:p-8">
          <div id="printable-invoice" className="ppm-paper">
            <header>
              <div>
                <h1>{COMPANY.name}</h1>
                <p>{COMPANY.address}</p>
                <p>{COMPANY.registration}</p>
                <p>{COMPANY.contact}</p>
              </div>
              <div className="is-right">
                <h2>Tax invoice</h2>
                <p><strong>{invoice.invoiceNumber}</strong></p>
                <p>Date: {formatDay(invoice.issueDate)}</p>
                <p>Due: {isZeroAmount ? 'Nothing to pay' : formatDay(invoice.dueDate)}</p>
              </div>
            </header>

            <div className="is-parties">
              <div>
                <p>Billed to</p>
                <strong>{invoice.customerName}</strong>
                {invoice.customerAddress && <p>{invoice.customerAddress}</p>}
                {invoice.customerGstin && <p>GSTIN: {invoice.customerGstin}</p>}
              </div>
              <div>
                <p>For</p>
                <strong>{isAdvance ? 'Advance' : monthName(invoice.billingMonth)}</strong>
                <p>Tower {invoice.towerId}{invoice.towerModel ? `, ${invoice.towerModel}` : ''}</p>
                {!isAdvance && (
                  <p>
                    {formatUsageTime(minutesUsed, durationSec)}, {surgeriesCount}{' '}
                    {surgeriesCount === 1 ? 'surgery' : 'surgeries'}
                  </p>
                )}
              </div>
            </div>

            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>HSN / SAC</th>
                  <th className="is-right">Quantity</th>
                  <th className="is-right">Rate</th>
                  <th className="is-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.lineItems.map((l) => (
                  <tr key={l.id || l.description}>
                    <td>{l.description}</td>
                    <td>{l.hsnSac || '997312'}</td>
                    <td className="is-right">{Number(l.quantity || 0).toLocaleString('en-IN')}</td>
                    <td className="is-right">{money(l.unitRate)}</td>
                    <td className="is-right">{money(l.taxableAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="is-totals">
              <span>Subtotal</span><span className="is-right">{money(invoice.subtotal)}</span>
              <span>GST 18%</span><span className="is-right">{money(invoice.totalTax)}</span>
              <b>Total</b><b className="is-right">{money(invoice.totalPayable)}</b>
              {invoice.amountPaid > 0 && <><span>Paid</span><span className="is-right">{money(invoice.amountPaid)}</span></>}
              {invoice.amountPaid > 0 && <><b>Due</b><b className="is-right">{money(invoice.balanceDue)}</b></>}
            </div>

            <p>{inWords(invoice.totalPayable)}</p>
            {invoice.balanceDue > 0 && <p>Pay to: {COMPANY.bank}</p>}

            <footer>
              Computer-generated invoice.
              {invoice.sha256Seal && <> Seal (SHA-256): {invoice.sha256Seal}</>}
            </footer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InvoicePrintModal;
