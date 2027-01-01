import CountBadge from '@/shared/components/ui/CountBadge';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Truck,
  Building2,
  Phone,
  MapPin,
  FileText,
  Calendar,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Printer,
  Download,
  ReceiptIndianRupee as Receipt,
  IndianRupee,
  CreditCard,
  Check,
  X,
  RefreshCw,
  Eye,
  ShieldCheck,
  Package,
  Layers,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { kiranaSupplierService } from '../services/kiranaSupplierService';

// Format Indian Rupee currency
const formatINR = (val) => {
  const num = Number(val) || 0;
  return '₹' + num.toLocaleString('en-IN');
};

// Format Indian Mobile (+91 XXXXX XXXXX)
const formatMobile = (mobile) => {
  const clean = String(mobile || '').replace(/[^0-9]/g, '');
  if (clean.length === 10) {
    return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
  }
  return mobile || 'N/A';
};

// Suggested Standard Kirana Categories
const SUGGESTED_CATEGORIES = [
  'Grocery & Staples',
  'Oils, Ghee & Vanaspati',
  'Grains, Atta & Dals',
  'Spices, Masala & Seasonings',
  'Biscuits, Namkeen & Snacks',
  'Dairy & Bakery',
  'Beverages & Cold Drinks',
  'Personal Care & Soaps',
  'Cleaning & Household Goods',
  'Dry Fruits & Nuts',
  'Frozen & Instant Food',
  'Pooja Essentials',
  'General Wholesale Goods'
];

// Suggested Item Sizes / Packaging Options
const SUGGESTED_SIZES = [
  '1 kg packet',
  '5 kg bag',
  '10 kg bag',
  '25 kg sack',
  '50 kg sack',
  '500g pouch',
  '200g pouch',
  '100g pack',
  '1 L pouch',
  '1 L bottle',
  '5 L can',
  '15 kg tin',
  'Box (12 pcs)',
  'Box (24 pcs)',
  'Carton (50 pcs)',
  'Piece / Single'
];

export default function KiranaSupplierDetailsPage() {
  const { supplierId } = useParams();
  const navigate = useNavigate();
  const printRef = useRef(null);

  // Supplier & Financial State
  const [supplier, setSupplier] = useState(null);
  const [supplierPurchases, setSupplierPurchases] = useState([]);
  const [toastMessage, setToastMessage] = useState('');

  // ── SECTION 1: PURCHASE RECORD STATE ──
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [categories, setCategories] = useState([
    {
      id: `cat-${Date.now()}-1`,
      name: 'Grocery & Staples',
      items: [
        {
          id: `item-${Date.now()}-1`,
          name: '',
          size: '1 kg packet',
          price: '',
          quantity: ''
        }
      ]
    }
  ]);

  // Quick category input dropdown/modal
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // ── SECTION 2: PAYMENT SECTION STATE ──
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paidAmount, setPaidAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI'); // 'UPI' | 'CASH' | 'BANK_TRANSFER' | 'CHEQUE'
  const [paymentStatusType, setPaymentStatusType] = useState('UNPAID'); // 'PAID' | 'PARTIAL' | 'UNPAID'
  const [purchaseNotes, setPurchaseNotes] = useState('');
  const [formError, setFormError] = useState('');

  // ── GENERATED BILL PREVIEW STATE ──
  const [generatedBill, setGeneratedBill] = useState(null);
  const [isBillModalOpen, setIsBillModalOpen] = useState(false);

  // ── SECTION 3: OUTSTANDING SETTLEMENT MODAL STATE ──
  const [settlementModalOpen, setSettlementModalOpen] = useState(false);
  const [selectedBillToSettle, setSelectedBillToSettle] = useState(null);
  const [settlementDate, setSettlementDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [settlementMethod, setSettlementMethod] = useState('UPI');
  const [settlementAmount, setSettlementAmount] = useState('');

  // Load Supplier Data
  const refreshSupplierData = () => {
    if (!supplierId) return;
    const sup = kiranaSupplierService.getSupplierById(supplierId);
    if (!sup) {
      setSupplier(null);
      return;
    }
    setSupplier(sup);

    // Get purchases by this supplier
    const purchases = kiranaSupplierService.getPurchasesBySupplier(sup.id);
    setSupplierPurchases(purchases);
  };

  useEffect(() => {
    refreshSupplierData();

    const handleStorageChange = () => refreshSupplierData();
    window.addEventListener('kirana_suppliers_changed', handleStorageChange);
    window.addEventListener('kirana_purchases_changed', handleStorageChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('kirana_suppliers_changed', handleStorageChange);
      window.removeEventListener('kirana_purchases_changed', handleStorageChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [supplierId]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // ── CALCULATION OF MAIN COMPLETE TOTAL PRICE ──
  const mainCompleteTotalPrice = useMemo(() => {
    let grandTotal = 0;
    categories.forEach((cat) => {
      cat.items.forEach((item) => {
        const p = Number(item.price) || 0;
        const q = Number(item.quantity) || 0;
        grandTotal += p * q;
      });
    });
    return grandTotal;
  }, [categories]);

  const totalItemsCount = useMemo(() => {
    return categories.reduce((sum, cat) => sum + cat.items.length, 0);
  }, [categories]);

  // Remaining Price Calculation
  const numericPaid = Number(paidAmount) || 0;
  const remainingPrice = Math.max(0, mainCompleteTotalPrice - numericPaid);

  // Synchronize Payment Status when paid amount changes manually
  useEffect(() => {
    if (mainCompleteTotalPrice > 0) {
      if (numericPaid >= mainCompleteTotalPrice) {
        setPaymentStatusType('PAID');
      } else if (numericPaid > 0) {
        setPaymentStatusType('PARTIAL');
      } else {
        setPaymentStatusType('UNPAID');
      }
    }
  }, [numericPaid, mainCompleteTotalPrice]);

  // ── CATEGORY & ITEM HANDLERS ──

  // Add New Category
  const handleAddNewCategory = (catName) => {
    const trimmed = (catName || newCategoryName || '').trim();
    if (!trimmed) return;
    const newCat = {
      id: `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      items: [
        {
          id: `item-${Date.now()}-1`,
          name: '',
          size: '1 kg packet',
          price: '',
          quantity: ''
        }
      ]
    };
    setCategories((prev) => [...prev, newCat]);
    setNewCategoryName('');
    setIsAddingCategory(false);
    showToast(`Added Category: "${trimmed}"`);
  };

  // Remove Category
  const handleRemoveCategory = (catId) => {
    if (categories.length <= 1) {
      showToast('At least one category is required in the purchase record.');
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== catId));
  };

  // Update Category Name
  const handleUpdateCategoryName = (catId, newName) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, name: newName } : c))
    );
  };

  // Add Item to a Category
  const handleAddItemToCategory = (catId) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== catId) return cat;
        return {
          ...cat,
          items: [
            ...cat.items,
            {
              id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: '',
              size: '1 kg packet',
              price: '',
              quantity: ''
            }
          ]
        };
      })
    );
  };

  // Remove Item from a Category
  const handleRemoveItem = (catId, itemId) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== catId) return cat;
        if (cat.items.length <= 1) {
          return cat; // Keep at least one item line
        }
        return {
          ...cat,
          items: cat.items.filter((it) => it.id !== itemId)
        };
      })
    );
  };

  // Update Item Fields
  const handleUpdateItem = (catId, itemId, field, value) => {
    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== catId) return cat;
        return {
          ...cat,
          items: cat.items.map((it) => {
            if (it.id !== itemId) return it;
            return {
              ...it,
              [field]: value
            };
          })
        };
      })
    );
  };

  // ── QUICK PAYMENT STATUS BUTTONS ──
  // 1. Full Payment Completed
  const handleSetFullPayment = () => {
    if (mainCompleteTotalPrice <= 0) {
      setFormError('Please add at least one item with price and quantity first.');
      return;
    }
    setPaidAmount(String(mainCompleteTotalPrice));
    setPaymentStatusType('PAID');
    setFormError('');
    showToast(`Full payment marked: ₹${mainCompleteTotalPrice.toLocaleString('en-IN')}`);
  };

  // 2. Payment Not Clear / Due Pending
  const handleSetPaymentNotCleared = () => {
    if (mainCompleteTotalPrice <= 0) {
      setFormError('Please add at least one item with price and quantity first.');
      return;
    }
    setPaidAmount('0');
    setPaymentStatusType('UNPAID');
    setFormError('');
    showToast('Payment marked as Due Pending (Not Cleared)');
  };

  // ── CREATE BILL & SAVE TRANSACTION ──
  const handleCreateBill = (e) => {
    if (e) e.preventDefault();
    setFormError('');

    // Validation: At least one item with valid name, quantity > 0, price > 0
    let validItems = [];
    let hasInvalid = false;

    categories.forEach((cat) => {
      cat.items.forEach((it) => {
        const pName = (it.name || '').trim();
        const pPrice = Number(it.price) || 0;
        const pQty = Number(it.quantity) || 0;

        if (pName || pPrice > 0 || pQty > 0) {
          if (!pName) {
            hasInvalid = true;
          } else if (pPrice <= 0 || pQty <= 0) {
            hasInvalid = true;
          } else {
            validItems.push({
              id: it.id,
              category: cat.name || 'General',
              productName: pName,
              itemSize: it.size || '1 unit',
              purchasePrice: pPrice,
              quantity: pQty,
              totalAmount: pPrice * pQty
            });
          }
        }
      });
    });

    if (hasInvalid) {
      setFormError('Please ensure every item has a valid Item Name, Price (> 0), and Quantity (> 0).');
      return;
    }

    if (validItems.length === 0) {
      setFormError('Please enter at least one product item under a category.');
      return;
    }

    try {
      const generatedInvoiceNumber = `BILL-${supplier.name.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;
      const grandTotal = mainCompleteTotalPrice;
      const initialPaid = Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0));

      const purchaseRecord = kiranaSupplierService.recordPurchase({
        supplierId: supplier.id,
        invoiceNumber: generatedInvoiceNumber,
        purchaseDate: purchaseDate,
        totalAmount: grandTotal,
        paidAmount: initialPaid,
        paymentMethod: paymentMethod,
        notes: purchaseNotes || `Bill created on ${purchaseDate} for ${supplier.name}`,
        categories: categories, // Snapshot of category structure
        items: validItems
      });

      // Prepare rich Bill object for display and PDF download
      const billData = {
        ...purchaseRecord,
        supplierName: supplier.name,
        supplierBusiness: supplier.businessName || supplier.name,
        supplierGstin: supplier.gstin || 'N/A',
        supplierMobile: supplier.mobileNumber,
        supplierAddress: supplier.address,
        categoriesSnapshot: categories,
        validItems,
        generatedAt: new Date().toISOString()
      };

      setGeneratedBill(billData);
      setIsBillModalOpen(true);
      showToast(`Bill "${generatedInvoiceNumber}" generated successfully!`);
      refreshSupplierData();

      // Reset Form for next entry while preserving today's date
      setCategories([
        {
          id: `cat-${Date.now()}-1`,
          name: 'Grocery & Staples',
          items: [
            {
              id: `item-${Date.now()}-1`,
              name: '',
              size: '1 kg packet',
              price: '',
              quantity: ''
            }
          ]
        }
      ]);
      setPaidAmount('');
      setPurchaseNotes('');
    } catch (err) {
      setFormError(err.message || 'Failed to generate bill.');
    }
  };

  // ── SETTLEMENT & UPDATED BILL REGENERATION ──
  const handleOpenSettlementModal = (bill) => {
    setSelectedBillToSettle(bill);
    const pending = Number(bill.remainingAmount) || Math.max(0, bill.totalAmount - bill.paidAmount);
    setSettlementAmount(String(pending));
    setSettlementDate(new Date().toISOString().split('T')[0]);
    setSettlementMethod('UPI');
    setSettlementModalOpen(true);
  };

  // "Clear All The Money" helper inside settlement modal
  const handleFillAllRemainingMoney = () => {
    if (!selectedBillToSettle) return;
    const pending = Math.max(0, selectedBillToSettle.totalAmount - selectedBillToSettle.paidAmount);
    setSettlementAmount(String(pending));
    showToast(`Full remaining due selected: ₹${pending.toLocaleString('en-IN')}`);
  };

  // Submit Settlement and Generate Updated Bill
  const handleConfirmSettlementAndRegenerateBill = (e) => {
    if (e) e.preventDefault();
    if (!selectedBillToSettle) return;

    const amountToPay = Number(settlementAmount) || 0;
    if (amountToPay <= 0) {
      showToast('Settlement payment amount must be greater than zero.');
      return;
    }

    try {
      const result = kiranaSupplierService.recordPurchasePayment(selectedBillToSettle.id, {
        amount: amountToPay,
        paymentDate: settlementDate,
        paymentMethod: settlementMethod,
        notes: `Balance cleared on ${settlementDate} via ${settlementMethod}`
      });

      const updatedPurchase = result.purchase;

      // Prepare updated bill data
      const updatedBill = {
        ...updatedPurchase,
        supplierName: supplier.name,
        supplierBusiness: supplier.businessName || supplier.name,
        supplierGstin: supplier.gstin || 'N/A',
        supplierMobile: supplier.mobileNumber,
        supplierAddress: supplier.address,
        categoriesSnapshot: updatedPurchase.categoriesSnapshot || selectedBillToSettle.categoriesSnapshot || [],
        validItems: updatedPurchase.items || selectedBillToSettle.items || [],
        isRegenerated: true,
        settledDate: settlementDate,
        settledAmount: amountToPay,
        settledMethod: settlementMethod,
        generatedAt: new Date().toISOString()
      };

      setSettlementModalOpen(false);
      setGeneratedBill(updatedBill);
      setIsBillModalOpen(true);
      showToast(`Payment of ₹${amountToPay.toLocaleString('en-IN')} recorded! Updated Bill generated.`);
      refreshSupplierData();
    } catch (err) {
      showToast(err.message || 'Failed to process payment settlement.');
    }
  };

  // ── PDF GENERATOR USING jsPDF ──
  const handleDownloadPDF = (billToDownload) => {
    const bill = billToDownload || generatedBill;
    if (!bill) return;

    try {
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      let y = 18;

      // ── Header Box (#004D39 Deep Forest Green with #007F5F Emerald Accent) ──
      doc.setFillColor(0, 77, 57);
      doc.rect(14, y, pageWidth - 28, 22, 'F');
      doc.setFillColor(0, 127, 95);
      doc.rect(14, y + 22, pageWidth - 28, 1.5, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('KIRANA STORE PURCHASE INVOICE', 20, y + 9);

      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(232, 245, 233);
      doc.text('Retail Kirana Inventory & Supplier Billing Management', 20, y + 16);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(`INVOICE: ${bill.invoiceNumber}`, pageWidth - 22, y + 9, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(232, 245, 233);
      doc.text(`DATE: ${bill.purchaseDate}`, pageWidth - 22, y + 16, { align: 'right' });

      y += 29;

      // ── Supplier & Buyer Box (#F4FBF7 Light Mint with #A7F3D0 Border) ──
      doc.setFillColor(244, 251, 247);
      doc.setDrawColor(167, 243, 208);
      doc.roundedRect(14, y, (pageWidth - 32) / 2, 38, 2, 2, 'FD');
      doc.roundedRect(14 + (pageWidth - 32) / 2 + 4, y, (pageWidth - 32) / 2, 38, 2, 2, 'FD');

      // Left Box: Supplier (Seller)
      doc.setTextColor(0, 127, 95); // Emerald-600 #007F5F
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('SUPPLIER (SELLER) DETAILS', 18, y + 6);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(11);
      doc.text(bill.supplierName || supplier.name, 18, y + 13);

      doc.setTextColor(71, 85, 105);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`Business: ${bill.supplierBusiness || supplier.businessName || 'N/A'}`, 18, y + 19);
      doc.text(`GSTIN: ${bill.supplierGstin || supplier.gstin || 'N/A'}`, 18, y + 25);
      doc.text(`Phone: ${bill.supplierMobile || supplier.mobileNumber || 'N/A'}`, 18, y + 31);

      // Right Box: Shop / Delivery Store
      const rightX = 14 + (pageWidth - 32) / 2 + 8;
      doc.setTextColor(0, 127, 95);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('PURCHASED BY (KIRANA STORE)', rightX, y + 6);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(11);
      doc.text('Kirana Retail Business Store', rightX, y + 13);

      doc.setTextColor(71, 85, 105);
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'normal');
      doc.text('Main Market Road, City Center', rightX, y + 19);
      doc.text(`Delivery Address: ${bill.supplierAddress || supplier.address || 'In-store delivery'}`, rightX, y + 25);
      doc.text('Status: Registered Commercial Shop', rightX, y + 31);

      y += 44;

      // ── Status Banner if Settled / Updated ──
      if (bill.settledDate || bill.paymentStatus === 'PAID') {
        doc.setFillColor(232, 245, 233); // Mint #E8F5E9
        doc.setDrawColor(167, 243, 208); // Emerald #A7F3D0
        doc.roundedRect(14, y, pageWidth - 28, 9, 1.5, 1.5, 'FD');
        doc.setTextColor(0, 127, 95);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        const settledText = bill.settledDate
          ? `PAYMENT FULLY CLEARED & BILL REGENERATED ON: ${bill.settledDate}  (BALANCE DUE: Rs. 0)`
          : `PAYMENT FULLY COMPLETED (PAID IN FULL)  (BALANCE DUE: Rs. 0)`;
        doc.text(settledText, 18, y + 5.8);
        y += 13;
      } else {
        doc.setFillColor(254, 243, 199); // Amber-100
        doc.setDrawColor(253, 230, 138); // Amber-200
        doc.roundedRect(14, y, pageWidth - 28, 9, 1.5, 1.5, 'FD');
        doc.setTextColor(180, 83, 9); // Amber-700
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        const remVal = (bill.remainingAmount || 0).toLocaleString('en-IN');
        doc.text(`PARTIAL / PENDING PAYMENT: BALANCE DUE Rs. ${remVal}`, 18, y + 5.8);
        y += 13;
      }

      // ── Items Table Header (#007F5F Emerald) ──
      doc.setFillColor(0, 127, 95);
      doc.setDrawColor(0, 102, 76);
      doc.rect(14, y, pageWidth - 28, 8, 'FD');

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.text('#', 17, y + 5.5);
      doc.text('CATEGORY / ITEM NAME', 24, y + 5.5);
      doc.text('UNIT / SIZE', 96, y + 5.5);
      doc.text('RATE (Rs.)', 144, y + 5.5, { align: 'right' });
      doc.text('QTY', 166, y + 5.5, { align: 'right' });
      doc.text('TOTAL (Rs.)', 194, y + 5.5, { align: 'right' });

      y += 8;

      // ── Items Rows (Grouped by Category) ──
      const itemsList = bill.validItems || bill.items || [];
      let itemIndex = 1;

      // Determine categories
      const categoriesSeen = {};
      itemsList.forEach((it) => {
        const cat = it.category || 'General';
        if (!categoriesSeen[cat]) categoriesSeen[cat] = [];
        categoriesSeen[cat].push(it);
      });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);

      Object.entries(categoriesSeen).forEach(([catName, catItems]) => {
        // Category Header Row (#E8F5E9 Mint with #004D39 Text)
        doc.setFillColor(232, 245, 233);
        doc.setDrawColor(167, 243, 208);
        doc.rect(14, y, pageWidth - 28, 6.5, 'FD');
        doc.setTextColor(0, 77, 57);
        doc.setFont('helvetica', 'bold');
        doc.text(`Category: ${catName}`, 18, y + 4.5);
        y += 6.5;

        catItems.forEach((it) => {
          doc.setTextColor(15, 23, 42);
          doc.setFont('helvetica', 'normal');
          doc.text(String(itemIndex++), 17, y + 5);

          // Truncate item name if too long so it never overlaps
          const rawName = String(it.productName || it.name || '');
          const itemName = doc.splitTextToSize(rawName, 68)[0];
          doc.text(itemName, 24, y + 5);

          // Truncate size if too long (max width 24mm to keep clear of rate column)
          doc.setTextColor(100, 116, 139);
          const rawSize = String(it.itemSize || it.size || '1 unit');
          const itemSize = doc.splitTextToSize(rawSize, 24)[0];
          doc.text(itemSize, 96, y + 5);

          // Rate
          doc.setTextColor(15, 23, 42);
          const rateVal = `Rs. ${Number(it.purchasePrice || it.price || 0).toLocaleString('en-IN')}`;
          doc.text(rateVal, 144, y + 5, { align: 'right' });

          // Quantity
          doc.text(String(it.quantity || it.qty || 1), 166, y + 5, { align: 'right' });

          // Row Total
          const rowTotal = (Number(it.purchasePrice || it.price || 0) * Number(it.quantity || it.qty || 1));
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(0, 77, 57);
          doc.text(`Rs. ${rowTotal.toLocaleString('en-IN')}`, 194, y + 5, { align: 'right' });

          doc.setDrawColor(241, 245, 249);
          doc.line(14, y + 7, pageWidth - 14, y + 7);
          y += 7.5;
        });
      });

      y += 4;

      // ── Financial Summary Box (#E8F5E9 Mint with #007F5F Border) ──
      const summaryBoxWidth = 86;
      const summaryBoxX = pageWidth - 14 - summaryBoxWidth;

      doc.setFillColor(232, 245, 233);
      doc.setDrawColor(0, 127, 95);
      doc.roundedRect(summaryBoxX, y, summaryBoxWidth, 38, 2, 2, 'FD');

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 77, 57);
      doc.text('Main Complete Total:', summaryBoxX + 6, y + 8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`Rs. ${(bill.totalAmount || 0).toLocaleString('en-IN')}`, summaryBoxX + summaryBoxWidth - 6, y + 8, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 77, 57);
      doc.text('Amount Paid:', summaryBoxX + 6, y + 16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 127, 95);
      doc.text(`Rs. ${(bill.paidAmount || 0).toLocaleString('en-IN')}`, summaryBoxX + summaryBoxWidth - 6, y + 16, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 77, 57);
      doc.text('Remaining Balance Due:', summaryBoxX + 6, y + 24);
      doc.setFont('helvetica', 'bold');
      const rem = Math.max(0, (bill.totalAmount || 0) - (bill.paidAmount || 0));
      doc.setTextColor(rem > 0 ? 185 : 0, rem > 0 ? 28 : 127, rem > 0 ? 28 : 95);
      doc.text(`Rs. ${rem.toLocaleString('en-IN')}`, summaryBoxX + summaryBoxWidth - 6, y + 24, { align: 'right' });

      doc.setDrawColor(167, 243, 208);
      doc.line(summaryBoxX + 4, y + 28, summaryBoxX + summaryBoxWidth - 4, y + 28);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.setFontSize(7.5);
      doc.text(`Payment Mode: ${bill.paymentMethod || 'UPI'}  |  Status: ${bill.paymentStatus}`, summaryBoxX + 6, y + 33);

      // Left notes
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text('Terms & Notes:', 16, y + 8);
      doc.text('- Items received in fresh and commercial condition.', 16, y + 14);
      doc.text('- Computer generated official Kirana purchase voucher.', 16, y + 20);
      doc.text('- Valid for commercial inventory accounting & supplier audits.', 16, y + 26);

      // Footer
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated on ${new Date().toLocaleString('en-IN')} via Kirana Business Management Portal`, pageWidth / 2, 285, { align: 'center' });

      // Save PDF
      doc.save(`Kirana_Bill_${bill.invoiceNumber}_${bill.purchaseDate}.pdf`);
      showToast(`Bill PDF downloaded: "${bill.invoiceNumber}.pdf"`);
    } catch (err) {
      console.error(err);
      showToast('Failed to download PDF. Please use the Print option.');
    }
  };

  // Print Bill
  const handlePrint = () => {
    window.print();
  };

  if (!supplier) {
    return (
      <div className="min-h-screen bg-slate-50/70 p-6 flex items-center justify-center font-sans text-slate-800">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center max-w-md shadow-sm">
          <Truck className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h2 className="text-lg font-black text-slate-800">Supplier Not Found</h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            The supplier record you are trying to view does not exist or has been removed.
          </p>
          <Link
            to="/kirana/suppliers"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 text-white font-bold text-xs rounded-xl hover:bg-emerald-800 shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Suppliers</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 text-slate-800 pb-24 font-sans space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-2xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl border border-slate-800 animate-in fade-in slide-in-from-bottom-3">
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-6xl mx-auto space-y-6">
        {/* ── BREADCRUMB & PAGE HEADER ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              <Link to="/kirana/suppliers" className="hover:text-emerald-700 transition-colors flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Suppliers</span>
              </Link>
              <span>/</span>
              <span className="text-emerald-800 font-extrabold">{supplier.name}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <span>{supplier.name}</span>
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
                {supplier.code || supplier.id}
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Record purchases with multi-category items & sizes, track payments, create official bills, and settle dues.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/kirana/suppliers"
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Suppliers</span>
            </Link>
          </div>
        </div>

        {/* ── TOP SECTION: SUPPLIER NON-EDITABLE PROFILE CARD ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Supplier Profile (Non-editable)
              </h2>
            </div>
            <span className="text-[11px] font-bold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200/80">
              Read-Only
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* 1. Supplier Name */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
              <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
                Supplier Name
              </span>
              <div className="font-extrabold text-slate-900 text-sm mt-0.5 truncate" title={supplier.name}>
                {supplier.name}
              </div>
            </div>

            {/* 2. Business Name */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
              <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
                Business Name
              </span>
              <div className="font-bold text-slate-800 text-sm mt-0.5 truncate" title={supplier.businessName}>
                {supplier.businessName || supplier.name}
              </div>
            </div>

            {/* 3. GST */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
              <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
                GSTIN / Tax ID
              </span>
              <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                {supplier.gstin && supplier.gstin !== 'N/A' ? supplier.gstin : 'N/A (Unregistered)'}
              </div>
            </div>

            {/* 4. Contact & Address */}
            <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/80">
              <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider">
                Phone & Delivery Address
              </span>
              <div className="font-mono font-bold text-slate-800 text-xs mt-0.5 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                <span>{formatMobile(supplier.mobileNumber)}</span>
              </div>
              <div className="text-[11px] text-slate-500 truncate mt-0.5" title={supplier.address}>
                {supplier.address}
              </div>
            </div>
          </div>
        </div>

        {/* ── SECTION 1: PURCHASE RECORD ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-700" />
                <h2 className="text-base font-extrabold text-slate-900">
                  Purchase Record
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Select date, add categories, specify items with packaging sizes and rates, and calculate the main complete total.
              </p>
            </div>

            {/* Date Field & Add New Category Button */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
                <Calendar className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="text-slate-500 font-semibold">Date:</span>
                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="bg-transparent font-bold text-slate-900 focus:outline-none cursor-pointer"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsAddingCategory(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-xs transition-all active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Category</span>
              </button>
            </div>
          </div>

          {/* Quick Category Add Popover / Inline Box */}
          {isAddingCategory && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-emerald-700" />
                  <span>Add New Product Category for this Purchase</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsAddingCategory(false)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Enter Category Name (e.g. Spices & Masala, Dairy, Cold Drinks)..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddNewCategory(newCategoryName);
                    }
                  }}
                  className="flex-1 px-3.5 py-2 rounded-xl border border-emerald-200 bg-white text-slate-800 placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
                <button
                  type="button"
                  onClick={() => handleAddNewCategory(newCategoryName)}
                  className="px-4 py-2 bg-emerald-700 text-white font-bold rounded-xl hover:bg-emerald-800"
                >
                  Add Category
                </button>
              </div>

              {/* Suggestions Chips */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Quick Suggestions:</span>
                {SUGGESTED_CATEGORIES.slice(0, 7).map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    onClick={() => handleAddNewCategory(sug)}
                    className="px-2 py-1 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition-colors"
                  >
                    + {sug}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ── CATEGORIES & ITEMS LIST ── */}
          <div className="space-y-6">
            {categories.map((cat, catIdx) => {
              const categorySubtotal = cat.items.reduce((sum, it) => {
                const p = Number(it.price) || 0;
                const q = Number(it.quantity) || 0;
                return sum + p * q;
              }, 0);

              return (
                <div
                  key={cat.id}
                  className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs"
                >
                  {/* Category Header Bar */}
                  <div className="bg-slate-100/70 p-3 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 flex-1">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 font-black flex items-center justify-center text-xs shrink-0">
                        {catIdx + 1}
                      </div>
                      <div className="flex-1 max-w-sm">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-0.5">
                          Category Name
                        </label>
                        <input
                          type="text"
                          value={cat.name}
                          onChange={(e) => handleUpdateCategoryName(cat.id, e.target.value)}
                          placeholder="Category Name..."
                          className="w-full px-2.5 py-1 text-xs font-bold text-slate-900 bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">
                          Category Subtotal
                        </span>
                        <span className="text-xs font-extrabold text-slate-900 font-mono">
                          {formatINR(categorySubtotal)}
                        </span>
                      </div>

                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCategory(cat.id)}
                          title="Remove this category"
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Items Table for this Category */}
                  <div className="overflow-x-auto p-3 sm:p-4">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
                          <th className="pb-2.5 pr-2 min-w-[200px]">Item Name</th>
                          <th className="pb-2.5 px-2 min-w-[150px]">Item Size / Packaging</th>
                          <th className="pb-2.5 px-2 min-w-[110px] text-right">Price (₹)</th>
                          <th className="pb-2.5 px-2 min-w-[90px] text-right">Quantity</th>
                          <th className="pb-2.5 px-2 min-w-[110px] text-right">Total Price (₹)</th>
                          <th className="pb-2.5 pl-2 text-center w-10"></th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {cat.items.map((item, itemIdx) => {
                          const itemTotal = (Number(item.price) || 0) * (Number(item.quantity) || 0);

                          return (
                            <tr key={item.id} className="hover:bg-slate-50/50">
                              {/* 1. Item Name */}
                              <td className="py-2.5 pr-2">
                                <input
                                  type="text"
                                  placeholder="e.g. Fortune Mustard Oil / Basmati Rice"
                                  value={item.name}
                                  onChange={(e) =>
                                    handleUpdateItem(cat.id, item.id, 'name', e.target.value)
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>

                              {/* 2. Item Size / Packaging */}
                              <td className="py-2.5 px-2">
                                <div className="relative">
                                  <input
                                    type="text"
                                    list={`size-options-${item.id}`}
                                    placeholder="e.g. 1 kg packet / 5 kg bag"
                                    value={item.size}
                                    onChange={(e) =>
                                      handleUpdateItem(cat.id, item.id, 'size', e.target.value)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                  />
                                  <datalist id={`size-options-${item.id}`}>
                                    {SUGGESTED_SIZES.map((s) => (
                                      <option key={s} value={s} />
                                    ))}
                                  </datalist>
                                </div>
                              </td>

                              {/* 3. Price of Item */}
                              <td className="py-2.5 px-2 text-right">
                                <div className="relative">
                                  <input
                                    type="number"
                                    min="0"
                                    step="any"
                                    placeholder="0"
                                    value={item.price}
                                    onChange={(e) =>
                                      handleUpdateItem(cat.id, item.id, 'price', e.target.value)
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-right font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                  />
                                </div>
                              </td>

                              {/* 4. Quantity */}
                              <td className="py-2.5 px-2 text-right">
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  placeholder="1"
                                  value={item.quantity}
                                  onChange={(e) =>
                                    handleUpdateItem(cat.id, item.id, 'quantity', e.target.value)
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-right font-bold text-slate-900 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                />
                              </td>

                              {/* 5. Total Price */}
                              <td className="py-2.5 px-2 text-right">
                                <span className="font-mono font-extrabold text-slate-900 text-xs">
                                  {formatINR(itemTotal)}
                                </span>
                              </td>

                              {/* 6. Action: Delete Item */}
                              <td className="py-2.5 pl-2 text-center">
                                {cat.items.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveItem(cat.id, item.id)}
                                    title="Delete item"
                                    className="p-1 rounded-md text-slate-400 hover:text-rose-600 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {/* Button: Add Other Item in this Category */}
                    <div className="pt-3">
                      <button
                        type="button"
                        onClick={() => handleAddItemToCategory(cat.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-800 font-bold text-xs transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Other Item under {cat.name}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── MAIN COMPLETE TOTAL PRICE SUMMARY BANNER ── */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-slate-900 to-emerald-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md border border-emerald-500/30">
            <div>
              <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider block">
                Calculated Grand Total for {purchaseDate}
              </span>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-white">
                  {formatINR(mainCompleteTotalPrice)}
                </span>
                <CountBadge count={categories.length} className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 font-bold">
                  {categories.length} {categories.length === 1 ? 'Category' : 'Categories'} • {totalItemsCount} {totalItemsCount === 1 ? 'Item' : 'Items'}
                </CountBadge>
              </div>
            </div>

            <div className="text-xs text-emerald-200/80 font-medium sm:text-right">
              All item prices and quantities are automatically computed in real-time.
            </div>
          </div>
        </div>

        {/* ── SECTION 2: PAYMENT SECTION (BELOW PURCHASE RECORD) ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-700" />
              <h2 className="text-base font-extrabold text-slate-900">
                Payment Section
              </h2>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Specify payment details, mark full completion or due pending, and generate the official purchase bill.
            </p>
          </div>

          {/* Error message */}
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {/* 1. Payment Date */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Payment Date <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>
            </div>

            {/* 2. Total Price (Read-only) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Total Price (From Purchase)
              </label>
              <input
                type="text"
                readOnly
                value={formatINR(mainCompleteTotalPrice)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 font-mono font-extrabold text-slate-900 cursor-not-allowed"
              />
            </div>

            {/* 3. Pay Field (Paid Amount) */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Pay Field (Amount Paid) <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                <input
                  type="number"
                  min="0"
                  max={mainCompleteTotalPrice || undefined}
                  step="any"
                  placeholder="0.00"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </div>
            </div>

            {/* 4. Payment Method */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              >
                <option value="UPI">UPI (PhonePe / GPay / Paytm)</option>
                <option value="CASH">Cash in Hand</option>
                <option value="BANK_TRANSFER">Bank Transfer / NEFT / IMPS</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
          </div>

          {/* Remaining Price & Quick Buttons Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Remaining Due Balance
              </span>
              <span
                className={`text-xl font-black font-mono tracking-tight ${
                  remainingPrice > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {formatINR(remainingPrice)}
              </span>
              <span className="text-xs text-slate-400 ml-2 font-medium">
                {remainingPrice === 0 ? '(Fully Cleared)' : '(Pending to Supplier)'}
              </span>
            </div>

            {/* Two Quick Buttons: Full Payment Complete vs Payment Not Clear */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleSetFullPayment}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                  numericPaid >= mainCompleteTotalPrice && mainCompleteTotalPrice > 0
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white hover:bg-emerald-50 text-emerald-700 border-emerald-200'
                }`}
              >
                ✓ Complete Payment (Full Paid)
              </button>

              <button
                type="button"
                onClick={handleSetPaymentNotCleared}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all border ${
                  remainingPrice > 0
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white hover:bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                ⚠ Total Payment is Not Clear (Due Pending)
              </button>
            </div>
          </div>

          {/* Notes (Optional) */}
          <div>
            <label className="block font-bold text-slate-700 mb-1 text-xs">
              Remarks / Purchase Voucher Notes <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Mandi invoice ref, vehicle delivery no, driver contact..."
              value={purchaseNotes}
              onChange={(e) => setPurchaseNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* ── CREATE BILL BUTTON ── */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleCreateBill}
              className="px-6 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-md transition-all active:scale-95 flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              <span>Create Bill / Generate Invoice</span>
            </button>
          </div>
        </div>

        {/* ── PREVIOUS PURCHASE BILLS / INVOICES HISTORY FOR THIS SUPPLIER ── */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-700" />
                <span>Purchase Invoices & Bills History</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                All bills generated for {supplier.name}. Settle pending balances anytime to regenerate updated bills.
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500">
              {supplierPurchases.length} {supplierPurchases.length === 1 ? 'Bill' : 'Bills'}
            </span>
          </div>

          {supplierPurchases.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-extrabold uppercase text-[10px] tracking-wider">
                    <th className="py-3 px-3">Bill / Invoice #</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Items Description</th>
                    <th className="py-3 px-3 text-right">Total Amount</th>
                    <th className="py-3 px-3 text-right">Paid</th>
                    <th className="py-3 px-3 text-right">Remaining Due</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-center min-w-[140px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {supplierPurchases.map((bill) => {
                    const due = Math.max(0, bill.totalAmount - bill.paidAmount);

                    return (
                      <tr key={bill.id} className="hover:bg-slate-50/70">
                        {/* Invoice # */}
                        <td className="py-3 px-3 font-mono font-bold text-slate-900">
                          {bill.invoiceNumber}
                        </td>

                        {/* Date */}
                        <td className="py-3 px-3 whitespace-nowrap text-slate-600">
                          {bill.purchaseDate}
                        </td>

                        {/* Items */}
                        <td className="py-3 px-3 text-slate-700 max-w-[220px] truncate" title={bill.itemsDescription}>
                          {bill.itemsDescription || `${bill.itemsCount || 1} items`}
                        </td>

                        {/* Total Amount */}
                        <td className="py-3 px-3 text-right font-mono font-bold text-slate-900">
                          {formatINR(bill.totalAmount)}
                        </td>

                        {/* Paid Amount */}
                        <td className="py-3 px-3 text-right font-mono text-emerald-600 font-bold">
                          {formatINR(bill.paidAmount)}
                        </td>

                        {/* Due Amount */}
                        <td className="py-3 px-3 text-right font-mono font-extrabold">
                          {due > 0 ? (
                            <span className="text-rose-600">{formatINR(due)}</span>
                          ) : (
                            <span className="text-slate-400">₹0</span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          {bill.paymentStatus === 'PAID' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <Check className="w-3 h-3" />
                              <span>Paid in Full</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-200">
                              <AlertCircle className="w-3 h-3" />
                              <span>Due Pending</span>
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* View / Download Bill */}
                            <button
                              type="button"
                              onClick={() => {
                                setGeneratedBill({
                                  ...bill,
                                  supplierName: supplier.name,
                                  supplierBusiness: supplier.businessName || supplier.name,
                                  supplierGstin: supplier.gstin,
                                  supplierMobile: supplier.mobileNumber,
                                  supplierAddress: supplier.address
                                });
                                setIsBillModalOpen(true);
                              }}
                              title="View & Download Bill"
                              className="px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-bold text-[11px] flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3 text-emerald-700" />
                              <span>View Bill</span>
                            </button>

                            {/* Clear All Money / Settle Dues */}
                            {due > 0 && (
                              <button
                                type="button"
                                onClick={() => handleOpenSettlementModal(bill)}
                                title="Clear All Money and Regenerate Bill"
                                className="px-2.5 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold text-[11px] flex items-center gap-1"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Clear Dues</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-8 text-center text-slate-400">
              <Package className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="font-semibold text-slate-600">No previous bills recorded yet.</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Use the Purchase Record & Payment section above to create the first bill for this supplier.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════ */}
      {/* ── MODAL 1: GENERATED OFFICIAL BILL / INVOICE PREVIEW ── */}
      {/* ══════════════════════════════════════════════════════════ */}
      {isBillModalOpen && generatedBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden my-6">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-widest block">
                  Official Kirana Purchase Voucher
                </span>
                <h3 className="text-base sm:text-lg font-black tracking-tight flex items-center gap-2">
                  <span>Bill #{generatedBill.invoiceNumber}</span>
                  {generatedBill.settledDate && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                      Regenerated on {generatedBill.settledDate}
                    </span>
                  )}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadPDF(generatedBill)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsBillModalOpen(false)}
                  className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable / Viewable Bill Paper Body */}
            <div ref={printRef} className="p-6 text-xs text-slate-800 space-y-5 bg-white">
              {/* Dynamic Settlement Stamp if settled */}
              {(generatedBill.settledDate || generatedBill.paymentStatus === 'PAID') && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      {generatedBill.settledDate
                        ? `Payment Cleared & Updated Bill Regenerated on: ${generatedBill.settledDate}`
                        : 'Payment Cleared in Full (Zero Outstanding Balance)'}
                    </span>
                  </div>
                  <span className="font-mono text-emerald-700">PAID IN FULL</span>
                </div>
              )}

              {/* Bill Meta */}
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-200">
                {/* Supplier Details */}
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Seller / Supplier
                  </span>
                  <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                    {generatedBill.supplierName}
                  </div>
                  <div className="text-slate-600 mt-0.5">{generatedBill.supplierBusiness}</div>
                  <div className="text-slate-500 font-mono text-[11px] mt-0.5">
                    GSTIN: {generatedBill.supplierGstin || 'N/A'}
                  </div>
                  <div className="text-slate-500 font-mono text-[11px]">
                    Phone: {formatMobile(generatedBill.supplierMobile)}
                  </div>
                  <div className="text-slate-500 text-[11px] mt-0.5 leading-relaxed">
                    {generatedBill.supplierAddress}
                  </div>
                </div>

                {/* Kirana Store Details & Invoice Meta */}
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Invoice Details
                  </span>
                  <div className="font-mono font-bold text-slate-900 text-sm mt-0.5">
                    {generatedBill.invoiceNumber}
                  </div>
                  <div className="text-slate-600 mt-0.5">
                    Purchase Date: <strong className="text-slate-900 font-mono">{generatedBill.purchaseDate}</strong>
                  </div>
                  {generatedBill.settledDate && (
                    <div className="text-emerald-700 font-bold mt-0.5">
                      Settled Date: <span className="font-mono">{generatedBill.settledDate}</span>
                    </div>
                  )}
                  <div className="text-slate-500 text-[11px] mt-1">
                    Buyer: <strong>Kirana Store Inventory</strong>
                  </div>
                  <div className="mt-1">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        generatedBill.paymentStatus === 'PAID'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {generatedBill.paymentStatus === 'PAID' ? 'Fully Paid' : 'Due Pending'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Items Breakdown Table */}
              <div>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                      <th className="py-2.5 px-3">#</th>
                      <th className="py-2.5 px-3">Category & Item</th>
                      <th className="py-2.5 px-3">Packaging / Size</th>
                      <th className="py-2.5 px-3 text-right">Price (₹)</th>
                      <th className="py-2.5 px-3 text-right">Qty</th>
                      <th className="py-2.5 px-3 text-right">Total (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(generatedBill.validItems || generatedBill.items || []).map((it, idx) => {
                      const rowTotal = Number(it.purchasePrice || it.price || 0) * Number(it.quantity || it.qty || 1);

                      return (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="py-2.5 px-3 text-slate-400 font-mono">{idx + 1}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-bold text-slate-900 block">{it.productName || it.name}</span>
                            <span className="text-[10px] text-emerald-700 font-medium">
                              Category: {it.category || 'General'}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">
                            {it.itemSize || it.size || '1 unit'}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono">
                            {formatINR(it.purchasePrice || it.price || 0)}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold">
                            {it.quantity || it.qty || 1}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono font-extrabold text-slate-900">
                            {formatINR(rowTotal)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Financial Calculation Summary */}
              <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row justify-between gap-4">
                <div className="text-slate-500 text-[11px] space-y-1">
                  <div>Payment Mode: <strong className="text-slate-800">{generatedBill.paymentMethod || 'UPI'}</strong></div>
                  {generatedBill.notes && (
                    <div>Remarks: <span className="text-slate-700 italic">"{generatedBill.notes}"</span></div>
                  )}
                  <div className="text-[10px] text-slate-400 mt-2">
                    Official computerized voucher. All taxes and deliveries verified.
                  </div>
                </div>

                <div className="w-full sm:w-64 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Main Complete Total:</span>
                    <strong className="text-slate-900 font-mono">
                      {formatINR(generatedBill.totalAmount)}
                    </strong>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Paid Amount:</span>
                    <span className="font-mono">
                      {formatINR(generatedBill.paidAmount)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-sm">
                    <span className="text-slate-900">Remaining Balance:</span>
                    <span
                      className={`font-mono ${
                        (generatedBill.totalAmount - generatedBill.paidAmount) > 0
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {formatINR(Math.max(0, generatedBill.totalAmount - generatedBill.paidAmount))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Click Download PDF to save or Print for paper invoice.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Bill</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadPDF(generatedBill)}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════ */}
      {/* ── MODAL 2: CLEAR ALL MONEY & GENERATE UPDATED BILL ── */}
      {/* ══════════════════════════════════════════════════════════ */}
      {settlementModalOpen && selectedBillToSettle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-amber-600 to-amber-700 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5" />
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    Clear Due Money & Regenerate Bill
                  </h3>
                  <span className="text-[11px] text-amber-100 block">
                    Invoice: {selectedBillToSettle.invoiceNumber}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSettlementModalOpen(false)}
                className="text-white/80 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Settlement Form */}
            <form onSubmit={handleConfirmSettlementAndRegenerateBill} className="p-5 text-xs space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                <div className="flex justify-between">
                  <span className="text-amber-700">Original Invoice Date:</span>
                  <strong className="font-mono">{selectedBillToSettle.purchaseDate}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-700">Total Bill Amount:</span>
                  <strong className="font-mono">{formatINR(selectedBillToSettle.totalAmount)}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-amber-700">Already Paid:</span>
                  <strong className="font-mono text-emerald-700">{formatINR(selectedBillToSettle.paidAmount)}</strong>
                </div>
                <div className="pt-1 border-t border-amber-200 flex justify-between font-black text-sm">
                  <span>Current Outstanding Due:</span>
                  <span className="font-mono text-rose-700">
                    {formatINR(Math.max(0, selectedBillToSettle.totalAmount - selectedBillToSettle.paidAmount))}
                  </span>
                </div>
              </div>

              {/* Dynamic Settlement Date Field */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Settlement Date (Today / Payment Day) <span className="text-rose-600">*</span>
                </label>
                <input
                  type="date"
                  value={settlementDate}
                  onChange={(e) => setSettlementDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  This dynamic date will be printed on the regenerated bill as the clearance date.
                </span>
              </div>

              {/* Amount to Pay with "Clear All The Money" helper button */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">
                    Payment Amount to Settle <span className="text-rose-600">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleFillAllRemainingMoney}
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-800 underline"
                  >
                    Clear All The Money
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    min="1"
                    max={Math.max(0, selectedBillToSettle.totalAmount - selectedBillToSettle.paidAmount)}
                    value={settlementAmount}
                    onChange={(e) => setSettlementAmount(e.target.value)}
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Settlement Payment Method
                </label>
                <select
                  value={settlementMethod}
                  onChange={(e) => setSettlementMethod(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                >
                  <option value="UPI">UPI (PhonePe / GPay / Paytm)</option>
                  <option value="CASH">Cash in Hand</option>
                  <option value="BANK_TRANSFER">Bank Transfer / IMPS</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              {/* Submit Buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setSettlementModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-extrabold shadow-sm transition-all flex items-center gap-1.5 active:scale-95"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Generate Updated Bill</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

