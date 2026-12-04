"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { subscribeToLiveEvents, broadcastLiveEvent } from "@/lib/realtime";

import {
  Category,
  Coupon,
  CustomerReview,
  CustomTag,
  DeliveryZone,
  ItemVariant,
  MenuItem,
  OptionGroup,
  OptionItem,
  Order,
  PromoBanner,
  RestaurantSettings,
  Table,
  StaffUser,
  AdminRole,
} from "@/types";
import { PromoDishBanner } from "@/components/PromoDishBanner";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { StaffManagementTab } from "@/components/admin/StaffManagementTab";
import { ThemeSync } from "@/components/ThemeSync";
import { NumericInput } from "@/components/ui/NumericInput";
import { cleanNumberString } from "@/lib/numbers";
import { FoodImage, cleanImageUrl } from "@/components/ui/FoodImage";
import { compressImage } from "@/lib/imageCompression";
import {
  BarChart3,
  UtensilsCrossed,
  QrCode,
  Tag,
  Settings,
  Plus,
  Trash2,
  Bike,
  Edit,
  Save,
  Download,
  Printer,
  FileSpreadsheet,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Clock,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Eye,
  Percent,
  Layers,
  Palette,
  Image as ImageIcon,
  Check,
  ChevronDown,
  X,
  UploadCloud,
  Loader2,
  Calendar,
  ArrowUpRight,
  PieChart,
  Award,
  Users,
  ChefHat,
  Filter,
  CheckCircle,
  XCircle,
  Flame,
  MapPin,
  Gift,
  Star,
  MessageSquare,
  ThumbsUp,
  Menu,
  Megaphone,
  Copy,
  Navigation,
  LocateFixed,
  Calculator,
  Compass,
  Lock,
  LogOut,
  Key,
  Shield,
  ExternalLink,
  Monitor,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<
    | "analytics"
    | "menu"
    | "categories"
    | "tables"
    | "offers"
    | "branding"
    | "settings"
    | "delivery"
    | "reviews"
    | "banners"
    | "tags"
    | "staff"
  >("analytics");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Authentication & Staff User State
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);

  const [settings, setSettings] = useState<RestaurantSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [reviewFilter, setReviewFilter] = useState<number | "all">("all");
  const [isLoadingReviews, setIsLoadingReviews] = useState(false);
  const [analyticsRange, setAnalyticsRange] = useState<"today" | "week" | "month" | "all">("all");
  const [mountedTime, setMountedTime] = useState<number | null>(null);

  // Offers & Coupons state
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [isNewCoupon, setIsNewCoupon] = useState(false);
  const [isSavingCoupon, setIsSavingCoupon] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Tags state
  const [editingTag, setEditingTag] = useState<CustomTag | null>(null);
  const [isNewTag, setIsNewTag] = useState(false);

  // Delivery Zones state
  const [newZoneNameAr, setNewZoneNameAr] = useState("");
  const [newZoneFee, setNewZoneFee] = useState<number>(2000);
  const [newZoneMinOrder, setNewZoneMinOrder] = useState<number>(0);
  const [newZoneTime, setNewZoneTime] = useState("30-45 دقيقة");
  const [showAddZoneModal, setShowAddZoneModal] = useState(false);
  const [editingZone, setEditingZone] = useState<DeliveryZone | null>(null);

  // Delivery Distance & Location state
  const [gettingAdminLocation, setGettingAdminLocation] = useState(false);
  const [adminLocationSuccess, setAdminLocationSuccess] = useState(false);
  const [testDistanceKm, setTestDistanceKm] = useState<number>(5);

  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [bannerSavedSuccess, setBannerSavedSuccess] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "item" | "logo" | "banner" | "category"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // Auto-compress on client to guarantee fast upload and bypass Vercel limits
      const processedFile = await compressImage(file);
      const formData = new FormData();
      formData.append("file", processedFile);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.url) {
        if (target === "item") {
          setEditingItem((prev) => (prev ? { ...prev, imageUrl: data.url } : prev));
          if (editingItem?.id) {
            setMenuItems((prev) =>
              prev.map((i) => (i.id === editingItem.id ? { ...i, imageUrl: data.url } : i))
            );
            // Immediately sync to backend so the image is permanently stored even if page refreshed
            if (!isNewItem) {
              fetch(`/api/menu/${editingItem.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ imageUrl: data.url }),
              }).catch(console.error);
            }
          }
        } else if (target === "logo") {
          setSettings((prev) => (prev ? { ...prev, logoUrl: data.url } : prev));
        } else if (target === "banner") {
          setSettings((prev) => {
            if (!prev) return prev;
            const currentBanner = prev.promoBanner || {
              id: "promo-dish-1",
              isActive: true,
              title: "طبق جديد مميز في قائمتنا! ✨",
            };
            return {
              ...prev,
              promoBanner: {
                ...currentBanner,
                imageUrl: data.url,
              },
            };
          });
        } else if (target === "category") {
          setEditingCategory((prev) => (prev ? { ...prev, imageUrl: data.url } : prev));
          if (!isNewCategory && editingCategory?.id) {
            const updatedCats = categories.map((c) =>
              c.id === editingCategory.id ? { ...c, imageUrl: data.url } : c
            );
            setCategories(updatedCats);
            // Immediately persist category cover image so it survives page refresh even before clicking Save
            fetch("/api/categories", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(updatedCats),
            }).catch(console.error);
          }
        }
        flashMessage("تم رفع الصورة إلى Supabase Storage بنجاح! ✓");
      } else {
        alert(data.error || "فشل رفع الصورة، يرجى المحاولة بصورة أصغر أو بصيغة JPG/PNG");
      }
    } catch (err) {
      console.error(err);
      alert("تعذر رفع الصورة، تأكد من اتصال الإنترنت");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // QR Modal
  const [qrModalTable, setQrModalTable] = useState<Table | null>(null);
  const [qrModalCustom, setQrModalCustom] = useState<{
    title: string;
    subtitle: string;
    description: string;
    filename: string;
    url: string;
  } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Edit / Add Item Comprehensive Modal
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isNewItem, setIsNewItem] = useState(false);

  // Menu Items Reordering & Category Filter State
  const [selectedMenuCategory, setSelectedMenuCategory] = useState<string>("all");
  const [selectedMenuSubcategory, setSelectedMenuSubcategory] = useState<string>("all");
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);
  const [isSavingOrder, setIsSavingOrder] = useState<boolean>(false);
  const [orderSaveSuccess, setOrderSaveSuccess] = useState<boolean>(false);

  // Category Edit / Add Modal
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isNewCategory, setIsNewCategory] = useState(false);
  const [newSubcategoryInput, setNewSubcategoryInput] = useState<string>("");

  // Category Reordering Drag & Drop State
  const [draggedCatId, setDraggedCatId] = useState<string | null>(null);
  const [dragOverCatId, setDragOverCatId] = useState<string | null>(null);
  const [isSavingCatOrder, setIsSavingCatOrder] = useState<boolean>(false);
  const [catOrderSaveSuccess, setCatOrderSaveSuccess] = useState<boolean>(false);

  // New Table
  const [newTableNumber, setNewTableNumber] = useState("");
  const [newTableSection, setNewTableSection] = useState<Table["section"]>("صالة");

  // New Coupon
  const [newCouponCode, setNewCouponCode] = useState("");
  const [newCouponType, setNewCouponType] = useState<"percent" | "fixed">("percent");
  const [newCouponValue, setNewCouponValue] = useState("");
  const [newCouponMin, setNewCouponMin] = useState("");

  const fetchReviews = async () => {
    setIsLoadingReviews(true);
    try {
      const res = await fetch("/api/reviews");
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingReviews(false);
    }
  };

  const fetchData = async () => {
    try {
      const [setRes, catRes, menuRes, tblRes, ordRes, revRes, cpnRes] = await Promise.all([
        fetch("/api/settings"),
        fetch("/api/categories"),
        fetch("/api/menu"),
        fetch("/api/tables"),
        fetch("/api/orders"),
        fetch("/api/reviews"),
        fetch("/api/coupons"),
      ]);
      const [setData, catData, menuData, tblData, ordData, revData, cpnData] = await Promise.all([
        setRes.json(),
        catRes.json(),
        menuRes.json(),
        tblRes.json(),
        ordRes.json(),
        revRes.json(),
        cpnRes.ok ? cpnRes.json() : [],
      ]);
      setSettings(setData);
      setCategories(catData);
      setMenuItems(
        Array.isArray(menuData)
          ? [...menuData].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
          : []
      );
      setTables(tblData.tables || []);
      setOrders(ordData);
      setReviews(Array.isArray(revData) ? revData : []);
      setCoupons(Array.isArray(cpnData) ? cpnData : []);
    } catch (e) {
      console.error(e);
    }
  };

  // Coupon Actions
  const handleOpenAddCoupon = () => {
    setEditingCoupon({
      code: "",
      type: "percent",
      value: 15,
      minOrderValue: 0,
      isActive: true,
      description: "",
    });
    setIsNewCoupon(true);
  };

  const handleOpenEditCoupon = (coupon: Coupon) => {
    setEditingCoupon({ ...coupon });
    setIsNewCoupon(false);
  };

  const handleSaveCoupon = async () => {
    if (!editingCoupon || !editingCoupon.code.trim()) {
      alert("يرجى إدخال كود الخصم");
      return;
    }
    if (editingCoupon.value <= 0) {
      alert("قيمة الخصم يجب أن تكون أكبر من صفر");
      return;
    }

    setIsSavingCoupon(true);
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingCoupon),
      });
      if (res.ok) {
        const saved = await res.json();
        setCoupons((prev) => {
          const idx = prev.findIndex((c) => c.code.toUpperCase() === saved.code.toUpperCase());
          if (idx >= 0) {
            const updated = [...prev];
            updated[idx] = saved;
            return updated;
          }
          return [...prev, saved];
        });
        setEditingCoupon(null);
        flashMessage("تم حفظ وتحديث كود الخصم بنجاح! ✓");
      } else {
        const err = await res.json();
        alert(err.error || "فشل حفظ كود الخصم");
      }
    } catch (e) {
      console.error(e);
      alert("تعذر الاتصال بالخادم لحفظ الكود");
    } finally {
      setIsSavingCoupon(false);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    if (!confirm(`هل أنت متأكد من حذف كود الخصم (${code})؟`)) return;
    try {
      const res = await fetch(`/api/coupons?code=${encodeURIComponent(code)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c.code.toUpperCase() !== code.toUpperCase()));
        flashMessage("تم حذف كود الخصم بنجاح! ✓");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleCouponActive = async (coupon: Coupon) => {
    const updated = { ...coupon, isActive: !coupon.isActive };
    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        const saved = await res.json();
        setCoupons((prev) =>
          prev.map((c) => (c.code.toUpperCase() === saved.code.toUpperCase() ? saved : c))
        );
        flashMessage(`تم ${saved.isActive ? "تفعيل" : "إيقاف"} كود الخصم بنجاح! ✓`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCopyCode = (code: string) => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    }
  };

  const fetchLiveOrdersAndTables = async () => {
    try {
      const [tblRes, ordRes] = await Promise.all([
        fetch("/api/tables"),
        fetch("/api/orders"),
      ]);
      const [tblData, ordData] = await Promise.all([
        tblRes.json(),
        ordRes.json(),
      ]);
      setTables(tblData.tables || []);
      setOrders(ordData);
    } catch (e) {
      console.error(e);
    }
  };

  // Staff Accounts and Auth helpers
  const fetchStaffUsers = async () => {
    try {
      const res = await fetch("/api/staff");
      if (res.ok) {
        const data = await res.json();
        setStaffUsers(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error("Failed to load staff users:", e);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    setCurrentUser(null);
  };

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (data?.user) {
        setCurrentUser(data.user);
        if (data.user.role === "editor") {
          setActiveTab("menu");
        } else {
          fetchStaffUsers();
        }
        await fetchData();
      } else {
        setCurrentUser(null);
        // Preload settings for logo/name on login card
        try {
          const sRes = await fetch("/api/settings");
          if (sRes.ok) {
            const sData = await sRes.json();
            setSettings(sData);
          }
        } catch {}
      }
    } catch {
      setCurrentUser(null);
    } finally {
      setIsAuthChecking(false);
    }
  };

  useEffect(() => {
    setMountedTime(Date.now());
    checkAuth();

    // Supabase Realtime WebSocket subscription (<100ms instant updates)
    const unsubscribe = subscribeToLiveEvents((event, payload) => {
      if (
        event === "new_order" ||
        event === "order_status_changed" ||
        event === "table_updated" ||
        event === "waiter_called" ||
        event === "waiter_dismissed"
      ) {
        fetchLiveOrdersAndTables();
      } else if (event === "new_review") {
        fetchReviews();
      } else if (event === "menu_updated") {
        if (payload && payload.deleted && payload.id) {
          setMenuItems((prev) => prev.filter((i) => i.id !== payload.id));
        } else if (Array.isArray(payload)) {
          setMenuItems(payload);
        } else if (payload && payload.id) {
          setMenuItems((prev) => {
            const exists = prev.some((i) => i.id === payload.id);
            return exists
              ? prev.map((i) => (i.id === payload.id ? { ...i, ...payload } : i))
              : [...prev, payload];
          });
        }
      }
    });

    // Background poll every 5 seconds for orders and tables ONLY (prevents overwriting settings inputs)
    const interval = setInterval(() => {
      fetchLiveOrdersAndTables();
    }, 5000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, []);


  const flashMessage = (msg: string) => {
    setSaveSuccessMsg(msg);
    setTimeout(() => setSaveSuccessMsg(null), 3000);
  };

  // Save Settings & Branding
  const handleSaveSettings = async (e?: React.FormEvent, customSettings?: RestaurantSettings) => {
    if (e) e.preventDefault();
    const target = customSettings || settings;
    if (!target || isSavingSettings) return;
    setIsSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(target),
      });
      if (res.ok) {
        const saved = await res.json();
        setSettings(saved);
        flashMessage("تم حفظ وتحديث الإعدادات بنجاح! ✓");
        setBannerSavedSuccess(true);
        setTimeout(() => setBannerSavedSuccess(false), 3500);
      } else {
        alert("حدث خطأ أثناء حفظ الإعدادات، يرجى المحاولة ثانية");
      }
    } catch (e) {
      console.error(e);
      alert("تعذر الاتصال بالخادم لحفظ الإعدادات");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Delivery Zone Helpers
  const handleOpenAddZone = () => {
    setEditingZone(null);
    setNewZoneNameAr("");
    setNewZoneFee(2000);
    setNewZoneMinOrder(0);
    setNewZoneTime("30-45 دقيقة");
    setShowAddZoneModal(true);
  };

  const handleOpenEditZone = (zone: DeliveryZone) => {
    setEditingZone(zone);
    setNewZoneNameAr(zone.nameAr);
    setNewZoneFee(zone.fee);
    setNewZoneMinOrder(zone.minOrder || 0);
    setNewZoneTime(zone.estimatedTime || "30-45 دقيقة");
    setShowAddZoneModal(true);
  };

  const handleSaveZoneModal = async () => {
    if (!settings || !newZoneNameAr.trim()) return;

    let updatedZones: DeliveryZone[];
    if (editingZone) {
      updatedZones = (settings.deliveryZones || []).map((z) =>
        z.id === editingZone.id
          ? {
              ...z,
              nameAr: newZoneNameAr.trim(),
              nameEn: newZoneNameAr.trim(),
              fee: Number(newZoneFee) || 0,
              minOrder: Number(newZoneMinOrder) || 0,
              estimatedTime: newZoneTime.trim() || "30-45 دقيقة",
            }
          : z
      );
    } else {
      const newZone: DeliveryZone = {
        id: "zone-" + Date.now(),
        nameAr: newZoneNameAr.trim(),
        nameEn: newZoneNameAr.trim(),
        fee: Number(newZoneFee) || 0,
        minOrder: Number(newZoneMinOrder) || 0,
        estimatedTime: newZoneTime.trim() || "30-45 دقيقة",
        isActive: true,
      };
      updatedZones = [...(settings.deliveryZones || []), newZone];
    }

    const updatedSettings = { ...settings, deliveryZones: updatedZones };
    setSettings(updatedSettings);
    setShowAddZoneModal(false);
    setEditingZone(null);
    await handleSaveSettings(undefined, updatedSettings);
  };

  const handleDeleteZone = async (zoneId: string) => {
    if (!settings) return;
    if (!confirm("هل أنت متأكد من حذف هذه المنطقة؟")) return;
    const updatedZones = (settings.deliveryZones || []).filter((z) => z.id !== zoneId);
    const updatedSettings = { ...settings, deliveryZones: updatedZones };
    setSettings(updatedSettings);
    await handleSaveSettings(undefined, updatedSettings);
  };

  const handleToggleZone = async (zoneId: string) => {
    if (!settings) return;
    const updatedZones = (settings.deliveryZones || []).map((z) =>
      z.id === zoneId ? { ...z, isActive: !z.isActive } : z
    );
    const updatedSettings = { ...settings, deliveryZones: updatedZones };
    setSettings(updatedSettings);
    await handleSaveSettings(undefined, updatedSettings);
  };

  const handleGetAdminLocation = () => {
    if (!navigator.geolocation) {
      alert("خاصية تحديد الموقع غير مدعومة في متصفحك");
      return;
    }
    setGettingAdminLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (settings) {
          const lat = Math.round(pos.coords.latitude * 1000000) / 1000000;
          const lng = Math.round(pos.coords.longitude * 1000000) / 1000000;
          const updated = {
            ...settings,
            restaurantLat: lat,
            restaurantLng: lng,
          };
          setSettings(updated);
          setAdminLocationSuccess(true);
          setTimeout(() => setAdminLocationSuccess(false), 3500);
        }
        setGettingAdminLocation(false);
      },
      (err) => {
        console.warn("Admin geolocation error:", err);
        setGettingAdminLocation(false);
        alert("تعذر قراءة موقعك الجغرافي تلقائياً. يمكنك كتابة خط العرض وخط الطول يدوياً.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Generate QR for a table
  const handleOpenQR = async (table: Table) => {
    setQrModalCustom(null);
    setQrModalTable(table);
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/?table=${table.number}`;
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 350,
        margin: 2,
        color: { dark: settings?.primaryColor || "#780000", light: "#ffffff" },
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error(err);
    }
  };

  // Generate QR for Delivery, Takeaway (Hand Pickup), or General Menu
  const handleOpenCustomQR = async (mode: "delivery" | "takeaway" | "general") => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const config = {
      delivery: {
        title: "بطاقة QR لخدمة التوصيل",
        subtitle: "الطلب عبر التوصيل للمنازل 🛵",
        description: "امسح الرمز لفتح المينيو والطلب عبر خدمة التوصيل مباشرة",
        filename: "QR_Delivery.png",
        url: `${origin}/?mode=delivery`,
      },
      takeaway: {
        title: "بطاقة QR للاستلام باليد",
        subtitle: "الطلب للاستلام من الفرع (سفري) 🛍️",
        description: "امسح الرمز للطلب المسبق والاستلام باليد من الفرع",
        filename: "QR_Takeaway.png",
        url: `${origin}/?mode=takeaway`,
      },
      general: {
        title: "بطاقة QR للمينيو العام",
        subtitle: "المينيو الإلكتروني الكامل 📱",
        description: "امسح الرمز لتصفح قائمة الطعام والطلب",
        filename: "QR_Menu.png",
        url: `${origin}/`,
      },
    }[mode];

    setQrModalTable(null);
    setQrModalCustom(config);
    try {
      const dataUrl = await QRCode.toDataURL(config.url, {
        width: 400,
        margin: 2,
        color: { dark: settings?.primaryColor || "#780000", light: "#ffffff" },
      });
      setQrDataUrl(dataUrl);
    } catch (err) {
      console.error(err);
    }
  };

  // Add Table
  const handleAddTable = async () => {
    if (!newTableNumber) return;
    const num = Number(newTableNumber);
    if (tables.some((t) => t.number === num)) {
      alert("رقم الطاولة موجود بالفعل");
      return;
    }

    const updated = [
      ...tables,
      {
        id: `tbl-${Date.now()}`,
        number: num,
        label: `طاولة ${num}`,
        section: newTableSection,
        status: "empty" as const,
        qrToken: `tbl-token-${num}`,
      },
    ];

    try {
      const res = await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      if (res.ok) {
        setTables(updated);
        setNewTableNumber("");
        flashMessage("تمت إضافة الطاولة بنجاح ✓");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Delete Table
  const handleDeleteTable = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذه الطاولة؟")) return;
    const updated = tables.filter((t) => t.id !== id);
    try {
      await fetch("/api/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      setTables(updated);
      flashMessage("تم حذف الطاولة ✓");
    } catch (e) {
      console.error(e);
    }
  };

  // Save / Update Menu Item
  const handleSaveMenuItem = async () => {
    if (!editingItem) return;
    if (!editingItem.nameAr?.trim()) {
      flashMessage("يرجى كتابة اسم الطبق أولاً ⚠️");
      return;
    }
    try {
      const itemToSave = { ...editingItem };
      // Auto-sync English fields from Arabic in background (100% Arabic UI)
      itemToSave.nameEn = itemToSave.nameAr;
      itemToSave.descriptionEn = itemToSave.descriptionAr || "";
      
      if (itemToSave.variants && itemToSave.variants.length > 0) {
        itemToSave.basePrice = itemToSave.variants[0].price;
        itemToSave.variants = itemToSave.variants.map((v) => ({
          ...v,
          nameEn: v.nameAr,
        }));
      }
      if (itemToSave.optionGroups && itemToSave.optionGroups.length > 0) {
        itemToSave.optionGroups = itemToSave.optionGroups.map((g) => ({
          ...g,
          nameEn: g.nameAr,
          options: (g.options || []).map((o) => ({
            ...o,
            nameEn: o.nameAr,
          })),
        }));
      }

      const res = await fetch("/api/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(itemToSave),
      });
      if (res.ok) {
        const saved = await res.json();
        setMenuItems((prev) => {
          const idx = prev.findIndex((i) => i.id === saved.id);
          let copy: MenuItem[];
          if (idx >= 0) {
            copy = [...prev];
            copy[idx] = saved;
          } else {
            copy = [...prev, saved];
          }
          return copy.sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
        });
        setEditingItem(null);
        flashMessage("تم حفظ وتحديث الصنف بالكامل بنجاح ✓");
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || "حدث خطأ أثناء حفظ الصنف، يرجى المحاولة ثانية");
      }
    } catch (e) {
      console.error(e);
      alert("تعذر الاتصال بالخادم لحفظ الصنف");
    }
  };

  // Delete Menu Item
  const handleDeleteMenuItem = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الصنف نهائياً؟")) return;
    try {
      await fetch(`/api/menu/${id}`, { method: "DELETE" });
      setMenuItems((prev) => prev.filter((i) => i.id !== id));
      flashMessage("تم حذف الصنف من القائمة ✓");
    } catch (e) {
      console.error(e);
    }
  };

  // Reorder Menu Items via Drag & Drop or Shift Buttons
  const executeReorder = async (sourceId: string, targetId: string) => {
    const sorted = [...menuItems].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999));
    const sourceIdx = sorted.findIndex((i) => i.id === sourceId);
    const targetIdx = sorted.findIndex((i) => i.id === targetId);
    if (sourceIdx === -1 || targetIdx === -1 || sourceIdx === targetIdx) return;

    const [moved] = sorted.splice(sourceIdx, 1);
    sorted.splice(targetIdx, 0, moved);

    const reordered = sorted.map((item, index) => ({
      ...item,
      sortOrder: index + 1,
    }));

    setMenuItems(reordered);
    setIsSavingOrder(true);
    setOrderSaveSuccess(false);

    try {
      const res = await fetch("/api/menu/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: reordered.map((i) => ({ id: i.id, sortOrder: i.sortOrder })),
        }),
      });

      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        if (Array.isArray(data.items)) {
          setMenuItems(data.items);
        }
        setIsSavingOrder(false);
        setOrderSaveSuccess(true);
        setTimeout(() => setOrderSaveSuccess(false), 2500);
      } else {
        setIsSavingOrder(false);
        flashMessage("حدث خطأ أثناء حفظ الترتيب ⚠️");
      }
    } catch (err) {
      console.error("Reorder save error:", err);
      setIsSavingOrder(false);
      flashMessage("فشل الاتصال لحفظ الترتيب ⚠️");
    }
  };

  const handleMoveItem = async (itemId: string, direction: "up" | "down") => {
    const visibleList = menuItems.filter((i) => {
      if (selectedMenuCategory !== "all" && i.categoryId !== selectedMenuCategory) return false;
      if (selectedMenuSubcategory !== "all" && i.subcategory !== selectedMenuSubcategory) return false;
      return true;
    });

    const currentIndex = visibleList.findIndex((i) => i.id === itemId);
    if (currentIndex === -1) return;

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= visibleList.length) return;

    const targetItem = visibleList[targetIndex];
    await executeReorder(itemId, targetItem.id);
  };

  // Save / Update Custom Tag
  const handleSaveTag = async (tagToSave: CustomTag) => {
    if (!settings) return;
    const currentTags = settings.customTags || [];
    let updatedTags: CustomTag[];
    if (isNewTag) {
      updatedTags = [...currentTags, tagToSave];
    } else {
      updatedTags = currentTags.map((t) => (t.id === tagToSave.id ? tagToSave : t));
    }
    const updatedSettings = { ...settings, customTags: updatedTags };
    setSettings(updatedSettings);
    await handleSaveSettings(undefined, updatedSettings);
    setEditingTag(null);
    flashMessage("تم حفظ وتحديث الشارة بنجاح ✓");
  };

  // Delete Custom Tag
  const handleDeleteTag = async (tagId: string) => {
    if (!settings) return;
    if (!confirm("هل أنت متأكد من حذف هذه الشارة؟")) return;
    const updatedTags = (settings.customTags || []).filter((t) => t.id !== tagId);
    const updatedSettings = { ...settings, customTags: updatedTags };
    setSettings(updatedSettings);
    await handleSaveSettings(undefined, updatedSettings);
    flashMessage("تم حذف الشارة بنجاح ✓");
  };

  // Save / Update Category
  const handleSaveCategory = async () => {
    if (!editingCategory) return;
    const catToSave = { ...editingCategory };

    // Auto-include pending subcategory input if user forgot to click "+" button
    if (newSubcategoryInput.trim()) {
      const val = newSubcategoryInput.trim();
      const current = catToSave.subcategories || [];
      if (!current.includes(val)) {
        catToSave.subcategories = [...current, val];
      }
      setNewSubcategoryInput("");
    }

    catToSave.nameEn = catToSave.nameAr;
    const updatedCats = isNewCategory
      ? [...categories, catToSave]
      : categories.map((c) => (c.id === catToSave.id ? catToSave : c));

    updatedCats.sort((a, b) => (a.sortOrder || 999) - (b.sortOrder || 999));

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedCats),
      });
      if (res.ok) {
        setCategories(updatedCats);
        setEditingCategory(null);
        flashMessage("تم حفظ بيانات القسم بنجاح ✓");
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || "حدث خطأ أثناء حفظ القسم");
      }
    } catch (e) {
      console.error(e);
      alert("تعذر الاتصال بالخادم لحفظ القسم");
    }
  };

  // Delete Category
  const handleDeleteCategory = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا القسم؟")) return;
    const updatedCats = categories.filter((c) => c.id !== id);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedCats),
      });
      if (res.ok) {
        setCategories(updatedCats);
        flashMessage("تم حذف القسم ✓");
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Reorder Categories via Drag & Drop or Shift Buttons
  const executeCategoryReorder = async (sourceId: string, targetId: string) => {
    const sourceIdx = categories.findIndex((c) => c.id === sourceId);
    const targetIdx = categories.findIndex((c) => c.id === targetId);
    if (sourceIdx === -1 || targetIdx === -1 || sourceIdx === targetIdx) return;

    const copy = [...categories];
    const [moved] = copy.splice(sourceIdx, 1);
    copy.splice(targetIdx, 0, moved);

    const reordered = copy.map((cat, index) => ({
      ...cat,
      sortOrder: index + 1,
    }));

    setCategories(reordered);
    setIsSavingCatOrder(true);
    setCatOrderSaveSuccess(false);

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reordered),
      });

      if (res.ok) {
        setIsSavingCatOrder(false);
        setCatOrderSaveSuccess(true);
        setTimeout(() => setCatOrderSaveSuccess(false), 2500);
      } else {
        setIsSavingCatOrder(false);
        flashMessage("حدث خطأ أثناء حفظ ترتيب الأقسام ⚠️");
      }
    } catch (err) {
      console.error("Reorder categories error:", err);
      setIsSavingCatOrder(false);
      flashMessage("فشل الاتصال لحفظ ترتيب الأقسام ⚠️");
    }
  };

  const handleMoveCategory = async (catId: string, direction: "up" | "down") => {
    const currentIndex = categories.findIndex((c) => c.id === catId);
    if (currentIndex === -1) return;

    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const targetCat = categories[targetIndex];
    await executeCategoryReorder(catId, targetCat.id);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (orders.length === 0) {
      alert("لا توجد طلبات للتصدير");
      return;
    }
    const headers = [
      "رقم الطلب",
      "التاريخ",
      "نوع الطلب",
      "رقم الطاولة/الاسم",
      "المجموع الفرعي",
      "الخصم",
      "المجموع الكلي",
      "طريقة الدفع",
      "الحالة",
    ];
    const rows = orders.map((o) => [
      `#${o.orderNumber}`,
      new Date(o.createdAt).toLocaleString("ar-SA"),
      o.type === "table" ? "طاولة" : o.type === "delivery" ? "توصيل للمنازل" : "استلام مسبق",
      o.type === "table"
        ? `طاولة ${o.tableNumber}`
        : o.type === "delivery"
        ? `${o.customerName || ""} (${o.customerPhone || ""}) - ${o.deliveryZoneName || ""} - ${o.address || ""}`
        : `${o.customerName || ""} (${o.customerPhone || ""})`,
      o.subtotal,
      o.discount,
      o.total,
      "نقداً",
      o.status,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `تقرير_مبيعات_مطعم_${settings?.name || "المطعم"}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Analytics Metrics & Time-Range Filtering
  const now = mountedTime ? new Date(mountedTime) : null;
  const todayStart = now ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() : 0;
  const weekStart = todayStart - 6 * 24 * 60 * 60 * 1000;
  const monthStart = todayStart - 29 * 24 * 60 * 60 * 1000;

  const filteredOrders = orders.filter((o) => {
    if (analyticsRange === "all" || !now) return true;
    const orderTime = new Date(o.createdAt).getTime();
    if (isNaN(orderTime)) return true;
    if (analyticsRange === "today") return orderTime >= todayStart;
    if (analyticsRange === "week") return orderTime >= weekStart;
    if (analyticsRange === "month") return orderTime >= monthStart;
    return true;
  });

  const nonCancelledOrders = filteredOrders.filter((o) => o.status !== "cancelled");
  const totalSales = nonCancelledOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const completedOrders = filteredOrders.filter((o) => o.status === "completed" || o.status === "ready");
  const cancelledOrders = filteredOrders.filter((o) => o.status === "cancelled");
  const preparingOrders = filteredOrders.filter((o) => o.status === "preparing");
  const newOrders = filteredOrders.filter((o) => o.status === "received");

  const avgOrderValue = nonCancelledOrders.length > 0
    ? Math.round(totalSales / nonCancelledOrders.length)
    : 0;

  // Dine-in vs Takeaway split
  const dineInOrders = nonCancelledOrders.filter((o) => o.type === "table");
  const takeawayOrders = nonCancelledOrders.filter((o) => o.type === "takeaway");
  const dineInCount = dineInOrders.length;
  const takeawayCount = takeawayOrders.length;
  const dineInSales = dineInOrders.reduce((s, o) => s + (o.total || 0), 0);
  const takeawaySales = takeawayOrders.reduce((s, o) => s + (o.total || 0), 0);
  const dineInPercent = nonCancelledOrders.length > 0 ? Math.round((dineInCount / nonCancelledOrders.length) * 100) : 0;
  const takeawayPercent = nonCancelledOrders.length > 0 ? 100 - dineInPercent : 0;

  // Category mapping
  const itemCategoryMap = new Map<string, string>();
  const itemImageMap = new Map<string, string>();
  menuItems.forEach((m) => {
    itemCategoryMap.set(m.nameAr, m.categoryId);
    if (m.imageUrl) itemImageMap.set(m.nameAr, m.imageUrl);
  });

  const categoryNameMap = new Map<string, string>();
  categories.forEach((c) => {
    categoryNameMap.set(c.id, c.nameAr);
  });

  const categoryStatsMap: { [catId: string]: { id: string; name: string; revenue: number; count: number } } = {};
  categories.forEach((c) => {
    categoryStatsMap[c.id] = { id: c.id, name: c.nameAr, revenue: 0, count: 0 };
  });

  nonCancelledOrders.forEach((o) => {
    (o.items || []).forEach((item) => {
      const catId = itemCategoryMap.get(item.nameAr) || "other";
      if (!categoryStatsMap[catId]) {
        categoryStatsMap[catId] = { id: catId, name: categoryNameMap.get(catId) || "أصناف عامة", revenue: 0, count: 0 };
      }
      const itemRev = item.totalPrice || ((item.unitPrice || 0) * (item.quantity || 1)) || 0;
      categoryStatsMap[catId].revenue += itemRev;
      categoryStatsMap[catId].count += item.quantity || 1;
    });
  });

  const sortedCategories = Object.values(categoryStatsMap)
    .filter((c) => c.revenue > 0 || c.count > 0)
    .sort((a, b) => b.revenue - a.revenue);

  // Top Items Leaderboard
  const itemStatsMap: { [name: string]: { nameAr: string; nameEn?: string; count: number; revenue: number; imageUrl?: string } } = {};
  nonCancelledOrders.forEach((o) => {
    (o.items || []).forEach((item) => {
      if (!itemStatsMap[item.nameAr]) {
        itemStatsMap[item.nameAr] = {
          nameAr: item.nameAr,
          nameEn: item.nameEn,
          count: 0,
          revenue: 0,
          imageUrl: itemImageMap.get(item.nameAr),
        };
      }
      itemStatsMap[item.nameAr].count += item.quantity || 1;
      itemStatsMap[item.nameAr].revenue += item.totalPrice || ((item.unitPrice || 0) * (item.quantity || 1)) || 0;
    });
  });

  const topDishes = Object.values(itemStatsMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const maxDishCount = topDishes.length > 0 ? topDishes[0].count : 1;

  // Daily trend for the last 7 days (Starting from Today on the far right in RTL -> Yesterday -> ... -> 6 days ago)
  const arabicDays = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const last7DaysTrend = Array.from({ length: 7 }).map((_, idx) => {
    if (!mountedTime) {
      return {
        dayLabel: idx === 0 ? "اليوم" : idx === 1 ? "أمس" : arabicDays[idx % 7],
        dateFormatted: "-",
        total: 0,
        count: 0,
        isToday: idx === 0,
      };
    }
    const d = new Date(mountedTime);
    d.setDate(d.getDate() - idx);
    const dayLabel = idx === 0 ? "اليوم" : idx === 1 ? "أمس" : arabicDays[d.getDay()];
    const dateFormatted = `${d.getDate()}/${d.getMonth() + 1}`;
    const startOfDay = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const endOfDay = startOfDay + 24 * 60 * 60 * 1000;

    const dayOrders = orders.filter((o) => {
      if (o.status === "cancelled") return false;
      const t = new Date(o.createdAt).getTime();
      return t >= startOfDay && t < endOfDay;
    });

    const dayTotal = dayOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    return {
      dayLabel,
      dateFormatted,
      total: dayTotal,
      count: dayOrders.length,
      isToday: idx === 0,
    };
  });

  const peakSales = Math.max(...last7DaysTrend.map((d) => d.total), 1);
  const bestDay = [...last7DaysTrend].sort((a, b) => b.total - a.total)[0];

  const brandColor = settings?.primaryColor || "#780000";

  const TAB_CONFIG: Record<
    string,
    { title: string; subtitle: string; icon: React.ReactNode }
  > = {
    analytics: {
      title: "التقارير والإحصاءات والمبيعات",
      subtitle: "متابعة المبيعات، الطلبات، والأداء المالي للمطعم",
      icon: <BarChart3 className="w-5 h-5 text-amber-500" />,
    },
    reviews: {
      title: "التقييمات والآراء",
      subtitle: "استعراض آراء الزبائن ومستوى رضاهم بعد استلام الطلبات",
      icon: <Star className="w-5 h-5 text-amber-500 fill-amber-400" />,
    },
    menu: {
      title: "الأصناف والأسعار",
      subtitle: "إدارة الوجبات، الأسعار، الأحجام، والإضافات",
      icon: <UtensilsCrossed className="w-5 h-5 text-emerald-600" />,
    },
    categories: {
      title: "الأقسام والتصنيفات",
      subtitle: "ترتيب وتنسيق أقسام قائمة الطعام",
      icon: <Layers className="w-5 h-5 text-blue-600" />,
    },
    tags: {
      title: "شارات التمييز على الأطباق",
      subtitle: "إضافة وتعديل وحذف شارات التمييز (الأكثر طلباً، حار، توصية الشيف، إلخ)",
      icon: <Tag className="w-5 h-5 text-rose-500" />,
    },
    banners: {
      title: "بنرات الإعلانات والترويج",
      subtitle: "إدارة بنر الإعلان عن طبق جديد والعروض الخاصة في المنيو",
      icon: <Megaphone className="w-5 h-5 text-amber-500" />,
    },
    offers: {
      title: "العروض والخصومات والكوبونات",
      subtitle: "إدارة أكواد الخصم، عروض وتخفيضات الأطباق، والشريط الترويجي العلوي",
      icon: <Percent className="w-5 h-5 text-amber-500" />,
    },
    delivery: {
      title: "مناطق ورسوم التوصيل",
      subtitle: "تحديد مناطق التوصيل، الرسوم، والحد الأدنى للطلب",
      icon: <Bike className="w-5 h-5 text-purple-600" />,
    },
    tables: {
      title: "الطاولات ورموز QR",
      subtitle: "إدارة طاولات الصالة ورموز الباركود السريعة",
      icon: <QrCode className="w-5 h-5 text-indigo-600" />,
    },
    branding: {
      title: "الهوية والألوان والشعار",
      subtitle: "تخصيص ألوان المتجر، الشعار، واسم المطعم",
      icon: <Palette className="w-5 h-5 text-rose-500" />,
    },
    settings: {
      title: "الإعدادات العامة والواتساب",
      subtitle: "أرقام التواصل، الواتساب، والعملة وساعات العمل",
      icon: <Settings className="w-5 h-5 text-stone-600" />,
    },
    staff: {
      title: "إدارة الحسابات والموظفين",
      subtitle: "إضافة حسابات للمدراء الجدد ومدخلي البيانات وتحديد الصلاحيات",
      icon: <Users className="w-5 h-5 text-emerald-600" />,
    },
  };

  const navSections = [
    {
      title: "العمليات والمبيعات",
      items: [
        {
          id: "analytics" as const,
          label: "التقارير والإحصاءات",
          icon: <BarChart3 className="w-4 h-4 text-amber-500" />,
          badge: null,
          badgeColor: "",
        },
        {
          id: "reviews" as const,
          label: "التقييمات والآراء",
          icon: <Star className="w-4 h-4 text-amber-400 fill-amber-400" />,
          badge: reviews.length || null,
          badgeColor: "bg-amber-100 text-amber-800",
        },
      ],
    },
    {
      title: "قائمة الطعام",
      items: [
        {
          id: "menu" as const,
          label: "الأصناف والأسعار",
          icon: <UtensilsCrossed className="w-4 h-4 text-emerald-600" />,
          badge: menuItems.length,
          badgeColor: "bg-stone-100 text-stone-700",
        },
        {
          id: "categories" as const,
          label: "الأقسام والتصنيفات",
          icon: <Layers className="w-4 h-4 text-blue-600" />,
          badge: categories.length,
          badgeColor: "bg-stone-100 text-stone-700",
        },
        {
          id: "tags" as const,
          label: "شارات التمييز",
          icon: <Tag className="w-4 h-4 text-rose-500" />,
          badge: settings?.customTags?.length || 4,
          badgeColor: "bg-rose-100 text-rose-800",
        },
      ],
    },
    {
      title: "التسويق والعروض",
      items: [
        {
          id: "offers" as const,
          label: "العروض والكوبونات",
          icon: <Percent className="w-4 h-4 text-amber-600" />,
          badge: coupons.filter((c) => c.isActive).length
            ? `${coupons.filter((c) => c.isActive).length} كوبون`
            : null,
          badgeColor: "bg-amber-100 text-amber-800",
        },
        {
          id: "banners" as const,
          label: "البنرات الترويجية",
          icon: <Megaphone className="w-4 h-4 text-amber-500" />,
          badge: settings?.promoBanner?.isActive ? "نشط" : "معطل",
          badgeColor: settings?.promoBanner?.isActive
            ? "bg-emerald-100 text-emerald-800"
            : "bg-stone-100 text-stone-600",
        },
      ],
    },
    {
      title: "قنوات الخدمة والطلب",
      items: [
        {
          id: "delivery" as const,
          label: "خدمة ورسوم التوصيل",
          icon: <Bike className="w-4 h-4 text-purple-600" />,
          badge: null,
          badgeColor: "",
        },
        {
          id: "tables" as const,
          label: "الطاولات ورموز QR",
          icon: <QrCode className="w-4 h-4 text-indigo-600" />,
          badge: tables.length,
          badgeColor: "bg-stone-100 text-stone-700",
        },
      ],
    },
    {
      title: "إعدادات النظام",
      items: [
        {
          id: "branding" as const,
          label: "الهوية والألوان والشعار",
          icon: <Palette className="w-4 h-4 text-rose-500" />,
          badge: null,
          badgeColor: "",
        },
        {
          id: "settings" as const,
          label: "الإعدادات العامة والواتساب",
          icon: <Settings className="w-4 h-4 text-stone-600" />,
          badge: null,
          badgeColor: "",
        },
        {
          id: "staff" as const,
          label: "إدارة الحسابات والموظفين",
          icon: <Users className="w-4 h-4 text-emerald-600" />,
          badge: staffUsers.length ? `${staffUsers.length} مستخدم` : null,
          badgeColor: "bg-emerald-100 text-emerald-800",
        },
      ],
    },
  ];

  // Editor role protection & tab filtering
  const isEditor = currentUser?.role === "editor";
  const visibleNavSections = isEditor
    ? [
        {
          title: "قائمة الطعام",
          items: [
            {
              id: "menu" as const,
              label: "الأصناف والأسعار",
              icon: <UtensilsCrossed className="w-4 h-4 text-emerald-600" />,
              badge: menuItems.length,
              badgeColor: "bg-stone-100 text-stone-700",
            },
            {
              id: "categories" as const,
              label: "الأقسام والتصنيفات",
              icon: <Layers className="w-4 h-4 text-blue-600" />,
              badge: categories.length,
              badgeColor: "bg-stone-100 text-stone-700",
            },
            {
              id: "tags" as const,
              label: "شارات التمييز",
              icon: <Tag className="w-4 h-4 text-rose-500" />,
              badge: settings?.customTags?.length || 4,
              badgeColor: "bg-rose-100 text-rose-800",
            },
          ],
        },
        {
          title: "التسويق والعروض",
          items: [
            {
              id: "banners" as const,
              label: "البنرات الترويجية",
              icon: <Megaphone className="w-4 h-4 text-amber-500" />,
              badge: settings?.promoBanner?.isActive ? "نشط" : "معطل",
              badgeColor: settings?.promoBanner?.isActive
                ? "bg-emerald-100 text-emerald-800"
                : "bg-stone-100 text-stone-600",
            },
          ],
        },
      ]
    : navSections;

  useEffect(() => {
    if (currentUser?.role === "editor") {
      const allowedEditorTabs = ["menu", "categories", "tags", "banners"];
      if (!allowedEditorTabs.includes(activeTab)) {
        setActiveTab("menu");
      }
    }
  }, [currentUser, activeTab]);

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-stone-950 flex flex-col items-center justify-center p-4 text-white font-sans">
        <Loader2 className="w-9 h-9 animate-spin text-amber-400" />
        <p className="text-xs font-bold text-stone-300 mt-3 animate-pulse">
          جاري التحقق من الصلاحيات وتجهيز لوحة التحكم...
        </p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <AdminLoginForm
        settings={settings}
        onLoginSuccess={(user) => {
          setCurrentUser(user);
          if (user.role === "editor") {
            setActiveTab("menu");
          } else {
            setActiveTab("analytics");
            fetchStaffUsers();
          }
          fetchData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col lg:flex-row font-sans antialiased">
      <ThemeSync primaryColor={settings?.primaryColor} />
      {/* Mobile Top Navbar */}
      <header className="lg:hidden bg-white text-stone-900 px-4 py-3 border-b border-stone-200/80 shadow-2xs flex items-center justify-between sticky top-0 z-40 shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 transition active:scale-95 cursor-pointer"
            aria-label="القائمة الجانبية"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex items-center gap-2">
            <div
              style={{ backgroundColor: brandColor }}
              className="w-8 h-8 rounded-lg text-white font-black flex items-center justify-center text-xs overflow-hidden shadow-2xs shrink-0"
            >
              {settings?.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                settings?.name.charAt(0) || "ر"
              )}
            </div>
            <span className="font-black text-sm truncate max-w-[130px]">{settings?.name}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            target="_blank"
            className="p-2 bg-stone-100 hover:bg-stone-200 text-stone-600 rounded-xl transition"
            title="معاينة المينيو"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
          <button
            onClick={handleLogout}
            className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition cursor-pointer"
            title="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-stone-950/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar (Desktop Sticky / Mobile Drawer) */}
      <aside
        className={`
          fixed top-0 bottom-0 right-0 z-50 w-72 bg-white border-l border-stone-200/80 shadow-2xl lg:shadow-none
          flex flex-col transition-transform duration-300 ease-in-out
          lg:static lg:translate-x-0 lg:z-auto lg:h-screen lg:sticky lg:top-0 shrink-0
          ${sidebarOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-stone-200/80 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              style={{ backgroundColor: brandColor }}
              className="w-10 h-10 rounded-xl text-white font-black flex items-center justify-center text-sm shadow-sm overflow-hidden shrink-0"
            >
              {settings?.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="w-full h-full object-cover" />
              ) : (
                settings?.name.charAt(0) || "ر"
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-sm font-black text-stone-900 truncate">
                {settings?.name || "مطعم رهيب"}
              </h1>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <p className="text-[10px] text-stone-500 font-bold">لوحة التحكم</p>
              </div>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 transition shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Navigation */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-4 text-xs font-bold">
          {visibleNavSections.map((sec, secIdx) => (
            <div key={secIdx} className="space-y-1">
              <span className="text-[10px] uppercase tracking-wider font-black text-stone-400 px-3 block">
                {sec.title}
              </span>
              <div className="space-y-0.5">
                {sec.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      style={{
                        backgroundColor: isActive ? brandColor : undefined,
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer text-right ${
                        isActive
                          ? "text-white shadow-xs font-black scale-[1.01]"
                          : "text-stone-600 hover:text-stone-950 hover:bg-stone-100"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`shrink-0 ${isActive ? "text-white" : ""}`}>
                          {item.icon}
                        </span>
                        <span className="truncate text-right">{item.label}</span>
                      </div>
                      {item.badge !== null && item.badge !== undefined && (
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full transition-colors shrink-0 ${
                            isActive
                              ? "bg-white/20 text-white"
                              : item.badgeColor || "bg-stone-100 text-stone-700"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer: Compact User Profile & Logout */}
        <div className="p-3 border-t border-stone-200/80 bg-stone-50/70 shrink-0">
          <div className="p-2.5 bg-white rounded-xl border border-stone-200 flex items-center justify-between gap-2 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                  currentUser?.role === "owner"
                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                    : "bg-blue-100 text-blue-900 border border-blue-300"
                }`}
              >
                {currentUser?.role === "owner" ? "👑" : "✍️"}
              </span>
              <div className="min-w-0 text-right">
                <p className="text-xs font-black text-stone-900 truncate">{currentUser?.name}</p>
                <p
                  className={`text-[10px] font-bold truncate ${
                    currentUser?.role === "owner" ? "text-amber-800" : "text-blue-700"
                  }`}
                >
                  {currentUser?.role === "owner" ? "مدير المطعم" : "مدخل بيانات"}
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition shrink-0 cursor-pointer"
              title="تسجيل الخروج"
              aria-label="تسجيل الخروج"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Desktop Top Header Bar */}
        <div className="hidden lg:flex items-center justify-between px-6 py-3.5 bg-white border-b border-stone-200/80 shrink-0 sticky top-0 z-30 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center">
              {TAB_CONFIG[activeTab]?.icon || <Settings className="w-4 h-4 text-stone-600" />}
            </div>
            <div>
              <h2 className="text-sm font-black text-stone-900">
                {TAB_CONFIG[activeTab]?.title || "لوحة التحكم"}
              </h2>
              <p className="text-[11px] text-stone-400 font-medium">
                {TAB_CONFIG[activeTab]?.subtitle || "إدارة أقسام المتجر"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition flex items-center gap-1.5 border border-stone-200/80 shadow-2xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-stone-500" />
              <span>معاينة المينيو</span>
            </Link>

            {currentUser?.role === "owner" && (
              <Link
                href="/cashier"
                target="_blank"
                className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
              >
                <Monitor className="w-3.5 h-3.5 text-amber-400" />
                <span>شاشة الكاشير</span>
              </Link>
            )}
          </div>
        </div>

        {/* Success Notification Alert */}
        {saveSuccessMsg && (
          <div className="max-w-7xl mx-auto w-full px-4 pt-3">
            <div className="bg-emerald-600 text-white p-3 rounded-xl font-bold text-xs text-center shadow-md animate-fade-in flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{saveSuccessMsg}</span>
            </div>
          </div>
        )}

        {/* Main Tab Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
        {/* TAB 1: BRANDING & COLORS */}
        {activeTab === "branding" && settings && (
          <div className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs max-w-3xl space-y-6">
            <div>
              <h2 className="text-base font-black text-stone-900 flex items-center gap-2">
                <Palette className="w-5 h-5 text-rose-600" />
                <span>التحكم في هوية المطعم، الاسم، الألوان، والشعار</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                تعديل الألوان هنا ينعكس فورياً على القائمة وأزرار الزبون وشاشات التشغيل
              </p>
            </div>

            {/* Color Palette Selector */}
            <div className="space-y-3 p-4 bg-stone-50 rounded-2xl border border-stone-200">
              <label className="text-xs font-bold text-stone-800 block">
                اللون الأساسي للمطعم (Primary Brand Color):
              </label>
              <div className="flex flex-wrap items-center gap-3">
                {/* Preset Themes */}
                {[
                  { name: "عنابي رهيب الأصلي", hex: "#780000" },
                  { name: "زمردي فاخر", hex: "#0b4f3a" },
                  { name: "كحلي ملكي", hex: "#0f2b48" },
                  { name: "عسلي وكراميل دافئ", hex: "#9a4914" },
                  { name: "أسود فحم راقي", hex: "#1c1917" },
                ].map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setSettings({ ...settings, primaryColor: c.hex })}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition ${settings.primaryColor === c.hex
                      ? "border-stone-900 ring-2 ring-stone-900 shadow-sm"
                      : "border-stone-200 bg-white hover:bg-stone-100"
                      }`}
                  >
                    <span className="w-4 h-4 rounded-full shadow-xs" style={{ backgroundColor: c.hex }} />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>

              {/* Custom Hex Color Picker */}
              <div className="pt-2 flex items-center gap-3">
                <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-stone-200">
                  <input
                    type="color"
                    value={settings.primaryColor || "#780000"}
                    onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                    className="w-8 h-8 rounded-lg cursor-pointer border-0 p-0"
                  />
                  <input
                    type="text"
                    value={settings.primaryColor || "#780000"}
                    onChange={(e) => setSettings({ ...settings, primaryColor: e.target.value })}
                    className="w-24 text-xs font-mono font-bold uppercase focus:outline-none"
                  />
                </div>
                <span className="text-xs text-stone-500">أو اختر أي لون تريده عبر محدد الألوان</span>
              </div>
            </div>

            {/* Names & Description */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold block mb-1">اسم المطعم بالعربي:</label>
                <input
                  type="text"
                  value={settings.name}
                  onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                  className="w-full p-2.5 border rounded-xl font-bold"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">اسم المطعم بالإنجليزي:</label>
                <input
                  type="text"
                  value={settings.nameEn}
                  onChange={(e) => setSettings({ ...settings, nameEn: e.target.value })}
                  className="w-full p-2.5 border rounded-xl font-bold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold block mb-1">وصف المطعم وشعاره اللفظي (Slogan):</label>
                <textarea
                  value={settings.description}
                  onChange={(e) => setSettings({ ...settings, description: e.target.value })}
                  rows={2}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="font-bold block mb-1">شعار المطعم (Logo):</label>
                <div className="flex flex-wrap items-center gap-3">
                  {settings.logoUrl ? (
                    <img
                      src={settings.logoUrl}
                      alt="Logo preview"
                      className="w-14 h-14 rounded-2xl object-cover border-2 border-stone-200 shadow-sm"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-stone-100 border-2 border-dashed border-stone-300 flex items-center justify-center text-stone-400">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                  )}

                  {/* Upload button for logo */}
                  <label className="cursor-pointer px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-sm transition">
                    {isUploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UploadCloud className="w-4 h-4" />
                    )}
                    <span>{isUploading ? "جاري الرفع إلى سوبابيس..." : "رفع شعار من جهازك ☁️"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      onChange={(e) => handleUploadImage(e, "logo")}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="text"
                    value={settings.logoUrl || ""}
                    onChange={(e) => setSettings({ ...settings, logoUrl: e.target.value })}
                    placeholder="أو ضع رابط الشعار هنا مباشرة"
                    className="flex-1 min-w-[200px] p-2 border rounded-xl text-xs"
                  />
                </div>
              </div>

            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                type="button"
                onClick={() => handleSaveSettings()}
                className="px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                حفظ الهوية والألوان
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: MENU ITEMS MANAGEMENT (Full Control & Drag & Drop) */}
        {activeTab === "menu" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-stone-900">
                  إدارة وترتيب الأصناف، الأسعار، والإضافات
                </h2>
                <p className="text-xs text-stone-500">
                  تحكم كامل في كل تفاصيل الطبق، ترتيب الظهور بالسحب والإفلات أو الأرقام، والأحجام
                </p>
              </div>

              <button
                onClick={() => {
                  setIsNewItem(true);
                  setEditingItem({
                    id: `item-${Date.now()}`,
                    categoryId: categories[0]?.id || "cat-mashawi",
                    nameAr: "",
                    nameEn: "",
                    descriptionAr: "",
                    descriptionEn: "",
                    basePrice: 0,
                    imageUrl: "",
                    tags: [],
                    isAvailable: true,
                    variants: [],
                    optionGroups: [],
                    sortOrder: menuItems.length + 1,
                  });
                }}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>إضافة طبق / صنف جديد</span>
              </button>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <button
                type="button"
                onClick={() => {
                  setSelectedMenuCategory("all");
                  setSelectedMenuSubcategory("all");
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                  selectedMenuCategory === "all"
                    ? "bg-stone-900 text-white shadow-xs"
                    : "bg-white text-stone-600 hover:bg-stone-100 border border-stone-200"
                }`}
              >
                <span>جميع الأقسام</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                    selectedMenuCategory === "all"
                      ? "bg-white/20 text-white"
                      : "bg-stone-100 text-stone-600"
                  }`}
                >
                  {menuItems.length}
                </span>
              </button>

              {categories.map((c) => {
                const count = menuItems.filter((i) => i.categoryId === c.id).length;
                const isSelected = selectedMenuCategory === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedMenuCategory(c.id);
                      setSelectedMenuSubcategory("all");
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-stone-900 text-white shadow-xs"
                        : "bg-white text-stone-600 hover:bg-stone-100 border border-stone-200"
                    }`}
                  >
                    <span>{c.nameAr}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Subcategory Filter Pills (Dynamic for selected category) */}
            {(() => {
              const activeCat = categories.find((c) => c.id === selectedMenuCategory);
              if (!activeCat || !activeCat.subcategories || activeCat.subcategories.length === 0) return null;

              return (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none animate-in fade-in duration-150">
                  <span className="text-[11px] font-bold text-stone-400 shrink-0">التصنيف الفرعي:</span>
                  <button
                    type="button"
                    onClick={() => setSelectedMenuSubcategory("all")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                      selectedMenuSubcategory === "all"
                        ? "bg-stone-800 text-white shadow-2xs"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    <span>الكل</span>
                  </button>
                  {activeCat.subcategories.map((sub) => {
                    const subCount = menuItems.filter(
                      (i) => i.categoryId === activeCat.id && i.subcategory === sub
                    ).length;
                    const isSubSelected = selectedMenuSubcategory === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSelectedMenuSubcategory(sub)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                          isSubSelected
                            ? "bg-[#780000] text-white shadow-2xs"
                            : "bg-white text-stone-700 hover:bg-stone-100 border border-stone-200"
                        }`}
                      >
                        <span>{sub}</span>
                        <span
                          className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                            isSubSelected ? "bg-white/20 text-white" : "bg-stone-100 text-stone-500"
                          }`}
                        >
                          {subCount}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })()}

            {/* Drag & Drop Instructions & Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-amber-50/80 via-stone-50 to-stone-50 border border-amber-200/70 rounded-2xl text-xs shadow-2xs">
              <div className="flex items-center gap-2 text-stone-700">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                  <ArrowUpDown className="w-4 h-4" />
                </span>
                <span className="leading-relaxed">
                  <strong>الترتيب التفاعلي:</strong> يمكنك ترتيب ظهور الأطباق بالمنيو عبر <strong>السحب والإفلات (Drag & Drop)</strong> من المقبض (⠿)، أو عبر أسهم <strong>⬆️ ⬇️</strong>، أو كتابة <strong>رقم الترتيب</strong> في نافذة تعديل الطبق.
                </span>
              </div>

              {isSavingOrder && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 text-white text-[11px] font-bold rounded-lg animate-pulse shadow-2xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري حفظ الترتيب...</span>
                </div>
              )}
              {orderSaveSuccess && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 text-white text-[11px] font-bold rounded-lg shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>تم حفظ الترتيب ✓</span>
                </div>
              )}
            </div>

            {/* Menu Items Grid */}
            {(() => {
              const visibleList = menuItems.filter((i) => {
                if (selectedMenuCategory !== "all" && i.categoryId !== selectedMenuCategory) return false;
                if (selectedMenuSubcategory !== "all" && i.subcategory !== selectedMenuSubcategory) return false;
                return true;
              });

              if (visibleList.length === 0) {
                return (
                  <div className="bg-white rounded-2xl p-10 border border-stone-200 text-center space-y-2">
                    <p className="text-sm font-bold text-stone-600">لا توجد أصناف في هذا القسم حالياً</p>
                    <p className="text-xs text-stone-400">اضغط على زر &quot;إضافة طبق / صنف جديد&quot; للبدء بإضافة الأصناف</p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {visibleList.map((item, index) => {
                    const category = categories.find((c) => c.id === item.categoryId);
                    const isDragging = draggedItemId === item.id;
                    const isDragOver = dragOverItemId === item.id && !isDragging;
                    const itemOrder = item.sortOrder ?? (index + 1);

                    return (
                      <div
                        key={item.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", item.id);
                          e.dataTransfer.effectAllowed = "move";
                          setDraggedItemId(item.id);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverItemId !== item.id) {
                            setDragOverItemId(item.id);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverItemId === item.id) {
                            setDragOverItemId(null);
                          }
                        }}
                        onDrop={async (e) => {
                          e.preventDefault();
                          const sourceId = draggedItemId || e.dataTransfer.getData("text/plain");
                          setDraggedItemId(null);
                          setDragOverItemId(null);
                          if (!sourceId || sourceId === item.id) return;
                          await executeReorder(sourceId, item.id);
                        }}
                        onDragEnd={() => {
                          setDraggedItemId(null);
                          setDragOverItemId(null);
                        }}
                        className={`bg-white rounded-2xl p-4 border transition-all duration-200 flex flex-col justify-between gap-3 shadow-xs select-none ${
                          isDragging
                            ? "opacity-40 scale-95 border-dashed border-[#780000] ring-4 ring-[#780000]/10"
                            : isDragOver
                            ? "border-[#780000] ring-2 ring-[#780000] bg-amber-50/50 scale-[1.01]"
                            : "border-stone-200 hover:border-stone-300"
                        }`}
                      >
                        <div>
                          {/* Top bar with Drag Handle and Order Badge */}
                          <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-100">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="p-1 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 cursor-grab active:cursor-grabbing transition"
                                title="اسحب لإعادة الترتيب (Drag & Drop)"
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-stone-900 text-white shadow-2xs">
                                الترتيب #{itemOrder}
                              </span>
                            </div>

                            {/* Up/Down Quick Shift Buttons */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => handleMoveItem(item.id, "up")}
                                className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 disabled:opacity-20 disabled:hover:bg-transparent transition"
                                title="تحريك للأعلى خطوة واحدة"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === visibleList.length - 1}
                                onClick={() => handleMoveItem(item.id, "down")}
                                className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 disabled:opacity-20 disabled:hover:bg-transparent transition"
                                title="تحريك للأسفل خطوة واحدة"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <div className="w-16 h-16 rounded-xl overflow-hidden bg-stone-100 shrink-0 pointer-events-none">
                              <FoodImage
                                src={item.imageUrl}
                                alt={item.nameAr}
                                iconClassName="w-6 h-6 text-stone-300"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <span className="text-[10px] font-bold text-stone-400 block truncate">
                                {category?.nameAr || "عام"}
                                {item.subcategory && (
                                  <span className="text-[#780000] font-black mr-1">
                                    › {item.subcategory}
                                  </span>
                                )}
                              </span>
                              <h3 className="text-sm font-black text-stone-900 truncate">
                                {item.nameAr}
                              </h3>
                              <div className="flex items-baseline gap-1 mt-1">
                                <span className="text-base font-black text-stone-900">
                                  {item.variants && item.variants.length > 0 ? item.variants[0].price : item.basePrice}
                                </span>
                                <span className="text-xs text-stone-500">{settings?.currency}</span>
                              </div>
                            </div>
                          </div>

                          <p className="text-[11px] text-stone-500 line-clamp-2 mt-2">
                            {item.descriptionAr}
                          </p>

                          {/* Info Badges */}
                          <div className="flex flex-wrap gap-1.5 mt-3">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                item.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"
                              }`}
                            >
                              {item.isAvailable ? "متوفر" : "نفد"}
                            </span>
                            {item.variants && item.variants.length > 0 && (
                              <span className="text-[10px] bg-purple-50 text-purple-700 font-bold px-2 py-0.5 rounded-md">
                                {item.variants.length} أحجام
                              </span>
                            )}
                            {item.optionGroups && item.optionGroups.length > 0 && (
                              <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-md">
                                {item.optionGroups.length} مجموعات إضافات
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-stone-100 flex gap-2">
                          <button
                            onClick={() => {
                              setIsNewItem(false);
                              setEditingItem(JSON.parse(JSON.stringify(item)));
                            }}
                            className="flex-1 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>تعديل الصنف والإضافات</span>
                          </button>
                          <button
                            onClick={() => handleDeleteMenuItem(item.id)}
                            className="p-2 text-stone-400 hover:text-red-600 rounded-xl border hover:bg-red-50 transition"
                            title="حذف"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 3: CATEGORIES MANAGEMENT (Full Control & Drag & Drop) */}
        {activeTab === "categories" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-stone-900">
                  إدارة وترتيب أقسام وتصنيفات المنيو
                </h2>
                <p className="text-xs text-stone-500">
                  إضافة وتعديل الأقسام، وترتيب ظهورها بالسحب والإفلات أو الأرقام
                </p>
              </div>

              <button
                onClick={() => {
                  setIsNewCategory(true);
                  setEditingCategory({
                    id: `cat-${Date.now()}`,
                    nameAr: "",
                    nameEn: "",
                    iconName: "Utensils",
                    sortOrder: categories.length + 1,
                    isActive: true,
                  });
                }}
                className="px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>إضافة قسم جديد</span>
              </button>
            </div>

            {/* Drag & Drop Instructions & Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 p-3 bg-gradient-to-r from-amber-50/80 via-stone-50 to-stone-50 border border-amber-200/70 rounded-2xl text-xs shadow-2xs">
              <div className="flex items-center gap-2 text-stone-700">
                <span className="w-7 h-7 rounded-lg bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                  <ArrowUpDown className="w-4 h-4" />
                </span>
                <span className="leading-relaxed">
                  <strong>الترتيب التفاعلي للأقسام:</strong> يمكنك ترتيب تسلسل ظهور الأقسام بالمنيو عبر <strong>السحب والإفلات (Drag & Drop)</strong> من المقبض (⠿)، أو عبر أسهم <strong>⬆️ ⬇️</strong>، أو إدخال <strong>رقم الترتيب</strong> في نافذة تعديل القسم.
                </span>
              </div>

              {isSavingCatOrder && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500 text-white text-[11px] font-bold rounded-lg animate-pulse shadow-2xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>جاري حفظ ترتيب الأقسام...</span>
                </div>
              )}
              {catOrderSaveSuccess && (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 text-white text-[11px] font-bold rounded-lg shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>تم حفظ ترتيب الأقسام ✓</span>
                </div>
              )}
            </div>

            {/* Categories Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {categories.map((cat, index) => {
                const isDragging = draggedCatId === cat.id;
                const isDragOver = dragOverCatId === cat.id && !isDragging;
                const itemCount = menuItems.filter((i) => i.categoryId === cat.id).length;

                return (
                  <div
                    key={cat.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("text/plain", cat.id);
                      e.dataTransfer.effectAllowed = "move";
                      setDraggedCatId(cat.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (dragOverCatId !== cat.id) {
                        setDragOverCatId(cat.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverCatId === cat.id) {
                        setDragOverCatId(null);
                      }
                    }}
                    onDrop={async (e) => {
                      e.preventDefault();
                      const sourceId = draggedCatId || e.dataTransfer.getData("text/plain");
                      setDraggedCatId(null);
                      setDragOverCatId(null);
                      if (!sourceId || sourceId === cat.id) return;
                      await executeCategoryReorder(sourceId, cat.id);
                    }}
                    onDragEnd={() => {
                      setDraggedCatId(null);
                      setDragOverCatId(null);
                    }}
                    className={`bg-white rounded-2xl p-4 border transition-all duration-200 flex flex-col justify-between gap-3 shadow-xs select-none ${
                      isDragging
                        ? "opacity-40 scale-95 border-dashed border-[#780000] ring-4 ring-[#780000]/10"
                        : isDragOver
                        ? "border-[#780000] ring-2 ring-[#780000] bg-amber-50/50 scale-[1.01]"
                        : "border-stone-200 hover:border-stone-300"
                    }`}
                  >
                    <div>
                      {/* Top Bar with Drag Handle, Order Badge and Shift Buttons */}
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-stone-100">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="p-1 rounded-lg hover:bg-stone-100 text-stone-400 hover:text-stone-700 cursor-grab active:cursor-grabbing transition"
                            title="اسحب لإعادة الترتيب (Drag & Drop)"
                          >
                            <GripVertical className="w-4 h-4" />
                          </span>
                          <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-stone-900 text-white shadow-2xs">
                            الترتيب #{cat.sortOrder ?? (index + 1)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveCategory(cat.id, "up")}
                            className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 disabled:opacity-20 disabled:hover:bg-transparent transition"
                            title="تحريك للأعلى خطوة واحدة"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={index === categories.length - 1}
                            onClick={() => handleMoveCategory(cat.id, "down")}
                            className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100 disabled:opacity-20 disabled:hover:bg-transparent transition"
                            title="تحريك للأسفل خطوة واحدة"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-11 h-11 rounded-xl overflow-hidden bg-stone-100 border border-stone-200 shrink-0">
                            <FoodImage
                              src={cat.imageUrl}
                              alt={cat.nameAr}
                              className="w-full h-full object-cover"
                              iconClassName="w-5 h-5 text-stone-300"
                            />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-stone-900 truncate">{cat.nameAr}</h3>
                            <p className="text-[11px] text-stone-400 truncate">
                              {cat.imageUrl ? "يحتوي على صورة خلفية ✓" : "بدون صورة مخصصة"}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-stone-100 text-stone-600 shrink-0">
                          {itemCount} صنف
                        </span>
                      </div>

                      {/* Subcategories preview */}
                      {cat.subcategories && cat.subcategories.length > 0 && (
                        <div className="mt-2 pt-2 border-t border-stone-100/80">
                          <span className="text-[10px] font-bold text-stone-400 block mb-1">
                            التصنيفات الفرعية ({cat.subcategories.length}):
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {cat.subcategories.map((sub) => (
                              <span
                                key={sub}
                                className="text-[10px] bg-amber-50 text-amber-900 border border-amber-200/50 font-semibold px-2 py-0.5 rounded-md"
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewCategory(false);
                          setEditingCategory(cat);
                        }}
                        className="flex-1 py-1.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-1.5 text-stone-400 hover:text-red-600 rounded-xl border hover:bg-red-50 transition"
                        title="حذف القسم"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: TABLES & QR */}
        {activeTab === "tables" && (
          <div className="space-y-6">
            {/* External Orders QR Section (Delivery & Takeaway) */}
            <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-xs space-y-4">
              <div>
                <h2 className="text-sm font-black text-stone-900 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-[#780000]" />
                  <span>رموز QR لخدمة التوصيل والاستلام باليد</span>
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  رموز جاهزة للطباعة أو النشر في صفحات التواصل الاجتماعي لفتح المينيو مباشرة بنوع الطلب المحدد
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Delivery QR Card */}
                <div className="bg-[#fdfbf9] rounded-2xl p-4 border border-stone-200 flex flex-col justify-between gap-3 text-center">
                  <div>
                    <span className="text-[10px] font-bold text-[#780000] bg-red-50 px-2.5 py-0.5 rounded-full inline-block mb-1.5">
                      خدمة التوصيل 🛵
                    </span>
                    <h3 className="text-sm font-black text-stone-900">
                      باركود التوصيل للمنازل
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-1">
                      يفتح المينيو بوضع التوصيل وحساب المسافة بالـ GPS تلقائياً
                    </p>
                  </div>
                  <div className="py-2 flex justify-center">
                    <QrCode className="w-14 h-14 text-[#780000]" />
                  </div>
                  <button
                    onClick={() => handleOpenCustomQR("delivery")}
                    className="w-full py-2.5 bg-[#780000] hover:bg-[#5c0000] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>عرض وطباعة QR التوصيل</span>
                  </button>
                </div>

                {/* Takeaway / Hand Pickup QR Card */}
                <div className="bg-[#fdfbf9] rounded-2xl p-4 border border-stone-200 flex flex-col justify-between gap-3 text-center">
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full inline-block mb-1.5">
                      الاستلام باليد 🛍️
                    </span>
                    <h3 className="text-sm font-black text-stone-900">
                      باركود الاستلام من الفرع
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-1">
                      يفتح المينيو بوضع الاستلام باليد (سفري) بدون أجور توصيل
                    </p>
                  </div>
                  <div className="py-2 flex justify-center">
                    <QrCode className="w-14 h-14 text-amber-700" />
                  </div>
                  <button
                    onClick={() => handleOpenCustomQR("takeaway")}
                    className="w-full py-2.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>عرض وطباعة QR الاستلام</span>
                  </button>
                </div>

                {/* General Menu QR Card */}
                <div className="bg-[#fdfbf9] rounded-2xl p-4 border border-stone-200 flex flex-col justify-between gap-3 text-center">
                  <div>
                    <span className="text-[10px] font-bold text-stone-700 bg-stone-200/70 px-2.5 py-0.5 rounded-full inline-block mb-1.5">
                      عام 📱
                    </span>
                    <h3 className="text-sm font-black text-stone-900">
                      باركود المنيو العام
                    </h3>
                    <p className="text-[11px] text-stone-500 mt-1">
                      يفتح المينيو الرئيسي مع حرية اختيار نوع الطلب للزبون
                    </p>
                  </div>
                  <div className="py-2 flex justify-center">
                    <QrCode className="w-14 h-14 text-stone-800" />
                  </div>
                  <button
                    onClick={() => handleOpenCustomQR("general")}
                    className="w-full py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>عرض وطباعة QR العام</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-stone-900">
                  إدارة الطاولات وتوليد رموز QR
                </h2>
                <p className="text-xs text-stone-500">
                  توليد وطباعة بطاقات الـ QR لكل طاولة مع شعار المطعم
                </p>
              </div>

              <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-stone-200">
                <NumericInput
                  min={1}
                  value={newTableNumber}
                  onChangeText={(val) => setNewTableNumber(val)}
                  placeholder="رقم الطاولة"
                  className="w-24 text-xs p-2 border rounded-xl"
                />
                <select
                  value={newTableSection}
                  onChange={(e) => setNewTableSection(e.target.value as Table["section"])}
                  className="text-xs p-2 border rounded-xl"
                >
                  <option value="صالة">صالة</option>
                  <option value="عائلات">عائلات</option>
                  <option value="تراس">تراس</option>
                </select>
                <button
                  onClick={handleAddTable}
                  className="px-3 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold hover:bg-stone-800 transition"
                >
                  إضافة طاولة
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {tables.map((table) => (
                <div
                  key={table.id}
                  className="bg-white rounded-2xl p-4 border border-stone-200 shadow-xs flex flex-col justify-between gap-3 text-center"
                >
                  <div>
                    <span className="text-[10px] font-bold text-stone-400 block uppercase">
                      قسم {table.section}
                    </span>
                    <h3 className="text-lg font-black text-stone-900 mt-0.5">
                      طاولة رقم {table.number}
                    </h3>
                  </div>

                  <div className="p-3 bg-stone-50 rounded-xl flex items-center justify-center">
                    <QrCode className="w-16 h-16 text-stone-800" />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleOpenQR(table)}
                      className="flex-1 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>عرض وطباعة الـ QR</span>
                    </button>
                    <button
                      onClick={() => handleDeleteTable(table.id)}
                      className="p-2 text-stone-400 hover:text-red-600 rounded-xl border hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: GENERAL SETTINGS */}
        {activeTab === "settings" && settings && (
          <form
            onSubmit={handleSaveSettings}
            className="bg-white rounded-3xl p-6 border border-stone-200 shadow-xs max-w-3xl space-y-5"
          >
            <div>
              <h2 className="text-base font-black text-stone-900">إعدادات المطعم والطلبات</h2>
              <p className="text-xs text-stone-500">رقم الواتساب، الضرائب، أوقات العمل، والبانر</p>
            </div>

            {/* Toggle Ordering */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-black text-stone-900 block">استقبال الطلبات</span>
                <span className="text-[11px] text-stone-600">
                  يمكن إيقاف استقبال الطلبات فوراً في أوقات الازدحام الشديد
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setSettings({ ...settings, isOrderingEnabled: !settings.isOrderingEnabled })
                }
                className={`px-4 py-2 rounded-xl text-xs font-black transition ${settings.isOrderingEnabled ? "bg-emerald-600 text-white" : "bg-stone-300 text-stone-700"
                  }`}
              >
                {settings.isOrderingEnabled ? "مفتوح ويستقبل الطلبات" : "مغلق مؤقتاً"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="font-bold block mb-1">رقم واتساب المطعم (بدون أصفار أو +):</label>
                <input
                  type="text"
                  value={settings.whatsapp || ""}
                  onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                  placeholder="9647709768760"
                  className="w-full p-2.5 border rounded-xl font-mono text-emerald-800 font-bold"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">هاتف المطعم للاتصال:</label>
                <input
                  type="text"
                  value={settings.phone || ""}
                  onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                  placeholder="+9647709768760"
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">العملة:</label>
                <input
                  type="text"
                  value={settings.currency || ""}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">وقت التحضير المتوقع (دقيقة):</label>
                <NumericInput
                  min={5}
                  value={settings.estimatedPreparationTimeMinutes}
                  onChangeValue={(val) =>
                    setSettings({
                      ...settings,
                      estimatedPreparationTimeMinutes: val || 20,
                    })
                  }
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">نسبة رسوم الخدمة (%):</label>
                <NumericInput
                  min={0}
                  value={settings.serviceFeePercent}
                  onChangeValue={(val) =>
                    setSettings({ ...settings, serviceFeePercent: val || 0 })
                  }
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold block mb-1">نسبة الضريبة (%):</label>
                <NumericInput
                  min={0}
                  value={settings.taxPercent}
                  onChangeValue={(val) =>
                    setSettings({ ...settings, taxPercent: val || 0 })
                  }
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold block mb-1">العنوان:</label>
                <input
                  type="text"
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold block mb-1">أوقات العمل:</label>
                <input
                  type="text"
                  value={settings.openingHours}
                  onChange={(e) => setSettings({ ...settings, openingHours: e.target.value })}
                  className="w-full p-2.5 border rounded-xl"
                />
              </div>
            </div>

            <div className="pt-3 border-t flex justify-end">
              <button
                type="submit"
                className="px-6 py-3 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold shadow-md transition"
              >
                حفظ الإعدادات
              </button>
            </div>
          </form>
        )}

        {/* TAB: DELIVERY ZONES & SETTINGS */}
        {activeTab === "delivery" && settings && (
          <div className="space-y-6 max-w-4xl">
            {/* 1. General Delivery Settings Card */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <h2 className="text-base font-black text-stone-900 flex items-center gap-2">
                    <Bike className="w-5 h-5 text-[#780000]" />
                    <span>إعدادات خدمة التوصيل</span>
                  </h2>
                  <p className="text-xs text-stone-500 mt-0.5">
                    التحكم في تشغيل الخدمة، التوصيل المجاني، والوقت التقديري الافتراضي
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleSaveSettings()}
                  className="px-5 py-2.5 bg-[#780000] hover:bg-[#5c0000] text-white rounded-xl text-xs font-bold shadow-xs hover:shadow transition flex items-center gap-2"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ الإعدادات</span>
                </button>
              </div>

              {/* Delivery Service Master Toggle Card */}
              <div className="p-4 rounded-2xl border border-stone-200/80 bg-stone-50/60 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors shrink-0 ${
                      settings.deliveryEnabled
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-200 text-stone-500"
                    }`}
                  >
                    <Bike className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-stone-900 block">
                        خدمة التوصيل للمنازل
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          settings.deliveryEnabled
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-stone-200 text-stone-600"
                        }`}
                      >
                        {settings.deliveryEnabled ? "مفعّلة" : "معطلة مؤقتاً"}
                      </span>
                    </div>
                    <span className="text-[11px] text-stone-500 mt-0.5 block">
                      {settings.deliveryEnabled
                        ? "خيار التوصيل متاح للزبائن عند إتمام الطلب من المنيو"
                        : "خدمة التوصيل متوقفة حالياً، يتاح للزبائن الطلب داخل المطعم أو الاستلام فقط"}
                    </span>
                  </div>
                </div>

                {/* Sleek Toggle Switch */}
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...settings, deliveryEnabled: !settings.deliveryEnabled };
                    setSettings(updated);
                    handleSaveSettings(undefined, updated);
                  }}
                  className={`relative inline-flex h-7 w-13 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
                    settings.deliveryEnabled ? "bg-emerald-600" : "bg-stone-300"
                  }`}
                  role="switch"
                  aria-checked={settings.deliveryEnabled}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                      settings.deliveryEnabled ? "-translate-x-6" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Pricing Mode Selector */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-stone-900 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-[#780000]" />
                    <span>نظام احتساب كلفة التوصيل للزبائن:</span>
                  </label>
                  <span className="text-[11px] text-stone-400">
                    اختر الطريقة المعتمدة حالياً
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Mode 1: Distance Based (Active by default) */}
                  <div
                    onClick={() => {
                      const updated = { ...settings, deliveryPricingMode: "distance" as const };
                      setSettings(updated);
                      handleSaveSettings(undefined, updated);
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                      (settings.deliveryPricingMode || "distance") === "distance"
                        ? "border-[#780000] bg-red-50/20 shadow-xs"
                        : "border-stone-200 bg-white hover:border-stone-300 opacity-70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            (settings.deliveryPricingMode || "distance") === "distance"
                              ? "bg-[#780000] text-white"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          <Navigation className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-stone-900">
                            حساب الكلفة حسب المسافة (الكيلومتر)
                          </h4>
                          <p className="text-[10px] text-stone-500 mt-0.5">
                            يتم احتساب الأجرة بدقة بناءً على بعد موقع الزبون عن المطعم
                          </p>
                        </div>
                      </div>
                      {(settings.deliveryPricingMode || "distance") === "distance" && (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                          المفعّل حالياً ✓
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Mode 2: Fixed Zones (Suspended) */}
                  <div
                    onClick={() => {
                      const updated = { ...settings, deliveryPricingMode: "fixed" as const };
                      setSettings(updated);
                      handleSaveSettings(undefined, updated);
                    }}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                      settings.deliveryPricingMode === "fixed"
                        ? "border-[#780000] bg-red-50/20 shadow-xs"
                        : "border-stone-200 bg-white hover:border-stone-300 opacity-70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            settings.deliveryPricingMode === "fixed"
                              ? "bg-[#780000] text-white"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          <MapPin className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-stone-900">
                            نظام الأجرة الثابتة حسب المناطق
                          </h4>
                          <p className="text-[10px] text-stone-500 mt-0.5">
                            تحديد أجرة توصيل مخصصة وثابتة لكل حي أو منطقة
                          </p>
                        </div>
                      </div>
                      {settings.deliveryPricingMode === "fixed" ? (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                          المفعّل حالياً ✓
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                          معلّق مؤقتاً ⏸️
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {(settings.deliveryPricingMode || "distance") === "distance" && (
                  <div className="p-3 bg-amber-50/80 border border-amber-200/70 rounded-xl text-xs text-amber-900 flex items-center gap-2.5">
                    <span className="text-base">💡</span>
                    <span>
                      نظام الأجرة الثابتة حسب المناطق <strong className="font-bold">معلق حالياً ومحفوظ بالكامل</strong> دون حذف أي بيانات، ويمكنك التبديل بين النظامين بنقرة واحدة في أي وقت.
                    </span>
                  </div>
                )}
              </div>

              {/* Global Settings Form: 2 Clean Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-stone-100">
                {/* Free Delivery Threshold */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-white space-y-1.5 focus-within:border-[#780000] focus-within:ring-2 focus-within:ring-[#780000]/10 transition">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-800">
                    <label className="flex items-center gap-1.5">
                      <Gift className="w-4 h-4 text-[#780000]" />
                      <span>توصيل مجاني للطلبات فوق:</span>
                    </label>
                    <span className="text-[10px] text-stone-400 font-normal">0 لإلغاء الميزة</span>
                  </div>
                  <div className="relative flex items-center">
                    <NumericInput
                      min={0}
                      value={settings.freeDeliveryThreshold ?? 0}
                      onChangeValue={(val) =>
                        setSettings({
                          ...settings,
                          freeDeliveryThreshold: val || 0,
                        })
                      }
                      className="w-full pl-12 pr-3 py-2 text-sm font-black text-stone-900 border border-stone-200 rounded-xl focus:outline-hidden focus:border-[#780000]"
                      placeholder="0"
                    />
                    <span className="absolute left-3 text-xs font-bold text-stone-400 pointer-events-none">
                      {settings.currency}
                    </span>
                  </div>
                  <p className="text-[10px] text-stone-400">
                    يحصل الزبون على توصيل مجاني تلقائياً إذا بلغت قيمة أصنافه هذا المبلغ.
                  </p>
                </div>

                {/* Default Delivery Time */}
                <div className="p-4 rounded-2xl border border-stone-200 bg-white space-y-1.5 focus-within:border-[#780000] focus-within:ring-2 focus-within:ring-[#780000]/10 transition">
                  <div className="flex items-center justify-between text-xs font-bold text-stone-800">
                    <label className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-[#780000]" />
                      <span>الوقت التقديري الافتراضي:</span>
                    </label>
                  </div>
                  <input
                    type="text"
                    value={settings.defaultDeliveryTime || "30-45 دقيقة"}
                    onChange={(e) =>
                      setSettings({ ...settings, defaultDeliveryTime: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm font-bold text-stone-900 border border-stone-200 rounded-xl focus:outline-hidden focus:border-[#780000]"
                    placeholder="مثال: 30-45 دقيقة"
                  />
                  <p className="text-[10px] text-stone-400">
                    يظهر للزبائن في سلة الشراء وأثناء تتبع خط سير الطلب.
                  </p>
                </div>
              </div>
            </div>

            {/* 2. SECTION: Restaurant Location & Distance Delivery Settings */}
            <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-xs space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <LocateFixed className="w-5 h-5 text-[#780000]" />
                      <span>موقع المطعم وتسعير التوصيل بالمسافة (لكل كم)</span>
                    </h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      النظام المعتمد 🛵
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    حدد إحداثيات موقع المطعم الجغرافي وكلفة الكيلومتر الواحد لحساب الأجرة تلقائياً
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleGetAdminLocation}
                  disabled={gettingAdminLocation}
                  className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  {gettingAdminLocation ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                      <span>جاري قراءة الموقع...</span>
                    </>
                  ) : adminLocationSuccess ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>تم تحديث الإحداثيات بنجاح ✓</span>
                    </>
                  ) : (
                    <>
                      <LocateFixed className="w-3.5 h-3.5 text-blue-600" />
                      <span>جلب موقع المطعم الحالي بالـ GPS 📍</span>
                    </>
                  )}
                </button>
              </div>

              {/* Coordinates & Location Info */}
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  {/* Location Name / Description */}
                  <div>
                    <label className="font-bold text-stone-800 block mb-1">
                      اسم أو عنوان موقع المطعم:
                    </label>
                    <input
                      type="text"
                      value={settings.restaurantLocationName || ""}
                      onChange={(e) =>
                        setSettings({ ...settings, restaurantLocationName: e.target.value })
                      }
                      placeholder="مثال: الفرع الرئيسي - كربلاء، الحسينية"
                      className="w-full px-3 py-2.5 border border-stone-200 rounded-xl font-bold text-stone-900 focus:outline-hidden focus:border-[#780000]"
                    />
                  </div>

                  {/* Latitude */}
                  <div>
                    <label className="font-bold text-stone-800 block mb-1">
                      خط العرض (Latitude) <span className="text-red-500">*</span>:
                    </label>
                    <NumericInput
                      allowDecimal={true}
                      allowNegative={true}
                      value={settings.restaurantLat ?? 32.664911}
                      onChangeValue={(val) =>
                        setSettings({
                          ...settings,
                          restaurantLat: val || 0,
                        })
                      }
                      placeholder="مثال: 32.6160"
                      className="w-full px-3 py-2.5 border border-stone-200 rounded-xl font-mono font-bold text-stone-900 focus:outline-hidden focus:border-[#780000]"
                    />
                  </div>

                  {/* Longitude */}
                  <div>
                    <label className="font-bold text-stone-800 block mb-1">
                      خط الطول (Longitude) <span className="text-red-500">*</span>:
                    </label>
                    <NumericInput
                      allowDecimal={true}
                      allowNegative={true}
                      value={settings.restaurantLng ?? 44.151059}
                      onChangeValue={(val) =>
                        setSettings({
                          ...settings,
                          restaurantLng: val || 0,
                        })
                      }
                      placeholder="مثال: 44.0249"
                      className="w-full px-3 py-2.5 border border-stone-200 rounded-xl font-mono font-bold text-stone-900 focus:outline-hidden focus:border-[#780000]"
                    />
                  </div>
                </div>

                {/* Map Verification Link */}
                {settings.restaurantLat && settings.restaurantLng && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-stone-50 border border-stone-200/80 text-xs">
                    <span className="text-stone-600 font-medium flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#780000]" />
                      <span>
                        الإحداثيات الحالية: ({settings.restaurantLat}, {settings.restaurantLng})
                      </span>
                    </span>
                    <a
                      href={`https://maps.google.com/?q=${settings.restaurantLat},${settings.restaurantLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition"
                    >
                      <span>معاينة النقطة في خرائط Google ↗</span>
                    </a>
                  </div>
                )}

                {/* Pricing Parameters Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-stone-100">
                  {/* Cost per km */}
                  <div className="p-4 rounded-2xl border-2 border-red-100 bg-red-50/20 space-y-1.5">
                    <label className="font-black text-stone-900 block">
                      كلفة التوصيل لكل كم (كم):
                    </label>
                    <div className="relative flex items-center">
                      <NumericInput
                        min={0}
                        value={settings.deliveryCostPerKm ?? 1000}
                        onChangeValue={(val) =>
                          setSettings({
                            ...settings,
                            deliveryCostPerKm: val || 0,
                          })
                        }
                        className="w-full pl-12 pr-3 py-2 text-sm font-black text-[#780000] bg-white border border-red-200 rounded-xl focus:outline-hidden focus:border-[#780000]"
                        placeholder="1000"
                      />
                      <span className="absolute left-3 text-xs font-bold text-stone-400 pointer-events-none">
                        {settings.currency}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500">
                      يُضرب في المسافة المقطوعة بين المطعم والزبون.
                    </p>
                  </div>

                  {/* Min Delivery Fee */}
                  <div className="p-4 rounded-2xl border border-stone-200 bg-white space-y-1.5">
                    <label className="font-black text-stone-900 block">
                      الحد الأدنى لأجرة التوصيل:
                    </label>
                    <div className="relative flex items-center">
                      <NumericInput
                        min={0}
                        value={settings.deliveryMinFee ?? 2000}
                        onChangeValue={(val) =>
                          setSettings({
                            ...settings,
                            deliveryMinFee: val || 0,
                          })
                        }
                        className="w-full pl-12 pr-3 py-2 text-sm font-black text-stone-900 border border-stone-200 rounded-xl focus:outline-hidden focus:border-[#780000]"
                        placeholder="2000"
                      />
                      <span className="absolute left-3 text-xs font-bold text-stone-400 pointer-events-none">
                        {settings.currency}
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500">
                      أقل كلفة تحتسب حتى لو كانت المسافة قريبة جداً.
                    </p>
                  </div>

                  {/* Max Delivery Distance */}
                  <div className="p-4 rounded-2xl border border-stone-200 bg-white space-y-1.5">
                    <label className="font-black text-stone-900 block">
                      أقصى نطاق للتوصيل:
                    </label>
                    <div className="relative flex items-center">
                      <NumericInput
                        min={1}
                        value={settings.deliveryMaxDistanceKm ?? 25}
                        onChangeValue={(val) =>
                          setSettings({
                            ...settings,
                            deliveryMaxDistanceKm: val || 0,
                          })
                        }
                        className="w-full pl-10 pr-3 py-2 text-sm font-black text-stone-900 border border-stone-200 rounded-xl focus:outline-hidden focus:border-[#780000]"
                        placeholder="25"
                      />
                      <span className="absolute left-3 text-xs font-bold text-stone-400 pointer-events-none">
                        كم
                      </span>
                    </div>
                    <p className="text-[10px] text-stone-500">
                      يتم إشعار الزبون بالاعتذار إذا تجاوز هذا النطاق.
                    </p>
                  </div>
                </div>

                {/* Live Distance Fee Simulator */}
                <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-black text-stone-900">
                      <Calculator className="w-4 h-4 text-purple-600" />
                      <span>حاسبة تجريبية فورية لحساب كلفة التوصيل:</span>
                    </div>
                    <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-2 py-0.5 rounded-full">
                      اختبار فوري للمطعم
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-stone-700">المسافة التجريبية:</span>
                      <NumericInput
                        allowDecimal={true}
                        min={0.5}
                        max={50}
                        value={testDistanceKm}
                        onChangeValue={(val) => setTestDistanceKm(val || 1)}
                        className="w-20 px-2.5 py-1.5 border border-stone-300 rounded-lg text-center font-black text-stone-900 bg-white"
                      />
                      <span className="font-bold text-stone-500">كم</span>
                    </div>

                    <div className="flex-1 flex flex-wrap items-center justify-end gap-3">
                      <span className="text-stone-500 text-[11px]">
                        المعادلة: {testDistanceKm} كم × {(settings.deliveryCostPerKm ?? 1000).toLocaleString()} {settings.currency} =
                      </span>
                      <span className="text-base font-black text-[#780000] bg-white px-3 py-1 rounded-xl border border-stone-200 shadow-2xs">
                        {Math.max(
                          settings.deliveryMinFee ?? 2000,
                          Math.round((testDistanceKm * (settings.deliveryCostPerKm ?? 1000)) / 250) * 250
                        ).toLocaleString()}{" "}
                        {settings.currency}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Delivery Zones List Card (Preserved & Suspended when in distance mode) */}
            <div
              className={`bg-white rounded-3xl p-6 border shadow-xs space-y-4 transition-all ${
                (settings.deliveryPricingMode || "distance") === "distance"
                  ? "border-stone-200/60 bg-stone-50/40"
                  : "border-stone-200/80"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-stone-600" />
                      <span>نظام الأجرة الثابتة حسب المناطق والأحياء</span>
                    </h3>
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                        (settings.deliveryPricingMode || "distance") === "distance"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {(settings.deliveryPricingMode || "distance") === "distance"
                        ? "معلّق مؤقتاً ⏸️"
                        : "مفعّل ✓"}
                    </span>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                      {settings.deliveryZones?.length || 0} مناطق محفوظة
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {(settings.deliveryPricingMode || "distance") === "distance"
                      ? "هذا القسم محفوظ بالكامل دون حذف. يمكنك إضافة وتعديل المناطق للعودة إليه لاحقاً."
                      : "حدد أجرة التوصيل الخاصة بكل حي أو منطقة مع الحد الأدنى للطلب"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {(settings.deliveryPricingMode || "distance") === "distance" && (
                    <button
                      type="button"
                      onClick={() => {
                        const updated = { ...settings, deliveryPricingMode: "fixed" as const };
                        setSettings(updated);
                        handleSaveSettings(undefined, updated);
                      }}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-2xs cursor-pointer"
                    >
                      <span>تفعيل هذا النظام</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenAddZone}
                    className="px-4 py-2 bg-stone-800 hover:bg-stone-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة منطقة جديدة</span>
                  </button>
                </div>
              </div>

              {(!settings.deliveryZones || settings.deliveryZones.length === 0) ? (
                <div className="py-12 px-4 text-center border-2 border-dashed border-stone-200 rounded-3xl bg-stone-50/50 flex flex-col items-center justify-center">
                  <div className="w-14 h-14 rounded-2xl bg-red-50 text-[#780000] flex items-center justify-center mb-3">
                    <MapPin className="w-7 h-7" />
                  </div>
                  <h4 className="text-sm font-black text-stone-800 mb-1">
                    لم تقم بإضافة مناطق توصيل بعد
                  </h4>
                  <p className="text-xs text-stone-500 max-w-sm mb-4">
                    أضف الأحياء والمناطق التي يخدمها المطعم مع تحديد كلفة التوصيل لكل منها ليختار الزبون منها بسهولة.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenAddZone}
                    className="px-5 py-2.5 bg-[#780000] hover:bg-[#5c0000] text-white rounded-xl text-xs font-bold shadow-xs flex items-center gap-2 transition"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة أول منطقة توصيل</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {settings.deliveryZones.map((zone) => (
                    <div
                      key={zone.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
                        zone.isActive
                          ? "bg-white border-stone-200 shadow-xs hover:border-stone-300"
                          : "bg-stone-50 border-stone-200/60 opacity-60"
                      }`}
                    >
                      {/* Right: Zone Name + Time badge */}
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            zone.isActive ? "bg-red-50 text-[#780000]" : "bg-stone-200 text-stone-500"
                          }`}
                        >
                          <MapPin className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-black text-stone-900">{zone.nameAr}</h4>
                            <button
                              type="button"
                              onClick={() => handleToggleZone(zone.id)}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full transition flex items-center gap-1 ${
                                zone.isActive
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                                  : "bg-stone-100 text-stone-500 hover:bg-stone-200"
                              }`}
                              title="تبديل الحالة"
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${
                                  zone.isActive ? "bg-emerald-500" : "bg-stone-400"
                                }`}
                              />
                              <span>{zone.isActive ? "متاحة للطلب" : "معطلة"}</span>
                            </button>
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-[11px] text-stone-500">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-stone-400" />
                              <span>{zone.estimatedTime || "30-45 دقيقة"}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Center: Fee & Min order badges */}
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <div className="px-3 py-1.5 bg-red-50 text-[#780000] border border-red-100 rounded-xl font-black">
                          أجرة التوصيل: {zone.fee.toLocaleString()} {settings.currency}
                        </div>

                        <div className="px-3 py-1.5 bg-stone-100 text-stone-700 rounded-xl font-bold">
                          {zone.minOrder && zone.minOrder > 0
                            ? `الحد الأدنى: ${zone.minOrder.toLocaleString()} ${settings.currency}`
                            : "بدون حد أدنى للطلب"}
                        </div>
                      </div>

                      {/* Left: Actions */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEditZone(zone)}
                          className="px-3 py-1.5 rounded-xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold transition flex items-center gap-1.5"
                          title="تعديل المنطقة"
                        >
                          <Edit className="w-3.5 h-3.5 text-stone-500" />
                          <span>تعديل</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteZone(zone.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 rounded-xl hover:bg-red-50 transition"
                          title="حذف المنطقة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal: Add / Edit Delivery Zone */}
            {showAddZoneModal && (
              <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
                <div
                  className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-scale-up"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between border-b border-stone-100 pb-3">
                    <h3 className="text-base font-black text-stone-900 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-red-50 text-[#780000] flex items-center justify-center">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <span>{editingZone ? "تعديل منطقة التوصيل" : "إضافة منطقة توصيل جديدة"}</span>
                    </h3>
                    <button
                      onClick={() => {
                        setShowAddZoneModal(false);
                        setEditingZone(null);
                      }}
                      className="p-1.5 rounded-full hover:bg-stone-100 text-stone-400 hover:text-stone-700 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="space-y-4 text-xs">
                    {/* Zone Name */}
                    <div>
                      <label className="font-bold text-stone-800 block mb-1">
                        اسم الحي أو المنطقة <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newZoneNameAr}
                        onChange={(e) => setNewZoneNameAr(e.target.value)}
                        placeholder="مثال: المجتبى، حي الحسين، المعلمين"
                        className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl font-bold text-stone-900 focus:outline-hidden focus:border-[#780000] focus:ring-2 focus:ring-[#780000]/10 transition"
                        autoFocus
                      />
                    </div>

                    {/* Fee & Min Order */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-stone-800 block mb-1">
                          أجرة التوصيل ({settings.currency}) <span className="text-red-500">*</span>
                        </label>
                        <NumericInput
                          min={0}
                          value={newZoneFee}
                          onChangeValue={(val) => setNewZoneFee(val || 0)}
                          className="w-full px-3 py-2.5 border border-stone-200 rounded-xl font-black text-[#780000] focus:outline-hidden focus:border-[#780000] focus:ring-2 focus:ring-[#780000]/10 transition"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-stone-800 block mb-1">
                          الحد الأدنى للطلب ({settings.currency})
                        </label>
                        <NumericInput
                          min={0}
                          value={newZoneMinOrder}
                          onChangeValue={(val) => setNewZoneMinOrder(val || 0)}
                          placeholder="0 لعدم وجود حد أدنى"
                          className="w-full px-3 py-2.5 border border-stone-200 rounded-xl font-bold text-stone-800 focus:outline-hidden focus:border-[#780000] focus:ring-2 focus:ring-[#780000]/10 transition"
                        />
                      </div>
                    </div>

                    {/* Est Time */}
                    <div>
                      <label className="font-bold text-stone-800 block mb-1">
                        الوقت التقديري للتوصيل
                      </label>
                      <input
                        type="text"
                        value={newZoneTime}
                        onChange={(e) => setNewZoneTime(e.target.value)}
                        placeholder="مثال: 30-45 دقيقة"
                        className="w-full px-3.5 py-2.5 border border-stone-200 rounded-xl font-semibold text-stone-800 focus:outline-hidden focus:border-[#780000] focus:ring-2 focus:ring-[#780000]/10 transition"
                      />
                      <span className="text-[10px] text-stone-400 mt-1 block">
                        يظهر للزبون عند اختياره هذه المنطقة تحديداً
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddZoneModal(false);
                        setEditingZone(null);
                      }}
                      className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl text-xs font-bold transition"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveZoneModal}
                      disabled={!newZoneNameAr.trim()}
                      className="px-6 py-2.5 bg-[#780000] hover:bg-[#5c0000] text-white rounded-xl text-xs font-bold shadow-xs transition disabled:opacity-50"
                    >
                      {editingZone ? "حفظ التعديل" : "إضافة المنطقة"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: CUSTOMER REVIEWS */}
        {activeTab === "reviews" && (
          <div className="space-y-5">
            {/* Header & Refresh */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs">
              <div>
                <h2 className="text-base font-black text-stone-900 flex items-center gap-2">
                  <Star className="w-5 h-5 text-amber-500 fill-amber-400" />
                  تقييمات وآراء الزبائن
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  استعراض آراء العملاء وانطباعاتهم بعد استلام الطلبات ومستوى رضاهم
                </p>
              </div>
              <button
                type="button"
                onClick={fetchReviews}
                disabled={isLoadingReviews}
                className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Clock className={`w-3.5 h-3.5 ${isLoadingReviews ? "animate-spin" : ""}`} />
                <span>تحديث الآراء</span>
              </button>
            </div>

            {/* Rating Stats Grid */}
            {(() => {
              const total = reviews.length;
              const avg = total > 0 ? (reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / total).toFixed(1) : "0.0";
              const fiveCount = reviews.filter((r) => Number(r.rating) === 5).length;
              const fourCount = reviews.filter((r) => Number(r.rating) === 4).length;
              const threeCount = reviews.filter((r) => Number(r.rating) === 3).length;
              const lowCount = reviews.filter((r) => Number(r.rating) <= 2).length;
              const satisfaction = total > 0 ? Math.round(((fiveCount + fourCount) / total) * 100) : 100;

              return (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                      <Star className="w-6 h-6 fill-amber-400 text-amber-500" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-stone-500 block">متوسط التقييم العام</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-stone-900">{avg}</span>
                        <span className="text-xs font-bold text-stone-400">/ 5.0</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-stone-500 block">إجمالي الآراء والتقييمات</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-stone-900">{total}</span>
                        <span className="text-xs font-bold text-stone-400">تقييم</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                      <ThumbsUp className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-stone-500 block">نسبة رضا الزبائن</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-emerald-700">{satisfaction}%</span>
                        <span className="text-xs font-bold text-stone-400">راضي جداً</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Sparkles className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-stone-500 block">تقييمات 5 نجوم (ممتاز)</span>
                      <div className="flex items-baseline gap-1 mt-0.5">
                        <span className="text-2xl font-black text-purple-900">{fiveCount}</span>
                        <span className="text-xs font-bold text-stone-400">
                          ({total > 0 ? Math.round((fiveCount / total) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Filter Chips */}
            <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-stone-200/80 shadow-xs text-xs font-bold">
              <span className="text-stone-500 ml-1">تصفية التقييمات:</span>
              <button
                type="button"
                onClick={() => setReviewFilter("all")}
                className={`px-3 py-1.5 rounded-xl transition ${
                  reviewFilter === "all"
                    ? "bg-[#780000] text-white shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                الكل ({reviews.length})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter(5)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 transition ${
                  reviewFilter === 5
                    ? "bg-amber-500 text-white shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                <span>5 نجوم ★</span>
                <span>({reviews.filter((r) => Number(r.rating) === 5).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter(4)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 transition ${
                  reviewFilter === 4
                    ? "bg-emerald-600 text-white shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                <span>4 نجوم ★</span>
                <span>({reviews.filter((r) => Number(r.rating) === 4).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter(3)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 transition ${
                  reviewFilter === 3
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                <span>3 نجوم ★</span>
                <span>({reviews.filter((r) => Number(r.rating) === 3).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter(2)}
                className={`px-3 py-1.5 rounded-xl flex items-center gap-1 transition ${
                  reviewFilter === 2
                    ? "bg-rose-600 text-white shadow-xs"
                    : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                }`}
              >
                <span>1-2 نجوم ★</span>
                <span>({reviews.filter((r) => Number(r.rating) <= 2).length})</span>
              </button>
            </div>

            {/* Reviews List */}
            {(() => {
              const filtered = reviews.filter((r) => {
                if (reviewFilter === "all") return true;
                if (reviewFilter === 2) return Number(r.rating) <= 2;
                return Number(r.rating) === reviewFilter;
              });

              if (filtered.length === 0) {
                return (
                  <div className="bg-white rounded-2xl p-12 text-center border border-stone-200/80 shadow-xs space-y-3">
                    <div className="w-14 h-14 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto">
                      <Star className="w-7 h-7 fill-amber-400 text-amber-400" />
                    </div>
                    <h3 className="text-base font-black text-stone-800">لا توجد تقييمات مسجلة بعد</h3>
                    <p className="text-xs text-stone-500 max-w-sm mx-auto">
                      عند اكتمال وتسليم أي طلب، سيظهر للزبون خيار تقييم الطلب وإعطاء رأيه، وستُعرض تقييماتهم هنا فوراً.
                    </p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filtered.map((rev) => {
                    const ratingNum = Number(rev.rating) || 5;
                    const dateStr = rev.createdAt
                      ? new Date(rev.createdAt).toLocaleString("ar-IQ", {
                          dateStyle: "short",
                          timeStyle: "short",
                        })
                      : "الآن";

                    return (
                      <div
                        key={rev.id}
                        className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs hover:shadow-md transition space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-3">
                          {/* Card Header */}
                          <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-black text-stone-900">
                                  {rev.customerName || "زبون مطعم رهيب"}
                                </h4>
                                {rev.orderNumber && (
                                  <span className="text-[10px] font-extrabold bg-[#780000]/10 text-[#780000] px-2 py-0.5 rounded-full">
                                    طلب #{rev.orderNumber}
                                  </span>
                                )}
                              </div>
                              {rev.customerPhone && (
                                <a
                                  href={`tel:${rev.customerPhone}`}
                                  className="text-xs text-stone-500 font-bold hover:text-[#780000] transition mt-0.5 inline-block"
                                >
                                  📞 {rev.customerPhone}
                                </a>
                              )}
                            </div>
                            <div className="text-left">
                              <span className="text-[11px] font-bold text-stone-400 block">{dateStr}</span>
                              {rev.orderType && (
                                <span className="text-[10px] font-bold bg-stone-100 text-stone-600 px-2 py-0.5 rounded-md mt-1 inline-block">
                                  {rev.orderType === "delivery" && "توصيل 🛵"}
                                  {rev.orderType === "takeaway" && "سفري 🥡"}
                                  {rev.orderType === "table" && "صالة 🍽️"}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Stars and Rating Tag */}
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-4 h-4 ${
                                    s <= ratingNum
                                      ? "text-amber-400 fill-amber-400"
                                      : "text-stone-200"
                                  }`}
                                />
                              ))}
                            </div>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                                ratingNum === 5
                                  ? "bg-amber-50 text-amber-700"
                                  : ratingNum === 4
                                  ? "bg-emerald-50 text-emerald-700"
                                  : ratingNum === 3
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-rose-50 text-rose-700"
                              }`}
                            >
                              {ratingNum === 5 && "ممتاز جداً 🔥"}
                              {ratingNum === 4 && "جيد جداً 👍"}
                              {ratingNum === 3 && "مقبول 👌"}
                              {ratingNum <= 2 && "تجربة غير مرضية 👎"}
                            </span>
                          </div>

                          {/* Selected Preset Opinion Tags */}
                          {Array.isArray(rev.tags) && rev.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {rev.tags.map((tag, idx) => (
                                <span
                                  key={idx}
                                  className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-stone-100 text-stone-800 border border-stone-200/60"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Written Comment */}
                          {rev.comment && (
                            <div className="bg-stone-50 border border-stone-200/70 rounded-xl p-3 text-xs text-stone-700 font-medium leading-relaxed flex items-start gap-2">
                              <MessageSquare className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                              <p className="flex-1 italic">"{rev.comment}"</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 6: ANALYTICS */}
        {activeTab === "analytics" && (
          <div className="space-y-5" dir="rtl">
            {/* Control Bar: Time-Range Filters & Export CSV */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black text-stone-500 flex items-center gap-1.5 ml-2">
                  <Filter className="w-3.5 h-3.5 text-stone-400" />
                  النطاق الزمني:
                </span>
                <div className="inline-flex p-1 bg-stone-100 rounded-xl gap-1">
                  {[
                    { id: "today", label: "اليوم" },
                    { id: "week", label: "آخر 7 أيام" },
                    { id: "month", label: "آخر 30 يوم" },
                    { id: "all", label: "كل الوقت" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setAnalyticsRange(t.id as any)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black transition ${
                        analyticsRange === t.id
                          ? "bg-white text-stone-900 shadow-xs"
                          : "text-stone-500 hover:text-stone-900"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] font-bold text-stone-400 mr-2">
                  ({filteredOrders.length} طلب ضمن النطاق)
                </span>
              </div>

              <button
                onClick={handleExportCSV}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs hover:shadow-md transition flex items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>تصدير تقرير الإكسل (CSV)</span>
              </button>
            </div>

            {/* 4 Executive KPI Cards (Optimized RTL Layout) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Sales */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs hover:shadow-md transition flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <DollarSign className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-stone-500 block truncate">إجمالي المبيعات المحققة</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-stone-900 tracking-tight">
                      {totalSales.toLocaleString()}
                    </span>
                    <span className="text-xs font-extrabold text-stone-500">
                      {settings?.currency || "د.ع"}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between text-[10px]">
                    <span className="text-stone-400 font-medium">صافي الطلبات</span>
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      نقداً بالكامل
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 2: Orders Count */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs hover:shadow-md transition flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-stone-500 block truncate">عدد الطلبات الصافية</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-stone-900 tracking-tight">
                      {nonCancelledOrders.length}
                    </span>
                    <span className="text-xs font-extrabold text-stone-500">طلب نشط</span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between text-[10px]">
                    <span className="text-stone-400 font-medium">
                      {cancelledOrders.length} ملغي
                    </span>
                    <span className="font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                      {completedOrders.length} مكتمل
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Avg Order Value */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs hover:shadow-md transition flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-stone-500 block truncate">متوسط قيمة الفاتورة</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-amber-600 tracking-tight">
                      {avgOrderValue.toLocaleString()}
                    </span>
                    <span className="text-xs font-extrabold text-stone-500">
                      {settings?.currency || "د.ع"}
                    </span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-stone-100 flex items-center justify-between text-[10px]">
                    <span className="text-stone-400 font-medium">معدل سلة الزبون</span>
                    <span className="font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
                      متوسط الطلب
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 4: Service Type */}
              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs hover:shadow-md transition flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Users className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-[11px] font-bold text-stone-500 block truncate">نوع الخدمة والطلب</span>
                  <div className="mt-1 flex items-baseline justify-between text-xs font-black">
                    <span className="text-stone-800">
                      صالة: <span dir="ltr">{dineInPercent}%</span> ({dineInCount})
                    </span>
                    <span className="text-purple-700">
                      سفري: <span dir="ltr">{takeawayPercent}%</span> ({takeawayCount})
                    </span>
                  </div>
                  {/* Visual Progress Bar (Filling Right to Left) */}
                  <div className="mt-2 w-full bg-purple-100 h-2 rounded-full overflow-hidden flex flex-row justify-start" dir="rtl">
                    <div style={{ width: `${dineInPercent}%` }} className="bg-stone-800 h-full transition-all duration-500 shrink-0" />
                    <div style={{ width: `${takeawayPercent}%` }} className="bg-purple-600 h-full transition-all duration-500 shrink-0" />
                  </div>
                  <div className="mt-2 pt-1 border-t border-stone-100 flex items-center justify-between text-[10px] text-stone-400 font-bold">
                    <span>صالة: {dineInSales.toLocaleString()} {settings?.currency}</span>
                    <span>سفري: {takeawaySales.toLocaleString()} {settings?.currency}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Section: 7-Day Interactive Sales Chart + Category Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 7-Day Trend Bar Chart */}
              <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-amber-600" />
                      حركة المبيعات خلال الـ 7 أيام الماضية
                    </h3>
                    <span className="text-xs font-extrabold text-stone-400">
                      إجمالي الأسبوع: {last7DaysTrend.reduce((s, d) => s + d.total, 0).toLocaleString()} {settings?.currency}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mb-6 font-medium">
                    مقارنة يومية فورية للمبيعات وحجم الطلبات
                  </p>
                </div>

                {/* Bar Chart Container */}
                <div className="h-48 flex items-end justify-between gap-2 pt-6 pb-2 px-1 border-b border-stone-100" dir="rtl">
                  {last7DaysTrend.map((day, i) => {
                    const heightPercent = Math.max(12, Math.round((day.total / peakSales) * 100));
                    const isToday = day.isToday ?? (i === 0);
                    return (
                      <div key={i} className="flex-1 flex flex-col items-center h-full justify-end group relative">
                        {/* Tooltip on hover */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-10 bg-stone-900 text-white text-[10px] py-1 px-2 rounded-lg font-bold shadow-lg pointer-events-none whitespace-nowrap z-10">
                          {day.total.toLocaleString()} {settings?.currency} ({day.count} طلب)
                        </div>

                        {/* Amount above bar */}
                        <span className="text-[9px] font-black text-stone-500 mb-1 group-hover:text-amber-600 transition">
                          {day.total > 0 ? `${Math.round(day.total / 1000)}k` : "0"}
                        </span>

                        {/* Bar Pillar */}
                        <div className="w-full max-w-[38px] bg-stone-100 rounded-t-xl overflow-hidden flex flex-col justify-end h-full">
                          <div
                            style={{ height: `${heightPercent}%` }}
                            className={`w-full rounded-t-xl transition-all duration-700 ${
                              isToday
                                ? "bg-gradient-to-t from-amber-600 to-amber-400 shadow-xs"
                                : "bg-gradient-to-t from-stone-400 to-stone-300 group-hover:from-stone-700 group-hover:to-stone-500"
                            }`}
                          />
                        </div>

                        {/* Day Name & Date */}
                        <span className={`text-[11px] font-black mt-2 ${isToday ? "text-amber-600" : "text-stone-700"}`}>
                          {day.dayLabel}
                        </span>
                        <span className="text-[9px] font-bold text-stone-400">
                          {day.dateFormatted}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Highlight Footer */}
                <div className="mt-4 pt-2 flex items-center justify-between text-xs text-stone-500 bg-stone-50 p-2.5 rounded-xl border border-stone-100">
                  <span className="font-bold flex items-center gap-1.5 text-stone-700">
                    <Flame className="w-3.5 h-3.5 text-amber-500" />
                    ذروة المبيعات: يوم {bestDay.dayLabel} ({bestDay.dateFormatted})
                  </span>
                  <span className="font-black text-amber-600">
                    {bestDay.total.toLocaleString()} {settings?.currency}
                  </span>
                </div>
              </div>

              {/* Category Sales Breakdown */}
              <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <PieChart className="w-4 h-4 text-purple-600" />
                      توزيع المبيعات حسب الأقسام
                    </h3>
                    <span className="text-xs font-bold text-stone-400">
                      {sortedCategories.length} أقسام نشطة
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mb-4 font-medium">
                    حجم الإيرادات وعدد الأصناف المباعة في كل قسم
                  </p>
                </div>

                <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[220px] pr-1">
                  {sortedCategories.length === 0 ? (
                    <div className="text-center py-10 text-stone-400 text-xs font-bold">
                      لا توجد مبيعات مسجلة في هذا النطاق الزمني
                    </div>
                  ) : (
                    sortedCategories.map((cat, idx) => {
                      const share = totalSales > 0 ? Math.round((cat.revenue / totalSales) * 100) : 0;
                      return (
                        <div key={cat.id || idx} className="space-y-1">
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span className="text-stone-800 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-purple-500" />
                              {cat.name}
                              <span className="text-[10px] text-stone-400 font-normal">
                                ({cat.count} قطعة)
                              </span>
                            </span>
                            <div className="flex items-center gap-1.5 font-black">
                              <span className="text-stone-900">{cat.revenue.toLocaleString()} {settings?.currency}</span>
                              <span dir="ltr" className="text-[10px] text-purple-600 font-extrabold">({share}%)</span>
                            </div>
                          </div>
                          {/* Progress bar starting strictly from right in RTL */}
                          <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden flex flex-row justify-start" dir="rtl">
                            <div
                              style={{ width: `${Math.max(4, share)}%` }}
                              className="bg-gradient-to-l from-purple-500 to-indigo-500 h-full rounded-full transition-all duration-500 shrink-0"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="mt-4 pt-2 border-t border-stone-100 text-[11px] text-stone-400 flex items-center justify-between">
                  <span>يتم احتساب الأقسام تلقائياً وفق أصناف الفواتير</span>
                  <span className="font-bold text-stone-600">تحديث فوري</span>
                </div>
              </div>
            </div>

            {/* Bottom Section: Top 5 Dishes Leaderboard + Operational Statuses */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top 5 Best-Selling Dishes */}
              <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                    <Flame className="w-4 h-4 text-rose-500" />
                    الأطباق الأكثر طلباً ومبيعاً (الأعلى إقبالاً ⭐)
                  </h3>
                  <span className="text-xs font-bold text-stone-400">
                    ترتيب حسب الشعبية
                  </span>
                </div>
                <p className="text-[11px] text-stone-400 mb-4 font-medium">
                  الوجبات الأكثر تحقيقاً للمبيعات والإقبال من الزبائن
                </p>

                <div className="space-y-2.5">
                  {topDishes.length === 0 ? (
                    <div className="text-center py-8 text-stone-400 text-xs font-bold">
                      لم يتم تسجيل مبيعات أطباق في الفترة المحددة
                    </div>
                  ) : (
                    topDishes.map((dish, i) => {
                      const medals = ["🥇", "🥈", "🥉", "4", "5"];
                      const rankColors = [
                        "bg-amber-100 text-amber-800 border-amber-300",
                        "bg-slate-100 text-slate-700 border-slate-300",
                        "bg-orange-100 text-orange-800 border-orange-300",
                        "bg-stone-100 text-stone-600 border-stone-200",
                        "bg-stone-100 text-stone-600 border-stone-200",
                      ];

                      return (
                        <div
                          key={i}
                          className="p-2.5 rounded-xl border border-stone-100 hover:border-amber-200 bg-stone-50/60 hover:bg-white transition flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-7 h-7 rounded-xl flex items-center justify-center font-black text-xs border ${rankColors[i]}`}
                            >
                              {medals[i]}
                            </span>
                            <div className="w-10 h-10 rounded-xl overflow-hidden border border-stone-200 shadow-2xs shrink-0">
                              <FoodImage
                                src={dish.imageUrl}
                                alt={dish.nameAr}
                                iconClassName="w-5 h-5 text-amber-700"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div>
                              <h4 className="text-xs font-black text-stone-900 leading-tight">
                                {dish.nameAr}
                              </h4>
                              {dish.nameEn && (
                                <span className="text-[10px] text-stone-400 font-semibold block">
                                  {dish.nameEn}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="text-left shrink-0">
                            <div className="flex items-center justify-end gap-1.5">
                              <span className="text-xs font-black text-amber-600">
                                {dish.count}
                              </span>
                              <span className="text-[10px] font-bold text-stone-500">وجبة</span>
                            </div>
                            <span className="text-[10px] font-extrabold text-stone-400 block">
                              {dish.revenue.toLocaleString()} {settings?.currency}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Operations & Fulfillment Health */}
              <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      كفاءة العمليات وحالات الطلبات
                    </h3>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                      {filteredOrders.length > 0
                        ? `${Math.round((completedOrders.length / filteredOrders.length) * 100)}% معدل الإنجاز`
                        : "100% جاهزية"}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mb-4 font-medium">
                    متابعة مسار تجهيز الطلبات من المطبخ وحتى التسليم
                  </p>
                </div>

                {/* Status Badges Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 my-2">
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                    <span className="text-[11px] font-bold text-emerald-700 block">مكتملة ومستلمة</span>
                    <span className="text-xl font-black text-emerald-800 mt-1 block">
                      {completedOrders.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
                    <span className="text-[11px] font-bold text-amber-700 block">قيد التحضير بالمطبخ</span>
                    <span className="text-xl font-black text-amber-800 mt-1 block">
                      {preparingOrders.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-100">
                    <span className="text-[11px] font-bold text-blue-700 block">طلبات جديدة</span>
                    <span className="text-xl font-black text-blue-800 mt-1 block">
                      {newOrders.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-purple-50/70 border border-purple-100">
                    <span className="text-[11px] font-bold text-purple-700 block">جاهزة للتسليم</span>
                    <span className="text-xl font-black text-purple-800 mt-1 block">
                      {filteredOrders.filter((o) => o.status === "ready").length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-100">
                    <span className="text-[11px] font-bold text-rose-700 block">ملغاة</span>
                    <span className="text-xl font-black text-rose-800 mt-1 block">
                      {cancelledOrders.length}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-100/70 border border-stone-200">
                    <span className="text-[11px] font-bold text-stone-600 block">إجمالي السجلات</span>
                    <span className="text-xl font-black text-stone-900 mt-1 block">
                      {filteredOrders.length}
                    </span>
                  </div>
                </div>

                {/* Fulfillment Health Progress */}
                <div className="mt-4 pt-3 border-t border-stone-100">
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-stone-600">نسبة نجاح التسليم دون إلغاء</span>
                    <span className="text-emerald-600 font-black" dir="ltr">
                      {filteredOrders.length > 0
                        ? `${100 - Math.round((cancelledOrders.length / filteredOrders.length) * 100)}%`
                        : "100%"}
                    </span>
                  </div>
                  {/* Progress bar strictly starts from right */}
                  <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden flex flex-row justify-start" dir="rtl">
                    <div
                      style={{
                        width: `${
                          filteredOrders.length > 0
                            ? 100 - Math.round((cancelledOrders.length / filteredOrders.length) * 100)
                            : 100
                        }%`,
                      }}
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500 shrink-0"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Orders Log / Table */}
            <div className="bg-white rounded-2xl p-5 border border-stone-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-black text-stone-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-stone-600" />
                    سجل أحدث العمليات والطلبات
                  </h3>
                  <p className="text-[11px] text-stone-400 font-medium">
                    آخر 10 طلبات واردة في النظام وحالتها الراهنة
                  </p>
                </div>
                <span className="text-xs font-bold text-stone-500 bg-stone-100 px-3 py-1 rounded-xl">
                  عرض آخر {Math.min(10, filteredOrders.length)} من أصل {filteredOrders.length}
                </span>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="text-center py-8 text-stone-400 text-xs font-bold">
                  لا توجد طلبات مسجلة ضمن النطاق الزمني المحدد
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead>
                      <tr className="border-b border-stone-100 text-stone-400 font-bold text-[11px]">
                        <th className="pb-3 pr-2">رقم الطلب</th>
                        <th className="pb-3">التوقيت</th>
                        <th className="pb-3">النوع والوجهة</th>
                        <th className="pb-3">ملخص الأصناف</th>
                        <th className="pb-3">المبلغ</th>
                        <th className="pb-3 pl-2">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100 font-medium">
                      {filteredOrders.slice(0, 10).map((o) => {
                        const statusConfig: { [k: string]: { label: string; cls: string } } = {
                          received: { label: "وارد جديد", cls: "bg-blue-50 text-blue-700 border-blue-200" },
                          new: { label: "جديد", cls: "bg-blue-50 text-blue-700 border-blue-200" },
                          preparing: { label: "قيد التحضير", cls: "bg-amber-50 text-amber-700 border-amber-200" },
                          ready: { label: "جاهز", cls: "bg-purple-50 text-purple-700 border-purple-200" },
                          completed: { label: "مكتمل", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
                          cancelled: { label: "ملغي", cls: "bg-rose-50 text-rose-700 border-rose-200" },
                        };
                        const st = statusConfig[o.status] || { label: o.status, cls: "bg-stone-100 text-stone-700" };
                        const dateStr = new Date(o.createdAt).toLocaleTimeString("ar-IQ", {
                          hour: "2-digit",
                          minute: "2-digit",
                        });

                        return (
                          <tr key={o.id} className="hover:bg-stone-50/80 transition">
                            <td className="py-3 pr-2 font-black text-stone-900">
                              #{o.orderNumber}
                            </td>
                            <td className="py-3 text-stone-500 font-bold text-[11px]">
                              {dateStr}
                            </td>
                            <td className="py-3">
                              {o.type === "table" ? (
                                <span className="inline-flex items-center gap-1 font-bold text-stone-800">
                                  <span className="w-1.5 h-1.5 rounded-full bg-stone-700" />
                                  طاولة {o.tableNumber}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 font-bold text-purple-700">
                                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                                  سفري {o.customerName ? `(${o.customerName})` : ""}
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-stone-600 max-w-[200px] truncate" title={(o.items || []).map((i) => `${i.nameAr} (${i.quantity})`).join("، ")}>
                              {(o.items || []).map((i) => `${i.nameAr} ×${i.quantity}`).join("، ")}
                            </td>
                            <td className="py-3 font-black text-stone-900">
                              {o.total?.toLocaleString()} {settings?.currency}
                            </td>
                            <td className="py-3 pl-2">
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${st.cls}`}>
                                {st.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: BANNERS & NEW DISH PROMO */}
        {activeTab === "banners" && settings && (
          <div className="space-y-6">
            {/* Header / Intro Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-stone-900">
                    بنرات الإعلانات والترويج للأطباق الجديدة
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    أعلن لزبائنك عن أحدث الأطباق أو العروض الحصرية ببنر تفاعلي ملفت في أعلى قائمة الطعام
                  </p>
                </div>
              </div>
            </div>

            {/* Banner Configuration Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-black text-stone-900">
                    إعدادات بنر الطبق الجديد
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-stone-600">الحالة:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const current = settings.promoBanner || {
                          id: "promo-dish-1",
                          isActive: false,
                          title: "طبق جديد مميز في قائمتنا! ✨",
                        };
                        setSettings({
                          ...settings,
                          promoBanner: {
                            ...current,
                            isActive: !current.isActive,
                          },
                        });
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
                        settings.promoBanner?.isActive
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-stone-200 text-stone-600 hover:bg-stone-300"
                      }`}
                    >
                      {settings.promoBanner?.isActive ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>نشط بالمنيو</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          <span>معطّل ومخفي</span>
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={isSavingSettings}
                    onClick={() => handleSaveSettings()}
                    className="px-4 py-1.5 bg-[#780000] hover:bg-[#600000] disabled:bg-stone-400 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isSavingSettings ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    <span>حفظ التعديلات</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Linked Dish */}
                <div>
                  <label className="font-bold text-xs text-stone-800 block mb-1.5">
                    ربط البنر بطبق من القائمة:
                  </label>
                  <select
                    value={
                      settings.promoBanner?.itemId &&
                      menuItems.some((i) => i.id === settings.promoBanner?.itemId)
                        ? settings.promoBanner.itemId
                        : ""
                    }
                    onChange={(e) => {
                      const selectedId = e.target.value;
                      const linked = menuItems.find((i) => i.id === selectedId);
                      const current = settings.promoBanner || {
                        id: "promo-dish-1",
                        isActive: true,
                        title: "",
                      };
                      setSettings({
                        ...settings,
                        promoBanner: {
                          ...current,
                          itemId: selectedId,
                          title: current.title || (linked ? `طبق جديد: ${linked.nameAr}` : ""),
                          subtitle: current.subtitle || linked?.descriptionAr || "",
                        },
                      });
                    }}
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                  >
                    <option value="">-- بدون ربط بطبق محدد (إعلان عام) --</option>
                    {menuItems.map((item) => {
                      const catName =
                        categories.find((c) => c.id === item.categoryId)?.nameAr?.trim() || "";
                      return (
                        <option key={item.id} value={item.id}>
                          {catName ? `${catName} — ` : ""}
                          {item.nameAr} ({item.basePrice.toLocaleString()} {settings.currency})
                        </option>
                      );
                    })}
                  </select>
                  {settings.promoBanner?.itemId &&
                  !menuItems.some((i) => i.id === settings.promoBanner?.itemId) ? (
                    <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px] font-bold flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        الطبق المرتبط بهذا البنر سابقاً لم يعد موجوداً في القائمة. يرجى اختيار طبق
                        جديد من القائمة أعلاه ثم الضغط على «حفظ التعديلات» لتفعيل زر «اطلب الآن».
                      </span>
                    </div>
                  ) : (
                    <p className="text-[10px] text-stone-400 mt-1">
                      عند اختيار طبق، سينتقل الزبون عند ضغط «اطلب الآن» إلى قسم الطبق وتفتح نافذة
                      الطلب فوراً!
                    </p>
                  )}
                </div>

                {/* Badge text */}
                <div>
                  <label className="font-bold text-xs text-stone-800 block mb-1.5">
                    شارة البنر الترويجية:
                  </label>
                  <input
                    type="text"
                    value={settings.promoBanner?.badgeText || ""}
                    onChange={(e) => {
                      const current = settings.promoBanner || {
                        id: "promo-dish-1",
                        isActive: true,
                        title: "",
                      };
                      setSettings({
                        ...settings,
                        promoBanner: { ...current, badgeText: e.target.value },
                      });
                    }}
                    placeholder="مثال: جديد وحصري 🔥 أو لفترة محدودة"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                  />
                </div>
              </div>

              {/* Title & Subtitle */}
              <div className="space-y-4">
                <div>
                  <label className="font-bold text-xs text-stone-800 block mb-1.5">
                    عنوان البنر الترويجي:
                  </label>
                  <input
                    type="text"
                    value={settings.promoBanner?.title || ""}
                    onChange={(e) => {
                      const current = settings.promoBanner || {
                        id: "promo-dish-1",
                        isActive: true,
                        title: "",
                      };
                      setSettings({
                        ...settings,
                        promoBanner: { ...current, title: e.target.value },
                      });
                    }}
                    placeholder="مثال: طبق جديد مميز في قائمتنا! ✨"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                  />
                </div>

                <div>
                  <label className="font-bold text-xs text-stone-800 block mb-1.5">
                    الوصف الترويجي:
                  </label>
                  <textarea
                    rows={2}
                    value={settings.promoBanner?.subtitle || ""}
                    onChange={(e) => {
                      const current = settings.promoBanner || {
                        id: "promo-dish-1",
                        isActive: true,
                        title: "",
                      };
                      setSettings({
                        ...settings,
                        promoBanner: { ...current, subtitle: e.target.value },
                      });
                    }}
                    placeholder="اكتب نبذة شهية ومحفزة للزبائن لتجربة هذا الطبق..."
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-medium text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000] leading-relaxed"
                  />
                </div>
              </div>

              {/* Button text & Image */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="font-bold text-xs text-stone-800 block mb-1.5">
                    نص زر الدعوة للطلب:
                  </label>
                  <input
                    type="text"
                    value={settings.promoBanner?.buttonText || ""}
                    onChange={(e) => {
                      const current = settings.promoBanner || {
                        id: "promo-dish-1",
                        isActive: true,
                        title: "",
                      };
                      setSettings({
                        ...settings,
                        promoBanner: { ...current, buttonText: e.target.value },
                      });
                    }}
                    placeholder="مثال: اطلب الآن وجربه"
                    className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                  />
                </div>

                <div>
                  <label className="font-bold text-xs text-stone-800 block mb-1.5">
                    صورة البنر (اختياري - يفضل تركها لتستخدم صورة الطبق تلقائياً):
                  </label>
                  <div className="flex items-center gap-3">
                    {settings.promoBanner?.imageUrl ? (
                      <div className="relative group shrink-0">
                        <img
                          src={settings.promoBanner.imageUrl}
                          alt="Banner Preview"
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-stone-200 shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (settings.promoBanner) {
                              setSettings({
                                ...settings,
                                promoBanner: {
                                  ...settings.promoBanner,
                                  imageUrl: "",
                                },
                              });
                            }
                          }}
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] shadow-xs"
                          title="إزالة الصورة المخصصة"
                        >
                          ✕
                        </button>
                      </div>
                    ) : null}

                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition shadow-xs">
                      {isUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>رفع صورة بنر مخصصة</span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={isUploading}
                        onChange={(e) => handleUploadImage(e, "banner")}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Live Preview Container */}
              <div className="pt-4 border-t border-stone-100 space-y-2">
                <span className="font-bold text-xs text-stone-700 block">
                  معاينة مباشرة لشكل البنر كما يظهر للزبون في المنيو:
                </span>
                <div className="p-2 sm:p-4 bg-stone-100 rounded-3xl border border-stone-200">
                  <PromoDishBanner
                    banner={settings.promoBanner}
                    menuItems={menuItems}
                    currency={settings.currency}
                    onSelectDish={() => {}}
                  />
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-4 border-t border-stone-100 flex flex-wrap items-center justify-between gap-3">
                {bannerSavedSuccess ? (
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-xs font-bold animate-fade-in shadow-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>تم حفظ وتطبيق البنر الإعلاني فوراً بنجاح! ✓</span>
                  </div>
                ) : (
                  <span className="text-[11px] text-stone-400 font-medium">
                    يتم تطبيق التعديلات فوراً على المنيو بمجرد الضغط على زر الحفظ
                  </span>
                )}

                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => handleSaveSettings()}
                  className="px-6 py-3 bg-[#780000] hover:bg-[#600000] disabled:bg-stone-400 text-white rounded-2xl text-xs font-bold shadow-md hover:shadow-lg transition flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {isSavingSettings ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>جاري الحفظ الفوري...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>حفظ وتطبيق إعدادات البنر الإعلاني</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DISTINCTION BADGES / CUSTOM TAGS */}
        {activeTab === "tags" && settings && (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-stone-900">
                    إدارة شارات التمييز على الأطباق
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    أضف شاراتك الخاصة (مثل: توصية الشيف، طبق اليوم، خالي من الجلوتين، دايت) لتمييز الأطباق وجذب الزبائن
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsNewTag(true);
                  setEditingTag({
                    id: `tag-${Date.now()}`,
                    label: "",
                    emoji: "✨",
                    color: "amber",
                  });
                }}
                className="px-4 py-2.5 bg-[#780000] hover:bg-[#600000] text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>إضافة شارة تمييز جديدة</span>
              </button>
            </div>

            {/* Badges Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(settings.customTags || []).map((tag) => {
                const taggedCount = menuItems.filter((i) => i.tags?.includes(tag.id)).length;
                const colorConfig: Record<string, { bg: string; text: string; border: string }> = {
                  amber: { bg: "bg-amber-100", text: "text-amber-900", border: "border-amber-300" },
                  red: { bg: "bg-red-100", text: "text-red-900", border: "border-red-300" },
                  emerald: { bg: "bg-emerald-100", text: "text-emerald-900", border: "border-emerald-300" },
                  purple: { bg: "bg-purple-100", text: "text-purple-900", border: "border-purple-300" },
                  blue: { bg: "bg-blue-100", text: "text-blue-900", border: "border-blue-300" },
                  rose: { bg: "bg-rose-100", text: "text-rose-900", border: "border-rose-300" },
                };
                const colorStyle = colorConfig[tag.color || "amber"] || colorConfig.amber;

                return (
                  <div
                    key={tag.id}
                    className="bg-white rounded-2xl p-5 border border-stone-200/90 shadow-2xs flex flex-col justify-between gap-4 hover:border-stone-300 transition"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-3xl p-2 bg-stone-50 rounded-2xl border border-stone-100">
                          {tag.emoji || "🏷️"}
                        </span>
                        <div>
                          <h3 className="font-black text-sm text-stone-900">{tag.label}</h3>
                          <span
                            className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-black border ${colorStyle.bg} ${colorStyle.text} ${colorStyle.border}`}
                          >
                            معاينة الشارة
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsNewTag(false);
                            setEditingTag({ ...tag });
                          }}
                          className="p-1.5 text-stone-400 hover:text-stone-800 hover:bg-stone-100 rounded-lg transition"
                          title="تعديل الشارة"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTag(tag.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="حذف الشارة"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500 font-medium">
                      <span>الأطباق الحاملة للشارة:</span>
                      <span className="font-black text-stone-900 px-2 py-0.5 bg-stone-100 rounded-lg">
                        {taggedCount} طبق
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB: OFFERS & DISCOUNTS MANAGEMENT (العروض والخصومات والكوبونات) */}
        {activeTab === "offers" && settings && (
          <div className="space-y-6">
            {/* Top Header & Summary Card */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Percent className="w-6 h-6 stroke-[2.2]" />
                </div>
                <div>
                  <h2 className="text-base font-black text-stone-900">
                    إدارة العروض والخصومات والكوبونات 🏷️
                  </h2>
                  <p className="text-xs text-stone-500 font-medium">
                    تحكم شامل في أكواد الخصم الترويجية، الأطباق المخفضة، وشريط الإعلانات الترويجي العلوي
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenAddCoupon}
                  className="px-4 py-2.5 bg-[#780000] hover:bg-[#600000] text-white rounded-2xl text-xs font-bold flex items-center gap-2 shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>إضافة كود خصم جديد</span>
                </button>
              </div>
            </div>

            {/* Quick KPI Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-stone-400 block mb-0.5">
                    كوبونات الخصم المتاحة
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-stone-900">
                      {coupons.filter((c) => c.isActive).length}
                    </span>
                    <span className="text-xs text-stone-400 font-bold">
                      من أصل {coupons.length} كود
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black text-sm">
                  🎟️
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-stone-400 block mb-0.5">
                    أطباق بعروض وتخفيضات خاصة
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-stone-900">
                      {menuItems.filter((i) => i.originalPrice && i.originalPrice > i.basePrice).length}
                    </span>
                    <span className="text-xs text-stone-400 font-bold">
                      طبق في المنيو
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-black text-sm">
                  🔥
                </div>
              </div>

              <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-stone-400 block mb-0.5">
                    شريط العروض العلوي بالموقع
                  </span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={`inline-block w-2.5 h-2.5 rounded-full ${
                        settings.bannerActive ? "bg-emerald-500 animate-pulse" : "bg-stone-300"
                      }`}
                    />
                    <span className="text-xs font-black text-stone-800">
                      {settings.bannerActive ? "نشط ويظهر للزبائن" : "معطل حالياً"}
                    </span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-black text-sm">
                  📢
                </div>
              </div>
            </div>

            {/* SECTION 1: PROMO COUPONS */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Percent className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-stone-900">
                      أكواد وكوبونات الخصم الترويجية
                    </h3>
                    <p className="text-[11px] text-stone-400 font-medium">
                      يمكن للزبون إدخال هذه الأكواد في سلة المشتريات للحصول على الخصم فوراً
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddCoupon}
                  className="px-3.5 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة كوبون</span>
                </button>
              </div>

              {coupons.length === 0 ? (
                <div className="text-center py-10 bg-stone-50 rounded-2xl border border-dashed border-stone-200 p-6">
                  <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 mx-auto flex items-center justify-center text-xl mb-2">
                    🏷️
                  </div>
                  <h4 className="font-bold text-sm text-stone-800">لا توجد أكواد خصم حالياً</h4>
                  <p className="text-xs text-stone-400 mt-1 max-w-sm mx-auto">
                    أنشئ أول كود خصم لزبائنك (مثل كود ترحيبي أو خصم نهاية الأسبوع) وشجعهم على الطلب!
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenAddCoupon}
                    className="mt-4 px-4 py-2 bg-[#780000] text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#600000] transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إنشاء كود خصم الآن</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {coupons.map((coupon) => {
                    const isCopied = copiedCode === coupon.code;
                    return (
                      <div
                        key={coupon.code}
                        className={`p-4 rounded-2xl border transition-all ${
                          coupon.isActive
                            ? "bg-stone-50/70 border-stone-200 hover:border-amber-400 shadow-2xs"
                            : "bg-stone-100/60 border-stone-200/60 opacity-60"
                        }`}
                      >
                        {/* Header: Code & Active Toggle */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-sm tracking-wider px-2.5 py-1 bg-white border border-stone-300 text-stone-900 rounded-lg shadow-2xs">
                              {coupon.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyCode(coupon.code)}
                              className="p-1.5 text-stone-400 hover:text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-100 transition"
                              title="نسخ الكود"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleToggleCouponActive(coupon)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 transition cursor-pointer ${
                              coupon.isActive
                                ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                                : "bg-stone-200 text-stone-600 hover:bg-stone-300"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                coupon.isActive ? "bg-emerald-600" : "bg-stone-400"
                              }`}
                            />
                            <span>{coupon.isActive ? "مفعل للطلب" : "معطل"}</span>
                          </button>
                        </div>

                        {/* Discount Value Pill */}
                        <div className="mb-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-black bg-amber-100 text-amber-900">
                            <span>خصم:</span>
                            <span>
                              {coupon.type === "percent"
                                ? `${coupon.value}% من قيمة الطلب`
                                : `${coupon.value.toLocaleString()} ${settings.currency || "د.ع"} خصم ثابت`}
                            </span>
                          </span>
                        </div>

                        {/* Description */}
                        {coupon.description && (
                          <p className="text-xs text-stone-600 font-medium line-clamp-2 mb-3">
                            {coupon.description}
                          </p>
                        )}

                        {/* Min Order & Actions */}
                        <div className="pt-3 border-t border-stone-200/70 flex items-center justify-between text-xs">
                          <span className="text-[11px] text-stone-500 font-bold">
                            {coupon.minOrderValue && coupon.minOrderValue > 0
                              ? `الحد الأدنى: ${coupon.minOrderValue.toLocaleString()} ${settings.currency || "د.ع"}`
                              : "بدون حد أدنى"}
                          </span>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCoupon(coupon)}
                              className="p-1.5 text-stone-500 hover:text-[#780000] hover:bg-white rounded-lg transition"
                              title="تعديل الكوبون"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCoupon(coupon.code)}
                              className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                              title="حذف الكوبون"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* SECTION 2: DISCOUNTED DISHES (الأطباق المخفضة) */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                    <Tag className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-stone-900">
                      الأطباق في العرض الخاص (سعر مخفض)
                    </h3>
                    <p className="text-[11px] text-stone-400 font-medium">
                      تظهر هذه الأطباق للزبائن مع السعر الأصلي مشطوباً ونسبة التوفير المحفزة للشراء
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("menu")}
                  className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  <span>إدارة قائمة المنيو كاملة</span>
                </button>
              </div>

              {(() => {
                const discountedItems = menuItems.filter(
                  (i) => i.originalPrice && i.originalPrice > i.basePrice
                );

                if (discountedItems.length === 0) {
                  return (
                    <div className="text-center py-8 bg-stone-50 rounded-2xl border border-dashed border-stone-200 p-6">
                      <div className="w-10 h-10 rounded-full bg-stone-100 text-stone-400 mx-auto flex items-center justify-center text-lg mb-2">
                        🍽️
                      </div>
                      <h4 className="font-bold text-sm text-stone-800">لا توجد أطباق مخفضة حالياً</h4>
                      <p className="text-xs text-stone-400 mt-1 max-w-md mx-auto">
                        لتخفيض أي طبق وإظهار السعر القديم مشطوباً عليه: اذهب إلى قائمة الأطباق، اضغط تعديل على الطبق، وحدد &quot;السعر قبل الخصم&quot;.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {discountedItems.map((item) => {
                      const discountPercent = Math.round(
                        (((item.originalPrice || 0) - item.basePrice) / (item.originalPrice || 1)) * 100
                      );
                      const savings = (item.originalPrice || 0) - item.basePrice;

                      return (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-2xl border border-stone-200 bg-stone-50/60 hover:bg-white transition flex items-center justify-between gap-3 shadow-2xs"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-stone-200">
                              <FoodImage
                                src={item.imageUrl}
                                alt={item.nameAr}
                                iconClassName="w-6 h-6 text-stone-400"
                                className="w-full h-full object-cover"
                              />
                            </div>

                            <div className="min-w-0">
                              <h4 className="font-bold text-xs text-stone-900 truncate">
                                {item.nameAr}
                              </h4>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="font-black text-sm text-[#780000]">
                                  {item.basePrice.toLocaleString()} {settings.currency}
                                </span>
                                <span className="line-through text-xs font-bold text-stone-400">
                                  {item.originalPrice?.toLocaleString()} {settings.currency}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-1">
                                <span className="px-1.5 py-0.5 bg-rose-600 text-white rounded text-[10px] font-black">
                                  خصم {discountPercent}% 🔥
                                </span>
                                <span className="text-[10px] text-emerald-700 font-bold">
                                  توفير {savings.toLocaleString()} {settings.currency}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setIsNewItem(false);
                                setEditingItem(item);
                              }}
                              className="px-2.5 py-1.5 bg-white hover:bg-stone-100 border border-stone-200 text-stone-800 rounded-xl text-xs font-bold transition flex items-center gap-1"
                              title="تعديل الطبق وسعره"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>تعديل</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (confirm(`هل تريد إلغاء الخصم عن طبق "${item.nameAr}"؟`)) {
                                  try {
                                    const updated = { ...item, originalPrice: undefined };
                                    const res = await fetch(`/api/menu/${item.id}`, {
                                      method: "PUT",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify(updated),
                                    });
                                    if (res.ok) {
                                      setMenuItems((prev) =>
                                        prev.map((m) => (m.id === item.id ? updated : m))
                                      );
                                    }
                                  } catch (err) {
                                    console.error(err);
                                  }
                                }
                              }}
                              className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                              title="إلغاء الخصم فوراً"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* SECTION 3: TOP ANNOUNCEMENT BANNER (شريط العروض والخصومات العلوي بالموقع) */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 stroke-[2.2]" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-stone-900">
                      شريط الإعلانات والعروض الترويجي العلوي
                    </h3>
                    <p className="text-[11px] text-stone-400 font-medium">
                      يظهر كشريط بارز في أعلى صفحة الموقع الرئيسية لجميع الزبائن للإعلان عن كود خصم أو عرض اليوم
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 transition ${
                      settings.bannerActive && settings.bannerMessage?.trim()
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-100 text-stone-600"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        settings.bannerActive && settings.bannerMessage?.trim()
                          ? "bg-emerald-600 animate-pulse"
                          : "bg-stone-400"
                      }`}
                    />
                    <span>
                      {settings.bannerActive && settings.bannerMessage?.trim()
                        ? "ظاهر للزبائن في المنيو"
                        : "معطّل ومخفي عن الزبائن"}
                    </span>
                  </span>

                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.bannerActive)}
                      onChange={async (e) => {
                        const newActive = e.target.checked;
                        const updated = { ...settings, bannerActive: newActive };
                        setSettings(updated);
                        await handleSaveSettings(undefined, updated);
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#780000]"></div>
                  </label>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="font-bold text-xs text-stone-800 block">
                    نص الإعلان الترويجي:
                  </label>
                  {settings.bannerMessage ? (
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, bannerMessage: "" })}
                      className="text-[11px] text-stone-400 hover:text-stone-700 font-bold"
                    >
                      تفريغ الحقل ✕
                    </button>
                  ) : null}
                </div>
                <input
                  type="text"
                  value={settings.bannerMessage || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, bannerMessage: e.target.value })
                  }
                  placeholder="مثال: 🔥 خصم 20% على جميع وجبات العشاء باستخدام كود RAHEEB20 | توصيل مجاني للطلبات فوق 25,000 د.ع"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000] transition"
                />
              </div>

              {/* Live Preview */}
              <div className="pt-2">
                <span className="text-[11px] font-bold text-stone-500 block mb-1">
                  معاينة مباشرة لشكل الشريط في أعلى صفحة الزبون:
                </span>
                <div
                  className={`py-2 px-4 rounded-xl text-xs font-black text-center transition ${
                    settings.bannerActive && settings.bannerMessage?.trim()
                      ? "bg-[#780000] text-amber-200 shadow-sm"
                      : "bg-stone-100 text-stone-400 border border-dashed border-stone-200"
                  }`}
                >
                  {settings.bannerActive && settings.bannerMessage?.trim()
                    ? settings.bannerMessage
                    : "الشريط معطل حالياً ولن يظهر للزبائن"}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100">
                <div>
                  {(settings.bannerMessage || settings.bannerActive) ? (
                    <button
                      type="button"
                      disabled={isSavingSettings}
                      onClick={async () => {
                        if (confirm("هل تريد حذف نص الإعلان الترويجي وإيقاف ظهوره للزبائن فوراً؟")) {
                          const updated = {
                            ...settings,
                            bannerMessage: "",
                            bannerActive: false,
                          };
                          setSettings(updated);
                          await handleSaveSettings(undefined, updated);
                        }
                      }}
                      className="px-4 py-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف وإيقاف الإعلان فوراً</span>
                    </button>
                  ) : (
                    <span className="text-[11px] text-stone-400 font-medium">
                      لا يوجد إعلان معروض للزبائن حالياً
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSavingSettings}
                  onClick={() => handleSaveSettings()}
                  className="px-5 py-2.5 bg-[#780000] hover:bg-[#600000] disabled:bg-stone-400 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
                >
                  {isSavingSettings ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>حفظ وتطبيق التعديلات</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: STAFF & USERS MANAGEMENT (إدارة الحسابات والموظفين) */}
        {activeTab === "staff" && currentUser?.role === "owner" && (
          <StaffManagementTab
            currentUser={currentUser}
            staffUsers={staffUsers}
            onRefreshStaff={fetchStaffUsers}
            brandColor={brandColor}
            masterRecoveryPin={settings?.masterRecoveryPin || "998877"}
            onSaveMasterPin={async (pin) => {
              if (settings) {
                await handleSaveSettings(undefined, {
                  ...settings,
                  masterRecoveryPin: pin,
                });
              }
            }}
          />
        )}
      </main>
    </div>

      {/* COMPREHENSIVE ITEM EDIT / ADD MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl max-h-[92vh] flex flex-col border border-stone-200 overflow-hidden">
            {/* Header */}
            <div className="flex justify-between items-center px-6 py-4 border-b border-stone-100 bg-linear-to-r from-stone-50 via-white to-stone-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#780000]/10 text-[#780000] flex items-center justify-center">
                  <ChefHat className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-stone-900">
                    {isNewItem ? "إضافة طبق جديد للمنيو 🍽️" : `تعديل طبق: ${editingItem.nameAr || "طبق بدون اسم"}`}
                  </h3>
                  <p className="text-[11px] text-stone-500 font-medium">
                    حدد اسم الطبق، القسم، السعر، الأحجام والإضافات الخاصة به
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-400 hover:text-stone-700 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Form Content */}
            <div className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-5 text-xs">
              
              {/* SECTION 1: الأساسيات */}
              <div className="bg-stone-50/80 border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-stone-200/60 text-stone-900 font-black text-xs">
                  <UtensilsCrossed className="w-4 h-4 text-[#780000]" />
                  <span>البيانات الأساسية للطبق</span>
                </div>

                {/* Dish Name */}
                <div>
                  <label className="font-bold text-stone-800 block mb-1.5">
                    اسم الطبق <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={editingItem.nameAr}
                    onChange={(e) => setEditingItem({ ...editingItem, nameAr: e.target.value })}
                    placeholder="مثال: مشويات مشكل رهيب فاخر"
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl font-bold text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#780000]/20 focus:border-[#780000] placeholder:text-stone-400 shadow-2xs transition"
                  />
                </div>

                {/* Category, Subcategory, Sort Order & Availability */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="font-bold text-stone-800 block mb-1.5">قسم الطبق في المنيو:</label>
                    <select
                      value={editingItem.categoryId}
                      onChange={(e) => {
                        const newCatId = e.target.value;
                        const newCat = categories.find((c) => c.id === newCatId);
                        setEditingItem({
                          ...editingItem,
                          categoryId: newCatId,
                          subcategory: newCat?.subcategories && newCat.subcategories.length > 0 ? editingItem.subcategory : undefined,
                        });
                      }}
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#780000]/20 focus:border-[#780000] shadow-2xs transition"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nameAr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-stone-800 block mb-1.5">
                      التصنيف الفرعي للطبق:
                    </label>
                    {(() => {
                      const curCat = categories.find((c) => c.id === editingItem.categoryId);
                      const hasSubs = curCat?.subcategories && curCat.subcategories.length > 0;
                      if (!hasSubs) {
                        return (
                          <div className="px-3.5 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-stone-400 font-bold text-xs">
                            عام (لا توجد فئات فرعية)
                          </div>
                        );
                      }
                      return (
                        <select
                          value={editingItem.subcategory || ""}
                          onChange={(e) =>
                            setEditingItem({
                              ...editingItem,
                              subcategory: e.target.value || undefined,
                            })
                          }
                          className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#780000]/20 focus:border-[#780000] shadow-2xs transition"
                        >
                          <option value="">عام (بدون تصنيف فرعي)</option>
                          {curCat.subcategories!.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="font-bold text-stone-800 block mb-1.5">
                      ترتيب الظهور (الرقم):
                    </label>
                    <NumericInput
                      min={1}
                      value={editingItem.sortOrder ?? 1}
                      onChangeValue={(val) =>
                        setEditingItem({
                          ...editingItem,
                          sortOrder: Math.max(1, val || 1),
                        })
                      }
                      placeholder="1"
                      className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#780000]/20 focus:border-[#780000] shadow-2xs transition"
                    />
                    <span className="text-[10px] text-stone-400 mt-1 block">
                      الرقم 1 يظهر أولاً بالمنيو
                    </span>
                  </div>

                  <div>
                    <label className="font-bold text-stone-800 block mb-1.5">حالة التوفر للطلب:</label>
                    <div className="grid grid-cols-2 gap-2 bg-stone-200/60 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setEditingItem({ ...editingItem, isAvailable: true })}
                        className={`py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                          editingItem.isAvailable
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>متوفر للطلب</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingItem({ ...editingItem, isAvailable: false })}
                        className={`py-1.5 rounded-lg font-bold text-xs flex items-center justify-center gap-1.5 transition ${
                          !editingItem.isAvailable
                            ? "bg-red-600 text-white shadow-xs"
                            : "text-stone-600 hover:text-stone-900"
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>نفد مؤقتاً</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Dish Description */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-bold text-stone-800 block">وصف ومكونات الطبق:</label>
                    <span className="text-[10px] text-stone-400 font-normal">اختياري</span>
                  </div>
                  <textarea
                    value={editingItem.descriptionAr}
                    onChange={(e) =>
                      setEditingItem({ ...editingItem, descriptionAr: e.target.value })
                    }
                    rows={2}
                    placeholder="اكتب نبذة شهية عن مكونات الطبق وطريقة تحضيره ومحتوياته..."
                    className="w-full px-3.5 py-2.5 bg-white border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#780000]/20 focus:border-[#780000] placeholder:text-stone-400 shadow-2xs transition leading-relaxed"
                  />
                </div>
              </div>

              {/* SECTION 2: التسعير والصورة والوسوم */}
              <div className="bg-stone-50/80 border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-stone-200/60 text-stone-900 font-black text-xs">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  <span>السعر والصورة الترويجية</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Current Selling Price */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-stone-800 block">سعر البيع الحالي <span className="text-red-500">*</span>:</label>
                      {editingItem.variants && editingItem.variants.length > 0 && (
                        <span className="text-[10px] text-amber-700 bg-amber-100/80 px-2 py-0.5 rounded-md font-bold">
                          مرتبط بأول حجم
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <NumericInput
                        min={0}
                        value={editingItem.basePrice}
                        onChangeValue={(newPrice) => {
                          let updatedVariants = editingItem.variants;
                          if (updatedVariants && updatedVariants.length > 0) {
                            updatedVariants = [...updatedVariants];
                            updatedVariants[0] = { ...updatedVariants[0], price: newPrice };
                          }
                          setEditingItem({
                            ...editingItem,
                            basePrice: newPrice,
                            variants: updatedVariants,
                          });
                        }}
                        className="w-full pl-12 pr-3.5 py-2.5 bg-white border border-stone-300 rounded-xl font-black text-base text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#780000]/20 focus:border-[#780000] shadow-2xs transition"
                      />
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 font-bold text-xs pointer-events-none">
                        {settings?.currency || "د.ع"}
                      </span>
                    </div>
                  </div>

                  {/* Original Price before discount */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="font-bold text-stone-800 block">السعر قبل الخصم (اختياري للعروض):</label>
                      {editingItem.originalPrice && editingItem.originalPrice > editingItem.basePrice && (
                        <button
                          type="button"
                          onClick={() => setEditingItem({ ...editingItem, originalPrice: undefined })}
                          className="text-[10px] text-red-600 hover:text-red-800 font-bold underline"
                        >
                          إلغاء الخصم ✕
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <NumericInput
                        min={0}
                        value={editingItem.originalPrice || ""}
                        onChangeValue={(val) => {
                          setEditingItem({
                            ...editingItem,
                            originalPrice: val > 0 ? val : undefined,
                          });
                        }}
                        placeholder="اتركه فارغاً إذا لم يكن عليه عرض"
                        className="w-full pl-12 pr-3.5 py-2.5 bg-white border border-stone-300 rounded-xl font-bold text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 shadow-2xs transition placeholder:text-stone-400 placeholder:text-xs"
                      />
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-500 font-bold text-xs pointer-events-none">
                        {settings?.currency || "د.ع"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Discount calculation preview if originalPrice is higher than basePrice */}
                {editingItem.originalPrice && editingItem.originalPrice > editingItem.basePrice && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-emerald-600 text-white font-black rounded-md text-[11px]">
                        خصم {Math.round(((editingItem.originalPrice - editingItem.basePrice) / editingItem.originalPrice) * 100)}% 🔥
                      </span>
                      <span className="font-bold text-emerald-900">
                        الزبون سيوفر {(editingItem.originalPrice - editingItem.basePrice).toLocaleString()} {settings?.currency || "د.ع"}!
                      </span>
                    </div>
                    <span className="text-[11px] text-emerald-700 font-medium">
                      سيظهر السعر القديم مشطوباً تلقائياً
                    </span>
                  </div>
                )}

                  {/* Image Upload */}
                  <div>
                    <label className="font-bold text-stone-800 block mb-1.5">صورة الطبق:</label>
                    <div className="flex items-center gap-3">
                      {editingItem.imageUrl ? (
                        <div className="relative group shrink-0">
                          <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white ring-1 ring-stone-200 shadow-xs">
                            <FoodImage
                              src={editingItem.imageUrl}
                              alt="Preview"
                              iconClassName="w-6 h-6 text-stone-300"
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingItem((prev) => prev ? { ...prev, imageUrl: "" } : prev)}
                            className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px] shadow-xs hover:bg-red-700 transition"
                            title="حذف الصورة"
                          >
                            ✕
                          </button>
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-stone-100 border-2 border-dashed border-stone-300 flex flex-col items-center justify-center text-stone-400 shrink-0">
                          <ImageIcon className="w-6 h-6 stroke-[1.8]" />
                        </div>
                      )}

                      <div className="flex-1 space-y-1">
                        <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 bg-[#780000] hover:bg-[#600000] text-white rounded-xl text-xs font-bold transition shadow-xs">
                          {isUploading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <UploadCloud className="w-4 h-4" />
                          )}
                          <span>
                            {isUploading
                              ? "جاري معالجة ورفع الصورة..."
                              : editingItem.imageUrl
                              ? "تغيير صورة الطبق 📷"
                              : "رفع صورة من جهازك ☁️"}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={isUploading}
                            onChange={(e) => handleUploadImage(e, "item")}
                            className="hidden"
                          />
                        </label>
                        <p className="text-[10px] text-stone-400 font-medium">
                          يدعم صور JPG و PNG و WebP بجودة عالية ويتم ضغطها تلقائياً
                        </p>
                      </div>
                    </div>

                    {/* Direct image URL input field */}
                    <div className="mt-2.5 flex items-center gap-2">
                      <input
                        type="url"
                        placeholder="أو الصق رابط صورة مباشر هنا (URL أو من كوكل)..."
                        value={editingItem.imageUrl || ""}
                        onChange={(e) => {
                          const cleaned = cleanImageUrl(e.target.value);
                          setEditingItem((prev) =>
                            prev ? { ...prev, imageUrl: cleaned } : prev
                          );
                        }}
                        className="flex-1 px-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#780000] text-stone-700 font-mono text-left"
                        dir="ltr"
                      />
                      {editingItem.imageUrl && !isNewItem && (
                        <button
                          type="button"
                          onClick={async () => {
                            if (!editingItem?.id) return;
                            const finalUrl = cleanImageUrl(editingItem.imageUrl);
                            setMenuItems((prev) =>
                              prev.map((i) =>
                                i.id === editingItem.id ? { ...i, imageUrl: finalUrl } : i
                              )
                            );
                            await fetch(`/api/menu/${editingItem.id}`, {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ imageUrl: finalUrl }),
                            });
                            flashMessage("تم حفظ وتثبيت رابط الصورة بنجاح! ✓");
                          }}
                          className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold whitespace-nowrap transition shadow-xs cursor-pointer"
                        >
                          تثبيت وحفظ الرابط ✓
                        </button>
                      )}
                    </div>
                  </div>

                {/* Tags */}
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <label className="font-bold text-stone-800 block">شارات التميز على الطبق:</label>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingItem(null);
                        setActiveTab("tags");
                      }}
                      className="text-[11px] text-[#780000] hover:text-[#500000] font-bold flex items-center gap-1 transition"
                    >
                      <Tag className="w-3 h-3" />
                      <span>إدارة وتعديل الشارات ⚙️</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(settings?.customTags && settings.customTags.length > 0
                      ? settings.customTags
                      : [
                          { id: "popular", label: "الأكثر طلباً", emoji: "🔥" },
                          { id: "spicy", label: "حار", emoji: "🌶️" },
                          { id: "vegetarian", label: "نباتي", emoji: "🥗" },
                          { id: "new", label: "جديد", emoji: "✨" },
                        ]
                    ).map((tag) => {
                      const isChecked = editingItem.tags?.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => {
                            const updated = isChecked
                              ? editingItem.tags.filter((t) => t !== tag.id)
                              : [...editingItem.tags, tag.id];
                            setEditingItem({ ...editingItem, tags: updated });
                          }}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition flex items-center gap-1.5 ${
                            isChecked
                              ? "bg-stone-900 text-white border-stone-900 shadow-xs"
                              : "bg-white text-stone-700 border-stone-200 hover:border-stone-300 hover:bg-stone-50"
                          }`}
                        >
                          <span>{tag.emoji}</span>
                          <span>{tag.label}</span>
                          {isChecked && <Check className="w-3 h-3 text-emerald-400 stroke-[3]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* SECTION 3: الأحجام المتعددة */}
              <div className="bg-stone-50/80 border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200/60">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-600" />
                    <div>
                      <span className="font-black text-stone-900 text-xs">الأحجام المتعددة</span>
                      <span className="text-[10px] text-stone-400 font-normal mr-2">
                        (اختياري - مثل: نصف كيلو، كيلو، نفر، عائلي)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newVar: ItemVariant = {
                        id: `var-${Date.now()}`,
                        nameAr: "حجم جديد",
                        nameEn: "حجم جديد",
                        price: editingItem.basePrice,
                      };
                      setEditingItem({
                        ...editingItem,
                        variants: [...(editingItem.variants || []), newVar],
                      });
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة حجم</span>
                  </button>
                </div>

                {editingItem.variants && editingItem.variants.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    {editingItem.variants.map((v, vIdx) => (
                      <div
                        key={v.id}
                        className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-stone-200 shadow-2xs"
                      >
                        <div className="w-6 h-6 rounded-full bg-stone-100 text-stone-600 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {vIdx + 1}
                        </div>
                        <input
                          type="text"
                          value={v.nameAr}
                          onChange={(e) => {
                            const copy = [...(editingItem.variants || [])];
                            copy[vIdx].nameAr = e.target.value;
                            copy[vIdx].nameEn = e.target.value;
                            setEditingItem({ ...editingItem, variants: copy });
                          }}
                          placeholder="اسم الحجم (مثال: نصف كيلو، كبير، عائلي)"
                          className="flex-1 px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                        />
                        <div className="relative w-28 shrink-0">
                          <NumericInput
                            min={0}
                            value={v.price}
                            onChangeValue={(newPrice) => {
                              const copy = [...(editingItem.variants || [])];
                              copy[vIdx].price = newPrice;
                              setEditingItem({
                                ...editingItem,
                                variants: copy,
                                basePrice: vIdx === 0 ? newPrice : editingItem.basePrice,
                              });
                            }}
                            placeholder="السعر"
                            className="w-full pl-8 pr-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-black text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                          />
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 font-bold pointer-events-none">
                            {settings?.currency || "د.ع"}
                          </span>
                        </div>
                        {vIdx === 0 && (
                          <span className="text-[10px] bg-amber-50 text-amber-700 font-bold px-2 py-1 rounded-md shrink-0">
                            الأساسي
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const copy = editingItem.variants?.filter((_, i) => i !== vIdx);
                            setEditingItem({ ...editingItem, variants: copy });
                          }}
                          className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition shrink-0"
                          title="حذف الحجم"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-500 bg-white/70 border border-dashed border-stone-200 rounded-xl p-3 text-center">
                    لا توجد أحجام مخصصة، سيتم اعتماد السعر الأساسي للطبق
                  </p>
                )}
              </div>

              {/* SECTION 4: مجموعات الإضافات والخيارات */}
              <div className="bg-stone-50/80 border border-stone-200/90 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-stone-200/60">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    <div>
                      <span className="font-black text-stone-900 text-xs">مجموعات الخيارات والإضافات</span>
                      <span className="text-[10px] text-stone-400 font-normal mr-2">
                        (مثل: نوع الصوص، إكسترا جبن، مقبلات)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const newGroup: OptionGroup = {
                        id: `grp-${Date.now()}`,
                        nameAr: "مجموعة خيارات جديدة",
                        nameEn: "مجموعة خيارات جديدة",
                        required: false,
                        options: [
                          { id: `opt-${Date.now()}-1`, nameAr: "خيار 1", nameEn: "خيار 1", price: 0 },
                        ],
                      };
                      setEditingItem({
                        ...editingItem,
                        optionGroups: [...(editingItem.optionGroups || []), newGroup],
                      });
                    }}
                    className="px-3 py-1.5 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold transition flex items-center gap-1 shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة مجموعة إضافات</span>
                  </button>
                </div>

                {editingItem.optionGroups && editingItem.optionGroups.length > 0 ? (
                  <div className="space-y-3 pt-1">
                    {editingItem.optionGroups.map((group, gIdx) => (
                      <div
                        key={group.id}
                        className="bg-white p-3.5 sm:p-4 rounded-xl border border-stone-200 shadow-2xs space-y-3"
                      >
                        {/* Group Header */}
                        <div className="flex items-center gap-2 pb-2 border-b border-stone-100">
                          <input
                            type="text"
                            value={group.nameAr}
                            onChange={(e) => {
                              const copy = [...(editingItem.optionGroups || [])];
                              copy[gIdx].nameAr = e.target.value;
                              copy[gIdx].nameEn = e.target.value;
                              setEditingItem({ ...editingItem, optionGroups: copy });
                            }}
                            placeholder="اسم المجموعة (مثال: اختر الصلصة، إضافات الجبن)"
                            className="flex-1 px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg font-bold text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                          />
                          <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-stone-100 rounded-lg text-xs font-bold text-stone-700 cursor-pointer hover:bg-stone-200 transition shrink-0">
                            <input
                              type="checkbox"
                              checked={group.required}
                              onChange={(e) => {
                                const copy = [...(editingItem.optionGroups || [])];
                                copy[gIdx].required = e.target.checked;
                                setEditingItem({ ...editingItem, optionGroups: copy });
                              }}
                              className="rounded border-stone-300 text-[#780000] focus:ring-[#780000]"
                            />
                            <span>اختيار إلزامي</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              const copy = editingItem.optionGroups?.filter((_, i) => i !== gIdx);
                              setEditingItem({ ...editingItem, optionGroups: copy });
                            }}
                            className="p-1.5 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition shrink-0"
                            title="حذف المجموعة"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Options Inside Group */}
                        <div className="space-y-2 pr-2 border-r-2 border-stone-200">
                          {group.options.map((opt, oIdx) => (
                            <div key={opt.id} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={opt.nameAr}
                                onChange={(e) => {
                                  const copy = [...(editingItem.optionGroups || [])];
                                  copy[gIdx].options[oIdx].nameAr = e.target.value;
                                  copy[gIdx].options[oIdx].nameEn = e.target.value;
                                  setEditingItem({ ...editingItem, optionGroups: copy });
                                }}
                                placeholder="اسم الإضافة (مثال: جبن شيدر، صوص ثومية)"
                                className="flex-1 px-3 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-medium text-stone-800 focus:outline-none focus:bg-white focus:border-[#780000]"
                              />
                              <div className="relative w-28 shrink-0">
                                <NumericInput
                                  min={0}
                                  value={opt.price}
                                  onChangeValue={(newPrice) => {
                                    const copy = [...(editingItem.optionGroups || [])];
                                    copy[gIdx].options[oIdx].price = newPrice;
                                    setEditingItem({ ...editingItem, optionGroups: copy });
                                  }}
                                  placeholder="0 = مجاني"
                                  className="w-full pl-8 pr-2.5 py-1.5 bg-stone-50 border border-stone-200 rounded-lg text-xs font-bold text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                                />
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-stone-400 font-bold pointer-events-none">
                                  {settings?.currency || "د.ع"}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  const copy = [...(editingItem.optionGroups || [])];
                                  copy[gIdx].options = copy[gIdx].options.filter((_, i) => i !== oIdx);
                                  setEditingItem({ ...editingItem, optionGroups: copy });
                                }}
                                className="p-1 text-stone-400 hover:text-red-500 rounded transition shrink-0"
                                title="إزالة الخيار"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}

                          <button
                            type="button"
                            onClick={() => {
                              const copy = [...(editingItem.optionGroups || [])];
                              copy[gIdx].options.push({
                                id: `opt-${Date.now()}-${Math.random()}`,
                                nameAr: "إضافة جديدة",
                                nameEn: "إضافة جديدة",
                                price: 0,
                              });
                              setEditingItem({ ...editingItem, optionGroups: copy });
                            }}
                            className="text-[11px] text-[#780000] hover:text-[#500000] font-bold flex items-center gap-1 pt-1 transition"
                          >
                            <Plus className="w-3 h-3 stroke-[2.5]" />
                            <span>إضافة خيار آخر في هذه المجموعة</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-500 bg-white/70 border border-dashed border-stone-200 rounded-xl p-3 text-center">
                    لا توجد إضافات مخصصة لهذا الطبق
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-white border-t border-stone-100 flex items-center justify-between gap-3 shadow-inner">
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition"
              >
                إلغاء التعديل
              </button>
              <button
                type="button"
                onClick={handleSaveMenuItem}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-[#780000] hover:bg-[#600000] text-white shadow-md hover:shadow-lg transition flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                <span>حفظ ونشر الطبق في المنيو</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORY EDIT / ADD MODAL */}
      {editingCategory && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4 shadow-2xl border border-stone-200">
            <div className="flex justify-between items-center pb-2 border-b border-stone-100">
              <h3 className="text-sm font-black text-stone-900">
                {isNewCategory ? "إضافة قسم جديد للمنيو" : `تعديل قسم: ${editingCategory.nameAr}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-400 hover:text-stone-700 flex items-center justify-center transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Category Background Image & Live Card Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-stone-800 block">
                    صورة خلفية القسم (تظهر في كارد المنيو الرئيسي):
                  </label>
                  {editingCategory.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setEditingCategory({
                          ...editingCategory,
                          imageUrl: "",
                        })
                      }
                      className="text-[11px] font-bold text-red-600 hover:underline"
                    >
                      إزالة الصورة
                    </button>
                  )}
                </div>

                {/* Live Mini Preview of the Category Card */}
                <div className="relative w-full h-32 rounded-2xl overflow-hidden border border-stone-200 bg-stone-900 shadow-xs">
                  <FoodImage
                    src={editingCategory.imageUrl}
                    alt={editingCategory.nameAr || "معاينة القسم"}
                    className="w-full h-full object-cover"
                    containerClassName="bg-gradient-to-br from-stone-800 to-stone-900"
                    iconClassName="w-10 h-10 text-white/30"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/10" />
                  <div className="absolute inset-x-3 bottom-3 flex items-end justify-between">
                    <span className="text-white font-black text-base drop-shadow-md">
                      {editingCategory.nameAr || "اسم القسم"}
                    </span>
                    <span className="text-[10px] font-bold text-white/90 bg-white/15 backdrop-blur-xs px-2 py-0.5 rounded-full">
                      معاينة الكارد
                    </span>
                  </div>
                </div>

                {/* Upload & URL Controls */}
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer shrink-0 flex items-center gap-1.5 px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition">
                    {isUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <UploadCloud className="w-3.5 h-3.5" />
                    )}
                    <span>{isUploading ? "جاري الرفع..." : "رفع صورة"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isUploading}
                      onChange={(e) => handleUploadImage(e, "category")}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={editingCategory.imageUrl || ""}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        imageUrl: cleanImageUrl(e.target.value),
                      })
                    }
                    placeholder="أو الصق رابط الصورة المباشر..."
                    className="flex-1 min-w-0 px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl font-medium text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                    dir="ltr"
                  />
                </div>
                <p className="text-[10px] text-stone-400">
                  في حال عدم رفع صورة، سيعرض النظام تلقائياً صورة أول طبق داخل هذا القسم كخلفية.
                </p>
              </div>

              <div>
                <label className="font-bold text-stone-800 block mb-1.5">اسم القسم في المنيو:</label>
                <input
                  type="text"
                  value={editingCategory.nameAr}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      nameAr: e.target.value,
                      nameEn: e.target.value,
                    })
                  }
                  placeholder="مثال: مقبلات ساخنة، مشويات، مشروبات"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                />
              </div>

              <div>
                <label className="font-bold text-stone-800 block mb-1.5">ترتيب ظهور القسم:</label>
                <NumericInput
                  min={1}
                  value={editingCategory.sortOrder}
                  onChangeValue={(val) =>
                    setEditingCategory({
                      ...editingCategory,
                      sortOrder: val || 1,
                    })
                  }
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                />
              </div>

              {/* Subcategories Management */}
              <div className="pt-2 border-t border-stone-100 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-stone-800 block">
                    التصنيفات الفرعية لهذا القسم:
                  </label>
                  <span className="text-[10px] text-stone-400">
                    {(editingCategory.subcategories || []).length} تصنيفات
                  </span>
                </div>

                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newSubcategoryInput}
                    onChange={(e) => setNewSubcategoryInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        const val = newSubcategoryInput.trim();
                        if (val) {
                          const current = editingCategory.subcategories || [];
                          if (!current.includes(val)) {
                            setEditingCategory({
                              ...editingCategory,
                              subcategories: [...current, val],
                            });
                          }
                          setNewSubcategoryInput("");
                        }
                      }
                    }}
                    placeholder="اكتب تصنيفاً فرعياً (مثال: شاورما لحم)"
                    className="flex-1 px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = newSubcategoryInput.trim();
                      if (val) {
                        const current = editingCategory.subcategories || [];
                        if (!current.includes(val)) {
                          setEditingCategory({
                            ...editingCategory,
                            subcategories: [...current, val],
                          });
                        }
                        setNewSubcategoryInput("");
                      }
                    }}
                    className="px-3 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة</span>
                  </button>
                </div>

                {/* Subcategories List Chips */}
                {editingCategory.subcategories && editingCategory.subcategories.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {editingCategory.subcategories.map((sub, sIdx) => (
                      <span
                        key={sub}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 text-amber-900 border border-amber-200/60 rounded-lg text-xs font-bold"
                      >
                        <span>{sub}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory({
                              ...editingCategory,
                              subcategories: editingCategory.subcategories!.filter((_, i) => i !== sIdx),
                            });
                          }}
                          className="w-4 h-4 rounded-full hover:bg-amber-200/70 text-amber-800 flex items-center justify-center text-[10px]"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-stone-400">
                    لا توجد تصنيفات فرعية مضافة (اختياري - يمكنك إضافة شاورما دجاج، شاورما لحم.. إلخ).
                  </p>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCategory(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleSaveCategory}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#780000] hover:bg-[#600000] text-white shadow-xs transition"
              >
                حفظ القسم
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QR MODAL */}
      {qrModalTable && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-center">
            <div className="flex justify-between items-center pb-2 border-b">
              <span className="text-xs font-bold text-stone-500">بطاقة QR للطاولة</span>
              <button
                onClick={() => setQrModalTable(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                ✕
              </button>
            </div>

            <div className="p-4 border-2 border-stone-200 rounded-2xl bg-[#fdfbf9] space-y-2">
              <h3 className="text-base font-black text-stone-900">{settings?.name}</h3>
              <p className="text-xs font-extrabold" style={{ color: brandColor }}>
                طاولة رقم {qrModalTable.number} ({qrModalTable.section})
              </p>

              {qrDataUrl && (
                <div className="py-2 flex justify-center">
                  <img
                    src={qrDataUrl}
                    alt={`QR Table ${qrModalTable.number}`}
                    className="w-48 h-48 rounded-xl shadow-xs"
                  />
                </div>
              )}

              <p className="text-[11px] font-bold text-stone-500">
                امسح الرمز لطلب الطعام مباشرة من طاولتك 🍽️
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <a
                href={qrDataUrl}
                download={`QR_Table_${qrModalTable.number}.png`}
                className="py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل PNG</span>
              </a>
              <button
                onClick={() => window.print()}
                className="py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM QR MODAL (DELIVERY / TAKEAWAY / GENERAL) */}
      {qrModalCustom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-center">
            <div className="flex justify-between items-center pb-2 border-b">
              <span className="text-xs font-bold text-stone-500">{qrModalCustom.title}</span>
              <button
                onClick={() => setQrModalCustom(null)}
                className="text-stone-400 hover:text-stone-700"
              >
                ✕
              </button>
            </div>

            <div className="p-4 border-2 border-stone-200 rounded-2xl bg-[#fdfbf9] space-y-2">
              <h3 className="text-base font-black text-stone-900">{settings?.name}</h3>
              <p className="text-xs font-extrabold" style={{ color: brandColor }}>
                {qrModalCustom.subtitle}
              </p>

              {qrDataUrl && (
                <div className="py-2 flex justify-center">
                  <img
                    src={qrDataUrl}
                    alt={qrModalCustom.title}
                    className="w-48 h-48 rounded-xl shadow-xs"
                  />
                </div>
              )}

              <p className="text-[11px] font-bold text-stone-500">
                {qrModalCustom.description}
              </p>
              <p className="text-[10px] font-mono text-stone-400 break-all pt-1">
                {qrModalCustom.url}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <a
                href={qrDataUrl}
                download={qrModalCustom.filename}
                className="py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل PNG</span>
              </a>
              <button
                onClick={() => window.print()}
                className="py-2.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM TAG EDIT / ADD MODAL */}
      {editingTag && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl border border-stone-200">
            <div className="flex justify-between items-center pb-2 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#780000]" />
                <h3 className="text-sm font-black text-stone-900">
                  {isNewTag ? "إضافة شارة تمييز جديدة" : `تعديل شارة: ${editingTag.label}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingTag(null)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-400 hover:text-stone-700 flex items-center justify-center transition"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Tag Label */}
              <div>
                <label className="font-bold text-stone-800 block mb-1.5">
                  اسم الشارة بالعربي:
                </label>
                <input
                  type="text"
                  value={editingTag.label}
                  onChange={(e) => setEditingTag({ ...editingTag, label: e.target.value })}
                  placeholder="مثال: توصية الشيف، طبق اليوم، خالي من الجلوتين"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                />
              </div>

              {/* Tag Emoji */}
              <div>
                <label className="font-bold text-stone-800 block mb-1.5">
                  الرمز التعبيري (الإيموجي):
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={editingTag.emoji || ""}
                    onChange={(e) => setEditingTag({ ...editingTag, emoji: e.target.value })}
                    placeholder="اختر إيموجي"
                    className="w-20 px-3 py-2 text-center text-xl bg-stone-50 border border-stone-300 rounded-xl font-bold focus:outline-none focus:bg-white focus:border-[#780000]"
                  />
                  <span className="text-[11px] text-stone-400">اختر من الرموز الشائعة بالأسفل:</span>
                </div>
                <div className="flex flex-wrap gap-1.5 p-2 bg-stone-50 border border-stone-200 rounded-xl">
                  {["🔥", "🌶️", "🥗", "✨", "👨‍🍳", "👑", "⚡", "🧀", "🥩", "🍔", "🍕", "🥑", "🍯", "🏷️"].map(
                    (em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setEditingTag({ ...editingTag, emoji: em })}
                        className={`w-7 h-7 flex items-center justify-center text-sm rounded-lg hover:scale-110 transition ${
                          editingTag.emoji === em ? "bg-stone-900 text-white shadow-xs" : "hover:bg-white"
                        }`}
                      >
                        {em}
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* Tag Color */}
              <div>
                <label className="font-bold text-stone-800 block mb-1.5">
                  لون تمييز الشارة:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "amber", label: "عسلي / ذهبي", bg: "bg-amber-500" },
                    { id: "red", label: "أحمر ناري", bg: "bg-red-600" },
                    { id: "emerald", label: "أخضر نباتي", bg: "bg-emerald-600" },
                    { id: "purple", label: "بنفسجي ملكي", bg: "bg-purple-600" },
                    { id: "blue", label: "أزرق منعش", bg: "bg-blue-600" },
                    { id: "rose", label: "وردي جذاب", bg: "bg-rose-600" },
                  ].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setEditingTag({ ...editingTag, color: c.id })}
                      className={`p-2 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition ${
                        editingTag.color === c.id
                          ? "border-stone-900 bg-stone-900 text-white shadow-xs"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      <span className={`w-3 h-3 rounded-full ${c.bg} shrink-0`} />
                      <span className="truncate">{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Preview of Tag */}
              <div className="pt-2">
                <span className="font-bold text-[11px] text-stone-500 block mb-1">
                  معاينة مظهر الشارة:
                </span>
                <div className="p-3 bg-stone-100 rounded-xl border border-stone-200 flex items-center justify-center">
                  <span className="font-black text-xs px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm bg-stone-900 text-white">
                    <span>{editingTag.emoji || "🏷️"}</span>
                    <span>{editingTag.label || "اسم الشارة"}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTag(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingTag.label.trim()) {
                    alert("يرجى كتابة اسم الشارة");
                    return;
                  }
                  handleSaveTag(editingTag);
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#780000] hover:bg-[#600000] text-white shadow-xs transition"
              >
                حفظ الشارة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COUPON ADD / EDIT MODAL */}
      {editingCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl p-6 border border-stone-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                  <Percent className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-stone-900">
                    {isNewCoupon ? "إضافة كود خصم جديد 🎟️" : `تعديل الكوبون: ${editingCoupon.code}`}
                  </h3>
                  <p className="text-[11px] text-stone-400 font-medium">
                    حدد كود الخصم، نوع التخفيض، والحد الأدنى للطلب
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="w-7 h-7 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-400 hover:text-stone-700 flex items-center justify-center transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              {/* Coupon Code */}
              <div>
                <label className="font-bold text-stone-800 block mb-1">
                  كود الخصم (الرمز الترويجي) <span className="text-red-500">*</span>:
                </label>
                <input
                  type="text"
                  disabled={!isNewCoupon}
                  value={editingCoupon.code}
                  onChange={(e) =>
                    setEditingCoupon({
                      ...editingCoupon,
                      code: e.target.value.toUpperCase().replace(/\s+/g, ""),
                    })
                  }
                  placeholder="مثال: RAHEEB20 أو EID2026"
                  className="w-full px-3.5 py-2.5 font-mono uppercase bg-stone-50 disabled:bg-stone-100 disabled:text-stone-500 border border-stone-300 rounded-xl font-black text-sm text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                />
                <span className="text-[10px] text-stone-400 mt-1 block">
                  {isNewCoupon
                    ? "يُكتب بالإنجليزية بدون مسافات (سيتحول تلقائياً لأحرف كبيرة)"
                    : "لا يمكن تعديل رمز الكود بعد إنشائه، يمكنك حذف الكوبون وإنشاء كود جديد"}
                </span>
              </div>

              {/* Discount Type */}
              <div>
                <label className="font-bold text-stone-800 block mb-1.5">
                  نوع الخصم:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCoupon({
                        ...editingCoupon,
                        type: "percent",
                      })
                    }
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      editingCoupon.type === "percent"
                        ? "border-[#780000] bg-[#780000]/10 text-[#780000]"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <span>نسبة مئوية (%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCoupon({
                        ...editingCoupon,
                        type: "fixed",
                      })
                    }
                    className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      editingCoupon.type === "fixed"
                        ? "border-[#780000] bg-[#780000]/10 text-[#780000]"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    <span>مبلغ ثابت ({settings?.currency || "د.ع"})</span>
                  </button>
                </div>
              </div>

              {/* Value & Min Order */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-800 block mb-1">
                    قيمة الخصم <span className="text-red-500">*</span>:
                  </label>
                  <div className="relative">
                    <NumericInput
                      min={1}
                      max={editingCoupon.type === "percent" ? 100 : undefined}
                      value={editingCoupon.value || ""}
                      onChangeValue={(val) =>
                        setEditingCoupon({
                          ...editingCoupon,
                          value: val || 0,
                        })
                      }
                      placeholder={editingCoupon.type === "percent" ? "مثال: 15" : "مثال: 5000"}
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl font-black text-sm text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-stone-400 pointer-events-none">
                      {editingCoupon.type === "percent" ? "%" : (settings?.currency || "د.ع")}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="font-bold text-stone-800 block mb-1">
                    الحد الأدنى للطلب:
                  </label>
                  <div className="relative">
                    <NumericInput
                      min={0}
                      value={editingCoupon.minOrderValue || ""}
                      onChangeValue={(val) =>
                        setEditingCoupon({
                          ...editingCoupon,
                          minOrderValue: val || 0,
                        })
                      }
                      placeholder="0 = بدون حد"
                      className="w-full px-3 py-2 bg-stone-50 border border-stone-300 rounded-xl font-bold text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                    />
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-stone-400 pointer-events-none">
                      {settings?.currency || "د.ع"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="font-bold text-stone-800 block mb-1">
                  وصف الكوبون (اختياري - يظهر للمطعم):
                </label>
                <input
                  type="text"
                  value={editingCoupon.description || ""}
                  onChange={(e) =>
                    setEditingCoupon({
                      ...editingCoupon,
                      description: e.target.value,
                    })
                  }
                  placeholder="مثال: خصم 15% بمناسبة الافتتاح للطلبات فوق 20 ألف"
                  className="w-full px-3.5 py-2.5 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 focus:outline-none focus:bg-white focus:border-[#780000]"
                />
              </div>

              {/* Is Active Toggle */}
              <div className="pt-2 flex items-center justify-between border-t border-stone-100">
                <span className="font-bold text-stone-800">حالة تفعيل الكوبون للزبائن:</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingCoupon.isActive}
                    onChange={(e) =>
                      setEditingCoupon({
                        ...editingCoupon,
                        isActive: e.target.checked,
                      })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                  <span className="mr-2 text-xs font-bold text-stone-700">
                    {editingCoupon.isActive ? "نشط ومتاح للطلب" : "معطل"}
                  </span>
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingCoupon(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={isSavingCoupon}
                onClick={handleSaveCoupon}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#780000] hover:bg-[#600000] disabled:bg-stone-400 text-white shadow-xs transition flex items-center gap-1.5"
              >
                {isSavingCoupon ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>{isNewCoupon ? "حفظ وإضافة الكوبون" : "حفظ التعديلات"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
