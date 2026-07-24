// Shared domain types (mirror supabase/migrations/0001_init.sql)

export type Profile = {
  id: string;
  mobile: string | null;
  name: string | null;
  email: string | null;
  is_seller: boolean;
  is_admin: boolean;
  language: "en" | "gu";
  cod_blocked: boolean;
  created_at: string;
};

export type SellerStatus = "pending" | "approved" | "rejected" | "suspended";

export type SellerProfile = {
  id: string;
  user_id: string;
  shop_name: string;
  bio: string | null;
  photo_url: string | null;
  area: string;
  address: string;
  upi_id: string | null;
  category_interest: string | null;
  sample_photos: string[];
  status: SellerStatus;
  rejection_reason: string | null;
  commission_override: number | null;
  vacation_mode: boolean;
  rating_avg: number;
  rating_count: number;
  created_at: string;
};

export type Category = {
  id: string;
  name: string;
  name_gu: string | null;
  slug: string;
  parent_id: string | null;
  commission_override: number | null;
  sort_order: number;
  active: boolean;
};

export type ProductStatus = "pending" | "live" | "rejected" | "hidden";

export type Product = {
  id: string;
  seller_id: string;
  title: string;
  title_gu: string | null;
  description: string;
  category_id: string | null;
  photos: string[];
  price: number;
  stock: number;
  prep_days: number;
  status: ProductStatus;
  rejection_reason: string | null;
  featured: boolean;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  // joined
  seller_profiles?: Pick<SellerProfile, "id" | "shop_name" | "area" | "rating_avg" | "vacation_mode" | "status">;
  categories?: Pick<Category, "id" | "name" | "slug">;
};

export type PaymentMode = "online" | "cod";

export type OrderStatus = "placed" | "confirmed" | "completed" | "cancelled";

export type ItemStatus =
  | "placed"
  | "accepted"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "rejected";

export type Order = {
  id: string;
  order_no: number;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  address: string;
  area: string | null;
  pincode: string;
  delivery_note: string | null;
  payment_mode: PaymentMode;
  payment_status: string;
  delivery_fee: number;
  subtotal: number;
  total: number;
  status: OrderStatus;
  cod_cash_received: number | null;
  created_at: string;
  order_items?: OrderItem[];
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_id: string;
  seller_id: string;
  product_title: string;
  product_photo: string | null;
  qty: number;
  unit_price: number;
  commission_pct: number;
  commission_amt: number;
  seller_margin: number;
  item_status: ItemStatus;
  reject_reason: string | null;
  accept_deadline: string;
  accepted_at: string | null;
  ready_at: string | null;
  out_for_delivery_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  // joined
  orders?: Order;
  seller_profiles?: Pick<SellerProfile, "id" | "shop_name" | "area">;
  reviews?: { id: string; stars: number }[];
};

export type PayoutStatus = "due" | "paid" | "withheld" | "reversed";

export type Payout = {
  id: string;
  seller_id: string;
  order_item_id: string;
  amount: number;
  status: PayoutStatus;
  withheld_reason: string | null;
  paid_at: string | null;
  upi_reference: string | null;
  created_at: string;
  order_items?: OrderItem;
  seller_profiles?: Pick<SellerProfile, "id" | "shop_name" | "upi_id">;
};

export type Review = {
  id: string;
  order_item_id: string;
  product_id: string;
  customer_id: string;
  stars: number;
  text: string | null;
  status: "visible" | "hidden";
  created_at: string;
};

export type Dispute = {
  id: string;
  order_item_id: string;
  customer_id: string;
  type: "damaged" | "wrong_item" | "quality" | "other";
  description: string;
  photos: string[];
  status: "open" | "resolved" | "rejected";
  resolution: string | null;
  refund_amount: number | null;
  created_at: string;
  resolved_at: string | null;
  order_items?: OrderItem;
};

export type Settings = {
  id: number;
  commission_default: number;
  delivery_fee: number;
  free_delivery_above: number;
  serviceable_pincodes: string[];
  accept_window_hrs: number;
  cod_max_value: number;
};

export type CartItem = {
  productId: string;
  title: string;
  photo: string | null;
  price: number;
  qty: number;
  stock: number;
  sellerId: string;
  shopName: string;
  prepDays: number;
};
