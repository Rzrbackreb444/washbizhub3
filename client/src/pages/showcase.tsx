import { useState, useRef, useCallback } from "react";
import heroShowcaseBg from '@assets/big_dexter_laundromat_edited_1765730805723.jpg';
import { SEO } from "@/components/SEO";
import { EcosystemCTA } from "@/components/EcosystemCTA";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { z } from "zod";
import {
  Camera, MapPin, Search, Plus, X, Building2, Star, AtSign,
  Phone, Mail, Globe, Video, Clock, CreditCard, Wifi, Car, Wind,
  ChevronLeft, ChevronRight, Play, ExternalLink, Upload, Loader2,
  Facebook, Youtube, Twitter, Map, Eye,
} from "lucide-react";
import type { StoreShowcase } from "@shared/schema";

const US_STATES = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA",
  "ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK",
  "OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY",
];

const SPECIALTY_OPTIONS = [
  "24-Hour Operation","Wash-Dry-Fold","Pickup & Delivery","Large Capacity",
  "Luxury / Upscale","Eco-Friendly","Card System","Fully Attended",
  "Self-Service Only","Commercial Accounts","Full Remodel","Pet Friendly",
  "Alterations","Dry Cleaning","Fluff & Fold Only",
];

const AMENITY_OPTIONS = [
  { label: "Free WiFi", icon: Wifi },
  { label: "Free Parking", icon: Car },
  { label: "Air Conditioning", icon: Wind },
  { label: "Seating Area", icon: Building2 },
  { label: "Vending Machines", icon: CreditCard },
  { label: "Security Cameras", icon: Camera },
  { label: "Folding Tables", icon: Building2 },
  { label: "Children's Area", icon: Star },
  { label: "TV / Entertainment", icon: Play },
  { label: "Restrooms", icon: Building2 },
  { label: "Drive-Through Drop-Off", icon: Car },
  { label: "Night Lighting", icon: Star },
];

const PAYMENT_OPTIONS = ["Coin", "Credit / Debit Card", "App (Laundry Card)", "PayRange", "CoinMach App", "Wash Alert", "ESD", "Greenwald"];

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const PRICE_RANGES = ["$","$$","$$$","$$$$"];

const FAQS = [
  { q: "How do I submit my laundromat to the showcase?", a: "Fill out the submission form at the bottom of this page. Include photos, a description, and your store details. Submissions are reviewed by our team and published within 48 hours." },
  { q: "Is the store showcase free to join?", a: "Yes — submitting your store is completely free. Every WashBizHub community member can showcase their laundromat to the 80,000+ network at no cost." },
  { q: "How many photos and videos can I upload?", a: "You can upload up to 20 photos and add up to 5 video URLs (YouTube links). We encourage you to show your machines, seating area, exterior, and any unique features." },
  { q: "What information should I include in my showcase?", a: "Include your store name, city/state, machine counts, hours of operation, available amenities, payment methods accepted, and a compelling description of what makes your store special." },
  { q: "Can I edit my store listing after submission?", a: "Yes — email info@washbizhub.com with your store name and updates and we'll revise your listing within 24 hours." },
];

const submitShowcaseSchema = z.object({
  storeName: z.string().min(2, "Store name required"),
  ownerName: z.string().min(2, "Owner name required"),
  city: z.string().min(2, "City required"),
  state: z.string().min(2, "State required"),
  address: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  description: z.string().min(50, "Please write at least 50 characters"),
  story: z.string().optional(),
  machineCount: z.string().optional(),
  washerCount: z.string().optional(),
  dryerCount: z.string().optional(),
  sqFootage: z.string().optional(),
  yearOpened: z.string().optional(),
  priceRange: z.string().optional(),
  websiteUrl: z.string().optional(),
  instagramHandle: z.string().optional(),
  facebookUrl: z.string().optional(),
  youtubeUrl: z.string().optional(),
  twitterUrl: z.string().optional(),
  googleMapsUrl: z.string().optional(),
});
type ShowcaseFormData = z.infer<typeof submitShowcaseSchema>;

function getYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/);
  return match ? match[1] : null;
}

function PhotoUploadZone({ photos, onAdd, onRemove, onSetCover, coverImage, uploading, onUpload }: {
  photos: string[];
  onAdd: (url: string) => void;
  onRemove: (url: string) => void;
  onSetCover: (url: string) => void;
  coverImage: string;
  uploading: boolean;
  onUpload: (file: File) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      if (file.type.startsWith("image/") || file.type.startsWith("video/")) {
        await onUpload(file);
      }
    }
  }, [onUpload]);

  return (
    <div className="space-y-3">
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${dragging ? "border-[#C8A661] bg-[#C8A661]/10" : "border-white/20 hover:border-[#C8A661]/50"}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFiles(e.dataTransfer.files); }}
        data-testid="dropzone-photos"
      >
        <input ref={inputRef} type="file" multiple accept="image/*,video/*" className="hidden" onChange={e => handleFiles(e.target.files)} />
        {uploading ? (
          <div className="flex flex-col items-center gap-2 text-[#C8A661]">
            <Loader2 className="w-8 h-8 animate-spin" />
            <span className="text-sm">Uploading...</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 text-white/50">
            <Upload className="w-8 h-8" />
            <span className="text-sm font-medium text-white/80">Drop photos or videos here, or click to browse</span>
            <span className="text-xs">JPG, PNG, WebP, GIF, MP4 — up to 25MB each</span>
          </div>
        )}
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {photos.map((url, i) => (
            <div key={url} className="relative group aspect-square rounded-lg overflow-hidden border border-white/10">
              <img src={url} alt={`Photo ${i + 1}`} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                <button onClick={() => onSetCover(url)} className="text-xs bg-[#C8A661] text-black px-2 py-0.5 rounded font-medium" aria-label={url === coverImage ? "Current cover photo" : "Set as cover photo"}>
                  {url === coverImage ? "Cover" : "Set Cover"}
                </button>
                <button onClick={() => onRemove(url)} className="text-white/80 hover:text-red-400" aria-label={`Remove photo ${i + 1}`}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              {url === coverImage && (
                <div className="absolute top-1 left-1 bg-[#C8A661] text-black text-[9px] font-bold px-1.5 py-0.5 rounded">COVER</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function VideoInputs({ videos, onChange }: { videos: string[]; onChange: (v: string[]) => void }) {
  const slots = [...videos, "", "", ""].slice(0, 5);
  return (
    <div className="space-y-2">
      {slots.map((v, i) => {
        const ytId = getYouTubeId(v);
        return (
          <div key={i} className="flex gap-2 items-start">
            <div className="flex-1">
              <Input
                value={v}
                onChange={e => {
                  const next = [...slots];
                  next[i] = e.target.value;
                  onChange(next.filter(Boolean));
                }}
                placeholder={`YouTube URL ${i + 1} (optional)`}
                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 text-sm"
                data-testid={`input-video-${i}`}
              />
              {ytId && (
                <div className="mt-1 rounded overflow-hidden border border-white/10 aspect-video max-w-xs">
                  <iframe src={`https://www.youtube.com/embed/${ytId}`} className="w-full h-full" allowFullScreen title={`Video ${i + 1}`} />
                </div>
              )}
            </div>
            {v && <button onClick={() => onChange(videos.filter((_, j) => j !== i))} className="text-white/40 hover:text-white mt-2"><X className="w-4 h-4" /></button>}
          </div>
        );
      })}
    </div>
  );
}

function HoursEditor({ value, onChange }: { value: Record<string, string>; onChange: (v: Record<string, string>) => void }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {DAYS.map(day => (
        <div key={day} className="flex items-center gap-2">
          <span className="text-white/60 text-xs w-24 shrink-0">{day}</span>
          <Input
            value={value[day] || ""}
            onChange={e => onChange({ ...value, [day]: e.target.value })}
            placeholder="e.g. 6am–10pm or 24 Hours"
            className="bg-white/5 border-white/10 text-white placeholder:text-white/30 text-xs h-7"
          />
        </div>
      ))}
    </div>
  );
}

function ShowcaseCard({ store, onClick }: { store: StoreShowcase; onClick: () => void }) {
  const photos = Array.isArray(store.photos) ? store.photos : [];
  const specialties = Array.isArray(store.specialties) ? store.specialties : [];
  const videos = Array.isArray(store.videos) ? store.videos : [];
  const heroImg = store.coverImage || photos[0];

  return (
    <div
      className={`bg-white/[0.04] border rounded-xl overflow-hidden cursor-pointer transition-all hover-elevate flex flex-col ${store.featured ? "border-[#C8A661]/40" : "border-white/10"}`}
      onClick={onClick}
      data-testid={`card-showcase-${store.id}`}
    >
      <div className="aspect-video bg-[#184788]/20 relative overflow-hidden">
        {heroImg ? (
          <img src={heroImg} alt={store.storeName} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Building2 className="w-10 h-10 text-white/20" />
          </div>
        )}
        {store.featured && (
          <div className="absolute top-2 left-2 bg-[#C8A661] text-black text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1">
            <Star className="w-2.5 h-2.5" /> FEATURED
          </div>
        )}
        <div className="absolute bottom-2 right-2 flex gap-1">
          {photos.length > 0 && (
            <span className="bg-black/70 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
              <Camera className="w-2.5 h-2.5" />{photos.length}
            </span>
          )}
          {videos.length > 0 && (
            <span className="bg-black/70 text-white text-xs px-1.5 py-0.5 rounded flex items-center gap-1">
              <Video className="w-2.5 h-2.5" />{videos.length}
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex flex-col gap-2 flex-1">
        <div>
          <h3 className="text-white font-semibold text-sm leading-tight">{store.storeName}</h3>
          <p className="text-white/50 text-xs flex items-center gap-1 mt-0.5">
            <MapPin className="w-3 h-3" />{store.city}, {store.state}
          </p>
        </div>

        <p className="text-white/60 text-xs leading-relaxed line-clamp-2 flex-1">{store.description}</p>

        <div className="flex flex-wrap gap-1 mt-auto">
          {specialties.slice(0, 3).map(s => (
            <Badge key={s} variant="outline" className="text-xs border-[#C8A661]/30 text-[#C8A661]/80 py-0">{s}</Badge>
          ))}
          {specialties.length > 3 && <Badge variant="outline" className="text-xs border-white/10 text-white/40 py-0">+{specialties.length - 3}</Badge>}
        </div>

        <div className="flex items-center justify-between text-xs text-white/40 border-t border-white/5 pt-2 mt-1">
          <span>{store.machineCount ? `${store.machineCount} machines` : store.yearOpened ? `Est. ${store.yearOpened}` : store.ownerName}</span>
          {store.viewCount ? <span className="flex items-center gap-1"><Eye className="w-2.5 h-2.5" />{store.viewCount}</span> : null}
        </div>
      </div>
    </div>
  );
}

function ShowcaseDetailModal({ store, onClose }: { store: StoreShowcase; onClose: () => void }) {
  const [photoIdx, setPhotoIdx] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const photos = Array.isArray(store.photos) ? store.photos : [];
  const videos = Array.isArray(store.videos) ? store.videos : [];
  const specialties = Array.isArray(store.specialties) ? store.specialties : [];
  const amenities = Array.isArray(store.amenities) ? store.amenities : [];
  const paymentMethods = Array.isArray(store.paymentMethods) ? store.paymentMethods : [];
  const hours = store.hours && typeof store.hours === "object" ? store.hours as Record<string, string> : {};
  const heroImg = store.coverImage || photos[0];
  const queryClient = useQueryClient();

  useState(() => {
    apiRequest("POST", `/api/community/showcases/${store.id}/view`).catch(() => {});
    queryClient.invalidateQueries({ queryKey: ["/api/community/showcases"] });
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-[#0d1b35] border border-white/10 rounded-2xl w-full max-w-3xl my-4" data-testid="modal-showcase-detail">
        <div className="relative">
          {heroImg ? (
            <div className="aspect-video w-full overflow-hidden rounded-t-2xl relative cursor-pointer" onClick={() => setLightbox(true)}>
              <img src={heroImg} alt={store.storeName} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
              {photos.length > 1 && (
                <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
                  <Camera className="w-3 h-3" /> {photos.length} photos
                </div>
              )}
            </div>
          ) : (
            <div className="aspect-video w-full bg-[#184788]/20 rounded-t-2xl flex items-center justify-center">
              <Building2 className="w-16 h-16 text-white/20" />
            </div>
          )}
          <button onClick={onClose} className="absolute top-3 right-3 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors" data-testid="button-close-modal" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
          {store.featured && (
            <div className="absolute top-3 left-3 bg-[#C8A661] text-black text-xs font-bold px-2 py-1 rounded flex items-center gap-1">
              <Star className="w-3 h-3" /> FEATURED
            </div>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 p-4 overflow-x-auto">
            {photos.map((p, i) => (
              <div
                key={p}
                className={`w-16 h-16 shrink-0 rounded-lg overflow-hidden cursor-pointer border-2 transition-colors ${photoIdx === i ? "border-[#C8A661]" : "border-white/10"}`}
                onClick={() => setPhotoIdx(i)}
              >
                <img src={p} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}

        <div className="p-6 space-y-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 className="text-2xl font-bold text-white">{store.storeName}</h2>
              <p className="text-white/50 flex items-center gap-1 mt-1">
                <MapPin className="w-4 h-4" />
                {store.address ? `${store.address}, ${store.city}, ${store.state}` : `${store.city}, ${store.state}`}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {store.websiteUrl && (
                <a href={store.websiteUrl} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="border-white/20 text-white gap-1"><Globe className="w-3.5 h-3.5" /> Website</Button>
                </a>
              )}
              {store.googleMapsUrl && (
                <a href={store.googleMapsUrl} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="outline" className="border-white/20 text-white gap-1"><Map className="w-3.5 h-3.5" /> Map</Button>
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 text-sm text-white/60">
            {store.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-[#C8A661]" />{store.phone}</span>}
            {store.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-[#C8A661]" />{store.email}</span>}
            {store.yearOpened && <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5 text-[#C8A661]" />Est. {store.yearOpened}</span>}
            {store.sqFootage && <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5 text-[#C8A661]" />{store.sqFootage.toLocaleString()} sq ft</span>}
          </div>

          {(store.washerCount || store.dryerCount || store.machineCount) && (
            <div className="grid grid-cols-3 gap-3">
              {store.washerCount && (
                <div className="bg-white/[0.04] rounded-lg p-3 text-center border border-white/5">
                  <div className="text-2xl font-bold text-[#C8A661]">{store.washerCount}</div>
                  <div className="text-white/50 text-xs">Washers</div>
                </div>
              )}
              {store.dryerCount && (
                <div className="bg-white/[0.04] rounded-lg p-3 text-center border border-white/5">
                  <div className="text-2xl font-bold text-[#C8A661]">{store.dryerCount}</div>
                  <div className="text-white/50 text-xs">Dryers</div>
                </div>
              )}
              {store.machineCount && (
                <div className="bg-white/[0.04] rounded-lg p-3 text-center border border-white/5">
                  <div className="text-2xl font-bold text-[#C8A661]">{store.machineCount}</div>
                  <div className="text-white/50 text-xs">Total Machines</div>
                </div>
              )}
            </div>
          )}

          <div>
            <h3 className="text-white font-semibold mb-2">About This Store</h3>
            <p className="text-white/70 text-sm leading-relaxed">{store.description}</p>
          </div>

          {store.story && (
            <div className="bg-[#C8A661]/[0.06] border border-[#C8A661]/20 rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <Star className="w-4 h-4 text-[#C8A661]" />
                <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Owner's Story</h3>
              </div>
              <p className="text-white/75 text-sm leading-relaxed italic">"{store.story}"</p>
              <p className="text-white/40 text-xs mt-3">— {store.ownerName}</p>
            </div>
          )}

          {specialties.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-2">Specialties</h3>
              <div className="flex flex-wrap gap-2">
                {specialties.map(s => <Badge key={s} className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 border">{s}</Badge>)}
              </div>
            </div>
          )}

          {amenities.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-2">Amenities</h3>
              <div className="flex flex-wrap gap-2">
                {amenities.map(a => <Badge key={a} variant="outline" className="border-white/10 text-white/70">{a}</Badge>)}
              </div>
            </div>
          )}

          {paymentMethods.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-2 flex items-center gap-2"><CreditCard className="w-4 h-4 text-[#C8A661]" />Payment Methods</h3>
              <div className="flex flex-wrap gap-2">
                {paymentMethods.map(p => <Badge key={p} variant="outline" className="border-white/10 text-white/70">{p}</Badge>)}
              </div>
            </div>
          )}

          {Object.keys(hours).some(d => hours[d]) && (
            <div>
              <h3 className="text-white font-semibold mb-2 flex items-center gap-2"><Clock className="w-4 h-4 text-[#C8A661]" />Hours</h3>
              <div className="grid grid-cols-2 gap-1 text-sm">
                {DAYS.map(d => hours[d] ? (
                  <div key={d} className="flex justify-between text-white/70 text-xs">
                    <span className="text-white/50 w-24">{d}</span>
                    <span className="text-white/80">{hours[d]}</span>
                  </div>
                ) : null)}
              </div>
            </div>
          )}

          {videos.length > 0 && (
            <div>
              <h3 className="text-white font-semibold mb-3 flex items-center gap-2"><Video className="w-4 h-4 text-[#C8A661]" />Videos</h3>
              <div className="space-y-3">
                {videos.map((v, i) => {
                  const ytId = getYouTubeId(v);
                  if (!ytId) return null;
                  return (
                    <div key={i} className="aspect-video rounded-xl overflow-hidden border border-white/10">
                      <iframe src={`https://www.youtube.com/embed/${ytId}`} className="w-full h-full" allowFullScreen title={`Store video ${i + 1}`} />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2 border-t border-white/10">
            {store.instagramHandle && (
              <a href={`https://instagram.com/${store.instagramHandle.replace("@", "")}`} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-pink-400 transition-colors" aria-label="Instagram profile">
                <AtSign className="w-5 h-5" />
              </a>
            )}
            {store.facebookUrl && (
              <a href={store.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-blue-400 transition-colors" aria-label="Facebook page">
                <Facebook className="w-5 h-5" />
              </a>
            )}
            {store.youtubeUrl && (
              <a href={store.youtubeUrl} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-red-400 transition-colors" aria-label="YouTube channel">
                <Youtube className="w-5 h-5" />
              </a>
            )}
            {store.twitterUrl && (
              <a href={store.twitterUrl} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-sky-400 transition-colors" aria-label="Twitter profile">
                <Twitter className="w-5 h-5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {lightbox && photos.length > 0 && (
        <div className="fixed inset-0 z-[60] bg-black/95 flex items-center justify-center p-4" onClick={() => setLightbox(false)}>
          <button onClick={e => { e.stopPropagation(); setPhotoIdx(i => Math.max(0, i - 1)); }} className="absolute left-4 text-white/60 hover:text-white p-2" aria-label="Previous photo">
            <ChevronLeft className="w-8 h-8" />
          </button>
          <img src={photos[photoIdx]} alt={`Store photo ${photoIdx + 1}`} className="max-h-[85vh] max-w-full object-contain rounded-xl" onClick={e => e.stopPropagation()} />
          <button onClick={e => { e.stopPropagation(); setPhotoIdx(i => Math.min(photos.length - 1, i + 1)); }} className="absolute right-4 text-white/60 hover:text-white p-2" aria-label="Next photo">
            <ChevronRight className="w-8 h-8" />
          </button>
          <button onClick={() => setLightbox(false)} className="absolute top-4 right-4 text-white/60 hover:text-white" aria-label="Close lightbox">
            <X className="w-6 h-6" />
          </button>
          <div className="absolute bottom-4 text-white/40 text-sm">{photoIdx + 1} / {photos.length}</div>
        </div>
      )}
    </div>
  );
}

export default function StoreShowcasePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [selectedStore, setSelectedStore] = useState<StoreShowcase | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [coverImage, setCoverImage] = useState("");
  const [videos, setVideos] = useState<string[]>([]);
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [selectedPayments, setSelectedPayments] = useState<string[]>([]);
  const [hours, setHours] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: showcases = [] } = useQuery<StoreShowcase[]>({
    queryKey: ["/api/community/showcases"],
  });

  const form = useForm<ShowcaseFormData>({
    resolver: zodResolver(submitShowcaseSchema),
    defaultValues: { storeName: "", ownerName: "", city: "", state: "", description: "" },
  });

  const submitMutation = useMutation({
    mutationFn: (data: ShowcaseFormData) => {
      const payload = {
        ...data,
        photos,
        coverImage: coverImage || photos[0] || "",
        videos: videos.filter(Boolean),
        specialties: selectedSpecialties,
        amenities: selectedAmenities,
        paymentMethods: selectedPayments,
        hours,
        machineCount: data.machineCount ? parseInt(data.machineCount) : undefined,
        washerCount: data.washerCount ? parseInt(data.washerCount) : undefined,
        dryerCount: data.dryerCount ? parseInt(data.dryerCount) : undefined,
        sqFootage: data.sqFootage ? parseInt(data.sqFootage) : undefined,
        yearOpened: data.yearOpened ? parseInt(data.yearOpened) : undefined,
      };
      return apiRequest("POST", "/api/community/showcases", payload);
    },
    onSuccess: () => {
      toast({ title: "Store submitted!", description: "We'll get it published within 48 hours. The community is going to love seeing what you've built." });
      queryClient.invalidateQueries({ queryKey: ["/api/community/showcases"] });
      form.reset();
      setPhotos([]); setCoverImage(""); setVideos([]); setSelectedSpecialties([]);
      setSelectedAmenities([]); setSelectedPayments([]); setHours({});
      setShowForm(false);
    },
    onError: () => toast({ title: "Error", description: "Failed to submit. Please try again.", variant: "destructive" }),
  });

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const resp = await fetch("/api/community/upload", { method: "POST", body: formData });
      if (!resp.ok) throw new Error("Upload failed");
      const { url } = await resp.json();
      setPhotos(prev => {
        const next = [...prev, url];
        if (!coverImage) setCoverImage(url);
        return next;
      });
    } catch {
      toast({ title: "Upload failed", description: "Could not upload file. Please try again.", variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const toggle = (arr: string[], setArr: (v: string[]) => void, val: string) =>
    setArr(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]);

  const filtered = showcases.filter(s => {
    if (stateFilter !== "all" && s.state !== stateFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return s.storeName.toLowerCase().includes(q) || s.city.toLowerCase().includes(q) || (s.description ?? "").toLowerCase().includes(q);
    }
    return true;
  });

  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": "Laundromat Store Showcase — WashBizHub",
    "description": "Browse laundromats from owners across the US. Photos, videos, hours, amenities and more.",
    "url": "https://washbizhub.com/showcase",
    "mainEntity": {
      "@type": "FAQPage",
      "mainEntity": FAQS.map(f => ({ "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } })),
    },
  });

  return (
    <>
      <SEO
        title="Laundromat Store Showcase — Photos, Videos & Details"
        description="Browse real laundromat stores with photos, videos, hours, and amenities. Show off your store to industry pros. Free to submit."
        canonicalUrl="https://washbizhub.com/showcase"
        keywords={["laundromat showcase","laundromat photos","laundromat store gallery","laundromat interior","laundromat community"]}
        ogType="website"
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />

      <div className="min-h-screen bg-[#09152B]">
        <div className="relative border-b border-white/10 py-16 overflow-hidden">
          <div className="absolute inset-0 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${heroShowcaseBg})` }} />
          <div className="absolute inset-0 bg-[#09152B]/90" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09152B] via-transparent to-[#09152B]/60" />
          <div className="max-w-6xl mx-auto px-4 text-center relative z-10">
            <Badge className="bg-[#C8A661]/20 text-[#C8A661] border-[#C8A661]/30 border mb-4">
              Community Pride — Not a Sales Page
            </Badge>
            <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
              Proud of What You Built?<br />
              <span className="text-[#C8A661]">Show It Off.</span>
            </h1>
            <p className="text-white/60 text-lg max-w-2xl mx-auto mb-4">
              This has nothing to do with selling. It's for owners who worked hard, built something they're proud of,
              and want the WashBizHub WashBizHub community to see it.
            </p>
            <p className="text-white/40 text-sm max-w-xl mx-auto mb-8">
              Photos, videos, your story, your machines — put your store on the map.
            </p>

            <div className="flex flex-wrap justify-center gap-6 mb-10 text-sm">
              <div className="flex items-center gap-2 text-white/60">
                <span className="w-6 h-6 rounded-full bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                  <Star className="w-3 h-3 text-[#C8A661]" />
                </span>
                100% free to post
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <span className="w-6 h-6 rounded-full bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                  <Eye className="w-3 h-3 text-[#C8A661]" />
                </span>
                Seen by 80,000+ operators
              </div>
              <div className="flex items-center gap-2 text-white/60">
                <span className="w-6 h-6 rounded-full bg-[#C8A661]/20 flex items-center justify-center shrink-0">
                  <Building2 className="w-3 h-3 text-[#C8A661]" />
                </span>
                No "for sale" pressure
              </div>
            </div>

            <Button
              onClick={() => setShowForm(!showForm)}
              className="bg-[#C8A661] text-black font-bold px-8 py-3 text-base"
              data-testid="button-submit-store"
            >
              <Plus className="w-4 h-4 mr-2" /> Show Off My Store
            </Button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
          {showForm && (
            <div id="submit-form" className="bg-[#0d1b35] border border-white/10 rounded-2xl p-6 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-white">Show Off Your Laundromat</h2>
                  <p className="text-white/50 text-sm mt-1">Share what you've built with the community. No sales pitch needed.</p>
                </div>
                <Badge className="bg-green-500/15 text-green-400 border-green-500/30 border shrink-0">
                  Not for sale — just for community
                </Badge>
              </div>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(d => submitMutation.mutate(d))} className="space-y-8">

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Store Information</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="storeName" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Store Name *</FormLabel>
                          <FormControl><Input {...field} placeholder="e.g. Downtown Coin Laundry" className="bg-white/5 border-white/10 text-white" data-testid="input-store-name" /></FormControl>
                          <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="ownerName" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Your Name *</FormLabel>
                          <FormControl><Input {...field} placeholder="First and last name" className="bg-white/5 border-white/10 text-white" data-testid="input-owner-name" /></FormControl>
                          <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="city" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">City *</FormLabel>
                          <FormControl><Input {...field} placeholder="City" className="bg-white/5 border-white/10 text-white" /></FormControl>
                          <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="state" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">State *</FormLabel>
                          <FormControl>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <SelectTrigger className="bg-white/5 border-white/10 text-white" data-testid="select-state">
                                <SelectValue placeholder="Select state" />
                              </SelectTrigger>
                              <SelectContent className="bg-[#0d1b35] border-white/10 max-h-60">
                                {US_STATES.map(s => <SelectItem key={s} value={s} className="text-white">{s}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="address" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Street Address</FormLabel>
                          <FormControl><Input {...field} placeholder="123 Main St" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="yearOpened" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Year Opened</FormLabel>
                          <FormControl><Input {...field} type="number" placeholder="e.g. 2018" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Contact & Social</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="phone" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Phone</FormLabel>
                          <FormControl><Input {...field} placeholder="(555) 000-0000" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="email" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Email</FormLabel>
                          <FormControl><Input {...field} type="email" placeholder="you@example.com" className="bg-white/5 border-white/10 text-white" /></FormControl>
                          <FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="websiteUrl" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Website</FormLabel>
                          <FormControl><Input {...field} placeholder="https://yourlaundromat.com" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="googleMapsUrl" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Google Maps Link</FormLabel>
                          <FormControl><Input {...field} placeholder="https://maps.google.com/..." className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="instagramHandle" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Instagram Handle</FormLabel>
                          <FormControl><Input {...field} placeholder="@yourstore" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="facebookUrl" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Facebook Page URL</FormLabel>
                          <FormControl><Input {...field} placeholder="https://facebook.com/..." className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="youtubeUrl" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">YouTube Channel URL</FormLabel>
                          <FormControl><Input {...field} placeholder="https://youtube.com/..." className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="twitterUrl" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Twitter / X URL</FormLabel>
                          <FormControl><Input {...field} placeholder="https://twitter.com/..." className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Photos & Videos</h3>
                    <p className="text-white/40 text-sm">Upload up to 20 photos. First photo becomes the cover unless you set one manually.</p>
                    <PhotoUploadZone
                      photos={photos}
                      onAdd={url => setPhotos(p => [...p, url])}
                      onRemove={url => setPhotos(p => p.filter(x => x !== url))}
                      onSetCover={setCoverImage}
                      coverImage={coverImage}
                      uploading={uploading}
                      onUpload={handleUpload}
                    />
                    <div>
                      <p className="text-white/70 text-sm font-medium mb-2">YouTube Video Links (up to 5)</p>
                      <VideoInputs videos={videos} onChange={setVideos} />
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Store Details</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <FormField control={form.control} name="washerCount" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Washers</FormLabel>
                          <FormControl><Input {...field} type="number" placeholder="0" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="dryerCount" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Dryers</FormLabel>
                          <FormControl><Input {...field} type="number" placeholder="0" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="machineCount" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Total Machines</FormLabel>
                          <FormControl><Input {...field} type="number" placeholder="0" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="sqFootage" render={({ field }) => (
                        <FormItem><FormLabel className="text-white/70">Sq Footage</FormLabel>
                          <FormControl><Input {...field} type="number" placeholder="0" className="bg-white/5 border-white/10 text-white" /></FormControl></FormItem>
                      )} />
                    </div>
                    <div>
                      <p className="text-white/70 text-sm font-medium mb-2">Price Range</p>
                      <div className="flex gap-2">
                        {PRICE_RANGES.map(p => (
                          <button key={p} type="button" onClick={() => form.setValue("priceRange", p)}
                            className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${form.watch("priceRange") === p ? "bg-[#C8A661] text-black border-[#C8A661]" : "border-white/10 text-white/60 hover:border-white/30"}`}>
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Specialties</h3>
                    <div className="flex flex-wrap gap-2">
                      {SPECIALTY_OPTIONS.map(s => (
                        <button key={s} type="button" onClick={() => toggle(selectedSpecialties, setSelectedSpecialties, s)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${selectedSpecialties.includes(s) ? "bg-[#C8A661] text-black border-[#C8A661]" : "border-white/10 text-white/60 hover:border-white/30"}`}
                          data-testid={`button-specialty-${s.toLowerCase().replace(/\s+/g, "-")}`}>
                          {s}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Amenities</h3>
                    <div className="flex flex-wrap gap-2">
                      {AMENITY_OPTIONS.map(({ label }) => (
                        <button key={label} type="button" onClick={() => toggle(selectedAmenities, setSelectedAmenities, label)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${selectedAmenities.includes(label) ? "bg-[#C8A661] text-black border-[#C8A661]" : "border-white/10 text-white/60 hover:border-white/30"}`}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Payment Methods Accepted</h3>
                    <div className="flex flex-wrap gap-2">
                      {PAYMENT_OPTIONS.map(p => (
                        <button key={p} type="button" onClick={() => toggle(selectedPayments, setSelectedPayments, p)}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${selectedPayments.includes(p) ? "bg-[#C8A661] text-black border-[#C8A661]" : "border-white/10 text-white/60 hover:border-white/30"}`}>
                          {p}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Hours of Operation</h3>
                    <HoursEditor value={hours} onChange={setHours} />
                  </section>

                  <section className="space-y-4">
                    <h3 className="text-[#C8A661] font-semibold text-sm uppercase tracking-wider">Description & Story</h3>
                    <FormField control={form.control} name="description" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/70">Store Description * <span className="text-white/30 font-normal">(min 50 characters)</span></FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={4} placeholder="Tell the community about your laundromat — what makes it special, what services you offer, who your customers are..." className="bg-white/5 border-white/10 text-white" data-testid="textarea-description" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="story" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-white/70">Your Story <span className="text-white/30 font-normal">— the most read part of any showcase</span></FormLabel>
                        <FormControl>
                          <Textarea {...field} rows={4} placeholder="Why did you open this place? What makes it yours? Took you years to build — tell people about it. Even a few sentences is enough." className="bg-white/5 border-white/10 text-white" />
                        </FormControl>
                      </FormItem>
                    )} />
                  </section>

                  <div className="flex gap-3 pt-4 border-t border-white/10">
                    <Button type="submit" disabled={submitMutation.isPending} className="bg-[#C8A661] text-black font-bold px-8" data-testid="button-submit-form">
                      {submitMutation.isPending ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Publishing...</> : "Show Off My Store"}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="border-white/20 text-white">Cancel</Button>
                  </div>
                </form>
              </Form>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
              <Input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search stores by name, city, or description..."
                className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-white/30"
                data-testid="input-search"
              />
            </div>
            <Select value={stateFilter} onValueChange={setStateFilter}>
              <SelectTrigger className="w-full sm:w-40 bg-white/5 border-white/10 text-white" data-testid="select-state-filter">
                <SelectValue placeholder="All States" />
              </SelectTrigger>
              <SelectContent className="bg-[#0d1b35] border-white/10 max-h-60">
                <SelectItem value="all" className="text-white">All States</SelectItem>
                {US_STATES.map(s => <SelectItem key={s} value={s} className="text-white">{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-20 text-white/40">
              <Building2 className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">No stores found yet</p>
              <p className="text-sm mt-1">Be the first to submit your laundromat to the community showcase!</p>
              <Button onClick={() => setShowForm(true)} className="mt-6 bg-[#C8A661] text-black font-bold">Submit Your Store</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map(store => (
                <ShowcaseCard key={store.id} store={store} onClick={() => setSelectedStore(store)} />
              ))}
            </div>
          )}

          <section className="border-t border-white/10 pt-10">
            <h2 className="text-2xl font-bold text-white mb-6">Frequently Asked Questions</h2>
            <div className="space-y-4">
              {FAQS.map((faq, i) => (
                <div key={i} className="bg-white/[0.03] border border-white/5 rounded-xl p-5">
                  <h3 className="text-white font-semibold mb-2">{faq.q}</h3>
                  <p className="text-white/60 text-sm leading-relaxed">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      <EcosystemCTA context="showcase" title="Grow Your Business" subtitle="Score locations, find equipment, hire techs, connect with the community — all in one platform." />

      {selectedStore && <ShowcaseDetailModal store={selectedStore} onClose={() => setSelectedStore(null)} />}
    </>
  );
}
