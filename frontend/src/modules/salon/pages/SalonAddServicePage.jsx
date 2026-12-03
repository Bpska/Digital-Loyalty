import React, { useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowLeft,
  Clock,
  IndianRupee,
  CheckCircle2,
  AlertCircle,
  Plus,
  X,
  Scissors,
  Users,
  Tag,
  ShieldCheck,
  Eye,
  Check
} from 'lucide-react';
import {
  salonServiceService,
  SALON_SERVICE_CATEGORIES,
  SALON_GENDER_TARGETS
} from '../services/salonServiceService';

const DURATION_PRESETS = [15, 30, 45, 60, 90, 120];

const POPULAR_BADGES = ['Best Seller', 'Trending', 'Popular', 'Premium', 'Bridal Special'];

export default function SalonAddServicePage() {
  const navigate = useNavigate();

  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState(SALON_SERVICE_CATEGORIES[0]);
  const [gender, setGender] = useState('Unisex');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [price, setPrice] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [imageReading, setImageReading] = useState(false);
  const imageInput = useRef(null);
  const [status, setStatus] = useState('AVAILABLE'); // AVAILABLE | UNAVAILABLE
  const [popularityBadge, setPopularityBadge] = useState('Best Seller');

  // Included items tags
  const [includedItems, setIncludedItems] = useState([
    'Consultation & Hair Wash',
    'Custom Styling',
    'Finishing Serum'
  ]);
  const [newItemText, setNewItemText] = useState('');

  // Validation & UI State
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState('');

  const handleAddItem = (e) => {
    if (e) e.preventDefault();
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    if (includedItems.includes(trimmed)) return;
    setIncludedItems([...includedItems, trimmed]);
    setNewItemText('');
  };

  const handleRemoveItem = (indexToRemove) => {
    setIncludedItems(includedItems.filter((_, idx) => idx !== indexToRemove));
  };

  const validate = () => {
    const errs = {};
    if (!name.trim()) errs.name = 'Service name is required.';
    if (!price || parseFloat(price) <= 0) errs.price = 'Valid service price is required.';
    if (offerPrice && parseFloat(offerPrice) >= parseFloat(price)) {
      errs.offerPrice = 'Discounted offer price must be less than regular price.';
    }
    if (!durationMinutes || durationMinutes <= 0) {
      errs.durationMinutes = 'Duration must be at least 5 minutes.';
    }
    return errs;
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageDataUrl('');
    setErrors((previous) => ({ ...previous, image: undefined }));
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      event.target.value = '';
      setErrors((previous) => ({ ...previous, image: 'Choose a JPG, PNG, or WebP image up to 5 MB.' }));
      return;
    }
    const reader = new FileReader();
    setImageReading(true);
    reader.onload = () => setImageDataUrl(reader.result);
    reader.onerror = () => setErrors((previous) => ({ ...previous, image: 'Could not read the image. Choose it again.' }));
    reader.onloadend = () => setImageReading(false);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (imageReading || isSubmitting || errors.image) return;
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const created = await salonServiceService.addService({
        name,
        category,
        gender,
        durationMinutes,
        price: parseFloat(price),
        offerPrice: offerPrice ? parseFloat(offerPrice) : null,
        description,
        imageDataUrl: imageDataUrl || undefined,
        status,
        includedItems,
        popularityBadge: popularityBadge || null
      });

      setSuccessToast(`Service "${created.name}" created successfully! Redirecting...`);
      setTimeout(() => {
        navigate('/salon/services');
      }, 900);
    } catch (err) {
      setErrors({ form: err.message || 'Failed to save salon service.' });
      setIsSubmitting(false);
    }
  };

  // Savings computation for preview
  const regPriceNum = parseFloat(price) || 0;
  const offPriceNum = parseFloat(offerPrice) || 0;
  const savingsAmount = regPriceNum > 0 && offPriceNum > 0 && regPriceNum > offPriceNum ? regPriceNum - offPriceNum : 0;
  const savingsPercent = regPriceNum > 0 && savingsAmount > 0 ? Math.round((savingsAmount / regPriceNum) * 100) : 0;

  return (
    <div className="w-full space-y-6 pb-14 font-sans">
      {/* ── Top Header Navigation ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <Link
            to="/salon/services"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
            title="Back to All Services"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold mb-1">
              <Scissors className="w-3.5 h-3.5 text-emerald-700" />
              <span>1. Services Subsection</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Add New Salon Service
            </h1>
            <p className="text-xs text-slate-500">
              Create a new salon service item with duration, pricing, highlights, and immediate live availability status.
            </p>
          </div>
        </div>

        <Link
          to="/salon/services"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all"
        >
          <span>View All Services</span>
        </Link>
      </div>

      {/* Success Banner */}
      {successToast && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Error Alert */}
      {errors.form && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errors.form}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── Form Section (7 cols) ── */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/90 shadow-sm p-6 sm:p-7 space-y-5">
          <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Service Details & Specifications</span>
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">Fields marked * are required</span>
          </div>

          {/* 1. Service Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Service Name <span className="text-emerald-600">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Signature Hair Cut & Beard Styling"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-semibold"
              required
            />
            {errors.name && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="salon-service-image" className="block text-xs font-bold text-slate-700 mb-1">
              Service image
            </label>
            <input
              ref={imageInput}
              id="salon-service-image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              disabled={imageReading || isSubmitting}
              className="w-full rounded-xl border border-slate-300 p-2 text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800"
              aria-describedby="salon-service-image-hint"
            />
            <p id="salon-service-image-hint" className="mt-1 text-xs text-slate-500">JPG, PNG, or WebP, up to 5 MB.</p>
            {errors.image && <p role="alert" className="mt-1 text-xs text-rose-600">{errors.image}</p>}
            {(imageDataUrl || errors.image) && (
              <div className="mt-3 flex items-start gap-3">
                {imageDataUrl && <img src={imageDataUrl} alt="Selected service image" className="h-24 w-32 rounded-xl object-cover" />}
                <button type="button" className="text-xs font-semibold text-rose-600" onClick={() => {
                  setImageDataUrl('');
                  setErrors((previous) => ({ ...previous, image: undefined }));
                  imageInput.current.value = '';
                }}>Remove image</button>
              </div>
            )}
          </div>

          {/* 2. Category & Gender Target */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Category <span className="text-emerald-600">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-semibold"
              >
                {SALON_SERVICE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Suitable For / Target
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-semibold"
              >
                {SALON_GENDER_TARGETS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3. Duration & Time Presets */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-slate-700">
                Service Duration <span className="text-emerald-600">*</span>
              </label>
              <span className="text-xs font-extrabold text-emerald-700 font-mono">
                {durationMinutes} Minutes ({Math.floor(durationMinutes / 60) > 0 ? `${Math.floor(durationMinutes / 60)}h ` : ''}{durationMinutes % 60 > 0 ? `${durationMinutes % 60}m` : ''})
              </span>
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap gap-2 mb-2.5">
              {DURATION_PRESETS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setDurationMinutes(mins)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    durationMinutes === mins
                      ? 'bg-[#007F5F] text-white border-[#007F5F] shadow-xs'
                      : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  {mins} mins
                </button>
              ))}
            </div>

            <input
              type="range"
              min="10"
              max="180"
              step="5"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(parseInt(e.target.value, 10))}
              className="w-full accent-[#007F5F] cursor-pointer"
            />
            {errors.durationMinutes && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.durationMinutes}</p>}
          </div>

          {/* 4. Pricing (Regular Price & Offer Price) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Standard Price (₹) <span className="text-emerald-600">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-slate-400">₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="500"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-mono font-bold"
                  required
                />
              </div>
              {errors.price && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.price}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Special Offer Price (₹) <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs font-bold text-emerald-600">₹</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(e.target.value)}
                  placeholder="399"
                  className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-mono font-bold"
                />
              </div>
              {errors.offerPrice && <p className="text-[11px] text-rose-600 font-semibold mt-1">{errors.offerPrice}</p>}
              {savingsAmount > 0 && (
                <p className="text-[11px] text-emerald-600 font-bold mt-1">
                  Customer Saves ₹{savingsAmount} ({savingsPercent}% OFF)
                </p>
              )}
            </div>
          </div>

          {/* 5. Live Availability Status Toggle */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-900">Current Availability Status</p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {status === 'AVAILABLE'
                  ? 'Active in salon catalog — customers can view and book this service.'
                  : 'Temporarily disabled — hidden or marked out-of-service in customer catalog.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStatus(status === 'AVAILABLE' ? 'UNAVAILABLE' : 'AVAILABLE')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border transition-all flex items-center gap-1.5 ${
                status === 'AVAILABLE'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-slate-200 text-slate-700 border-slate-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${status === 'AVAILABLE' ? 'bg-white animate-pulse' : 'bg-slate-500'}`} />
              <span>{status === 'AVAILABLE' ? 'Available Now' : 'Out of Service'}</span>
            </button>
          </div>

          {/* 6. Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Service Description / Procedure
            </label>
            <textarea
              rows="3"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the steps, benefits, products used, and styling outcome..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-normal leading-relaxed"
            />
          </div>

          {/* 7. What's Included / Highlights */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Included Steps / Highlights in Service
            </label>
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={newItemText}
                onChange={(e) => setNewItemText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddItem();
                  }
                }}
                placeholder="e.g. Hair Wash, Hot Towel, Head Massage..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Step</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {includedItems.map((item, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold"
                >
                  <Check className="w-3 h-3 text-emerald-600" />
                  <span>{item}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="hover:text-emerald-950 transition-colors"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* 8. Popularity Badge */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Badge / Promotional Tag <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <select
              value={popularityBadge}
              onChange={(e) => setPopularityBadge(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all font-semibold"
            >
              <option value="">No Badge</option>
              {POPULAR_BADGES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Submit CTAs */}
          <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => navigate('/salon/services')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || imageReading}
              className="px-6 py-2.5 rounded-xl bg-[#007F5F] hover:bg-[#005F47] text-white text-xs font-extrabold shadow-md shadow-emerald-900/20 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Creating Service...' : 'Create Salon Service'}</span>
            </button>
          </div>
        </form>

        {/* ── Live Customer Card Preview (5 cols) ── */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-emerald-600" />
              <span>Live Customer View Preview</span>
            </span>
            <span className="text-[11px] font-bold text-slate-400">Storefront Card</span>
          </div>

          {/* Customer Facing Card */}
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg p-5 space-y-4 overflow-hidden relative group hover:border-emerald-300 transition-all">
            {/* Top Row: Category & Badges */}
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                {category}
              </span>
              <div className="flex items-center gap-1.5">
                {popularityBadge && (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-600" />
                    <span>{popularityBadge}</span>
                  </span>
                )}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    status === 'AVAILABLE'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {status === 'AVAILABLE' ? '• Available' : '• Paused'}
                </span>
              </div>
            </div>

            {/* Service Name & Gender */}
            <div>
              <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors">
                {name || 'Service Name Appears Here'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                {description || 'Comprehensive salon grooming service tailored for modern hair & skin wellness.'}
              </p>
            </div>

            {/* Quick Meta: Duration & Gender */}
            <div className="flex items-center gap-3 text-xs text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1 font-bold text-slate-800 bg-slate-50 px-2.5 py-1 rounded-lg">
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                <span>{durationMinutes} mins</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Users className="w-3 h-3 text-slate-400" />
                <span>{gender}</span>
              </span>
            </div>

            {/* Included Steps Checklist */}
            {includedItems.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">What's Included</p>
                <div className="space-y-1">
                  {includedItems.slice(0, 4).map((it, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{it}</span>
                    </div>
                  ))}
                  {includedItems.length > 4 && (
                    <p className="text-[11px] font-semibold text-emerald-700 pl-5">
                      +{includedItems.length - 4} more steps included
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Row: Price & Action */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase">Service Charge</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-xl font-black text-slate-900 font-mono">
                    ₹{offPriceNum > 0 ? offPriceNum.toLocaleString('en-IN') : (regPriceNum > 0 ? regPriceNum.toLocaleString('en-IN') : '499')}
                  </span>
                  {offPriceNum > 0 && regPriceNum > offPriceNum && (
                    <span className="text-xs text-slate-400 line-through font-mono">
                      ₹{regPriceNum.toLocaleString('en-IN')}
                    </span>
                  )}
                </div>
              </div>

              <div
                className={`px-4 py-2 rounded-xl text-xs font-black shadow-sm flex items-center gap-1.5 ${
                  status === 'AVAILABLE'
                    ? 'bg-[#007F5F] text-white'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span>{status === 'AVAILABLE' ? 'Book Service' : 'Currently Unavailable'}</span>
              </div>
            </div>
          </div>

          {/* Salon Owner Tip Card */}
          <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 text-xs text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-amber-600" />
              <span>Real-Time Catalog Sync</span>
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              When you toggle availability or update the service price, it updates instantly in the customer storefront and appointment scheduler.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

