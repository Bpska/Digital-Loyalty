import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent } from '../../components/ui/Card';
import { API_BASE_URL, apiError } from '../../lib/api';
import { adminService } from '../../services/adminService';

const categories = {
  home: 'Home page',
  cafe: 'Cafés',
  restaurant: 'Restaurants',
  stay: 'Stays',
  grocery: 'Grocery',
  pharmacy: 'Pharmacies',
  clinic: 'Clinics',
  salon: 'Salons',
  ride: 'Rides',
};
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const maxSlides = 12;

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read the image.'));
    reader.readAsDataURL(file);
  });
}

export function CategoryBannersPage() {
  const [category, setCategory] = useState('home');

  return (
    <main className="p-6 lg:p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Category banners</h1>
        <p className="text-sm text-slate-600 mt-1">Manage the home page and category banners in the HeyLane customer app.</p>
      </div>
      <BannerEditor key={category} category={category} onCategoryChange={setCategory} />
    </main>
  );
}

function BannerEditor({ category, onCategoryChange }) {
  const [slides, setSlides] = useState([]);
  const [published, setPublished] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const [reload, setReload] = useState(0);
  const dirty = slides !== published;
  const apiBase = new URL(API_BASE_URL, window.location.origin);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotice(null);
    adminService.getCategoryBanners(category).then(({ slides }) => {
      if (!active) return;
      setSlides(slides);
      setPublished(slides);
      setLoaded(true);
    }).catch((error) => {
      if (active) setNotice({ error: apiError(error) });
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [category, reload]);

  function move(index, offset) {
    const next = [...slides];
    const target = index + offset;
    [next[index], next[target]] = [next[target], next[index]];
    setSlides(next);
  }

  function updateSlide(index, field, value) {
    setSlides(current => current.map((slide, position) => position === index ? { ...slide, [field]: value } : slide));
  }

  async function upload(event, index) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!imageTypes.includes(file.type) || file.size > 5 * 1024 * 1024) {
      setNotice({ error: 'Choose a JPEG, PNG, or WebP image up to 5 MB.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const { imageUrl } = await adminService.uploadCategoryBanner(await readImage(file));
      const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ').slice(0, 160);
      setSlides((current) => index === undefined
        ? [...current, { imageUrl, alt }]
        : current.map((slide, position) => position === index ? { ...slide, imageUrl } : slide));
    } catch (error) {
      setNotice({ error: apiError(error) });
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    setBusy(true);
    setNotice(null);
    try {
      const result = await adminService.saveCategoryBanners(category, slides);
      setSlides(result.slides);
      setPublished(result.slides);
      setNotice({ message: 'Banners published.' });
    } catch (error) {
      setNotice({ error: apiError(error) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="p-5 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Banner placement
            <select
              className="min-w-48 rounded-lg border border-slate-300 bg-white px-3 py-2"
              value={category}
              disabled={busy}
              onChange={(event) => {
                if (!dirty || window.confirm('Discard unpublished banner changes?')) onCategoryChange(event.target.value);
              }}
            >
              {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {loaded && slides.length < maxSlides && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium focus-within:ring-2 focus-within:ring-emerald-600">
              <ImagePlus size={17} aria-hidden="true" /> Add image
              <input className="sr-only" type="file" accept={imageTypes.join(',')} disabled={busy} onChange={upload} />
            </label>
          )}
        </div>
        {loading && <p role="status" className="text-sm text-slate-600">Loading banners…</p>}
        {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'text-sm text-red-700' : 'text-sm text-emerald-700'}>{notice.error || notice.message}</p>}
        {!loaded && !loading && <Button onClick={() => setReload((value) => value + 1)}>Retry</Button>}
        {loaded && <>
          <p className="text-sm text-slate-600">Use wide images around 2:1. Publish saves the display order and removals.</p>
          {slides.length === 0 && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Publishing an empty list hides this banner slider.</p>}
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {slides.map((slide, index) => (
              <li key={`${slide.imageUrl}-${index}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <img src={new URL(slide.imageUrl, apiBase).href} alt={slide.alt} className="aspect-[2.05] w-full object-cover" />
                <div className="space-y-3 p-3">
                  <label className="grid gap-1 text-sm text-slate-700">
                    Image description
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                      value={slide.alt}
                      maxLength={160}
                      disabled={busy}
                      onChange={(event) => updateSlide(index, 'alt', event.target.value)}
                    />
                  </label>
                  {category === 'home' && (
                    <>
                      {[
                        ['headline', 'Headline', 120],
                        ['subtitle', 'Supporting text', 100],
                        ['ctaLabel', 'Button label', 40],
                      ].map(([field, label, maxLength]) => (
                        <label key={field} className="grid gap-1 text-sm text-slate-700">
                          {label}
                          <input
                            className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            value={slide[field] ?? ''}
                            maxLength={maxLength}
                            disabled={busy}
                            onChange={(event) => updateSlide(index, field, event.target.value)}
                          />
                        </label>
                      ))}
                      <label className="grid gap-1 text-sm text-slate-700">
                        Button destination
                        <select
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                          value={slide.ctaDestination ?? ''}
                          disabled={busy}
                          onChange={(event) => updateSlide(index, 'ctaDestination', event.target.value)}
                        >
                          <option value="">No button</option>
                          {['cafe', 'restaurant', 'stay', 'salon'].map(value => (
                            <option key={value} value={value}>{categories[value]}</option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label="Move image earlier"><ArrowUp size={16} /></Button>
                    <Button variant="outline" disabled={busy || index === slides.length - 1} onClick={() => move(index, 1)} aria-label="Move image later"><ArrowDown size={16} /></Button>
                    <label className="cursor-pointer rounded-lg px-2 py-1 text-sm text-slate-700 focus-within:ring-2 focus-within:ring-emerald-600">
                      Replace
                      <input className="sr-only" type="file" accept={imageTypes.join(',')} disabled={busy} onChange={(event) => upload(event, index)} />
                    </label>
                    <Button variant="outline" disabled={busy} onClick={() => setSlides(slides.filter((_, position) => position !== index))} aria-label="Remove image"><Trash2 size={16} /></Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <Button disabled={!dirty || busy} onClick={publish}>Publish banners</Button>
            <Button variant="outline" disabled={!dirty || busy} onClick={() => { setSlides(published); setNotice(null); }}>Discard changes</Button>
          </div>
        </>}
      </CardContent>
    </Card>
  );
}
