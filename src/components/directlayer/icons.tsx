import { ReactNode } from "react";
import {
  Search, SendHorizonal, Sparkles, Check, ChevronDown, List, Heart, Radar,
  Users, Settings, FileText, Globe, Loader, ArrowUp, ArrowUpLeft, ArrowUpRight, ArrowDownRight, Shield, GripVertical,
  CheckCircle, Circle, CirclePlay, Paperclip, ChevronRight, Mic, Building2,
  Home, Bug, Store, MapPin, Handshake, X, ChevronLeft, Pencil, Star, Clock, Calendar, AlertCircle, Plus,
  Martini, Croissant, Utensils, Dumbbell, Backpack, Navigation, Copy, Download,
  Info, Share2, MessageSquare, Bookmark, ThumbsDown, Mail, Phone, Activity, Map, SlidersHorizontal, Link2,
  LayoutDashboard, ArrowDown, Lock, ChevronsUpDown, ChevronUp,
  Building, SquareParking, ShoppingBag, Trees, Package, Users2, Boxes
} from "lucide-react";

// Cowork icon (custom, not in lucide)
const CoworkIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2"/>
    <path d="M16 3h-8l-2 4h12Z"/>
    <path d="M12 11v4"/><path d="M8 11v4"/><path d="M16 11v4"/>
  </svg>
);

// WhatsApp brand glyph (simplified single-path mark)
const WhatsAppIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.149-.197.298-.767.967-.94 1.165-.173.198-.347.223-.644.074-.297-.148-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.71.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884zm8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
  </svg>
);

type IconFn = (size?: number) => ReactNode;

export const Icons: Record<string, IconFn> = {
  search: (s = 16) => <Search size={s} />,
  send: (s = 16) => <SendHorizonal size={s} />,
  sparkles: (s = 16) => <Sparkles size={s} />,
  check: (s = 16) => <Check size={s} />,
  chevDown: (s = 16) => <ChevronDown size={s} />,
  chevUp: (s = 16) => <ChevronUp size={s} />,
  list: (s = 16) => <List size={s} />,
  heart: (s = 16) => <Heart size={s} />,
  radar: (s = 16) => <Radar size={s} />,
  users: (s = 16) => <Users size={s} />,
  settings: (s = 16) => <Settings size={s} />,
  file: (s = 16) => <FileText size={s} />,
  globe: (s = 16) => <Globe size={s} />,
  loader: (s = 16) => <Loader size={s} style={{ animation: "spin 1s linear infinite" }} />,
  arrowUp: (s = 16) => <ArrowUp size={s} />,
  arrowDown: (s = 16) => <ArrowDown size={s} />,
  sort: (s = 16) => <ChevronsUpDown size={s} />,
  lock: (s = 16) => <Lock size={s} />,
  arrowUpLeft: (s = 16) => <ArrowUpLeft size={s} />,
  arrowUpRight: (s = 16) => <ArrowUpRight size={s} />,
  plus: (s = 16) => <Plus size={s} />,
  arrowDownRight: (s = 16) => <ArrowDownRight size={s} />,
  shield: (s = 16) => <Shield size={s} />,
  grip: (s = 16) => <GripVertical size={s} />,
  checkCircle: (s = 16) => <CheckCircle size={s} />,
  circle: (s = 16) => <Circle size={s} />,
  circlePlay: (s = 16) => <CirclePlay size={s} />,
  paperclip: (s = 16) => <Paperclip size={s} />,
  chevRight: (s = 16) => <ChevronRight size={s} />,
  mic: (s = 16) => <Mic size={s} />,
  building: (s = 16) => <Building2 size={s} />,
  buildingApt: (s = 16) => <Building size={s} />,
  parking: (s = 16) => <SquareParking size={s} />,
  shoppingBag: (s = 16) => <ShoppingBag size={s} />,
  trees: (s = 16) => <Trees size={s} />,
  package: (s = 16) => <Package size={s} />,
  boxes: (s = 16) => <Boxes size={s} />,
  users2: (s = 16) => <Users2 size={s} />,
  cowork: (s = 16) => <CoworkIcon size={s} />,
  home: (s = 16) => <Home size={s} />,
  bug: (s = 16) => <Bug size={s} />,
  store: (s = 16) => <Store size={s} />,
  mapPin: (s = 16) => <MapPin size={s} />,
  handshake: (s = 16) => <Handshake size={s} />,
  x: (s = 16) => <X size={s} />,
  chevLeft: (s = 16) => <ChevronLeft size={s} />,
  edit: (s = 16) => <Pencil size={s} />,
  star: (s = 16) => <Star size={s} />,
  clock: (s = 16) => <Clock size={s} />,
  calendar: (s = 16) => <Calendar size={s} />,
  budget: (s = 16) => <span style={{ fontSize: s * 0.75, fontWeight: 700 }}>€</span>,
  alertCircle: (s = 16) => <AlertCircle size={s} />,
  cocktail: (s = 16) => <Martini size={s} />,
  bread: (s = 16) => <Croissant size={s} />,
  fork: (s = 16) => <Utensils size={s} />,
  dumbbell: (s = 16) => <Dumbbell size={s} />,
  backpack: (s = 16) => <Backpack size={s} />,
  location: (s = 16) => <Navigation size={s} />,
  copy: (s = 16) => <Copy size={s} />,
  download: (s = 16) => <Download size={s} />,
  info: (s = 16) => <Info size={s} />,
  share: (s = 16) => <Share2 size={s} />,
  message: (s = 16) => <MessageSquare size={s} />,
  bookmark: (s = 16) => <Bookmark size={s} />,
  thumbsDown: (s = 16) => <ThumbsDown size={s} />,
  activity: (s = 16) => <Activity size={s} />,
  map: (s = 16) => <Map size={s} />,
  sliders: (s = 16) => <SlidersHorizontal size={s} />,
  mail: (s = 16) => <Mail size={s} />,
  phone: (s = 16) => <Phone size={s} />,
  link: (s = 16) => <Link2 size={s} />,
  whatsapp: (s = 16) => <WhatsAppIcon size={s} />,
  layoutDashboard: (s = 16) => <LayoutDashboard size={s} />,
};
