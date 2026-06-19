export interface Product {
  id: string;
  name: string;
  price: number;
  image_file: string;
  imageUrl: string;
  category: string;
  description: string;
  stock: number;
  mrp?: number;
  images?: string[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ShippingDetails {
  customerName: string;
  email: string;
  whatsapp: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  country: string;
  city: string;
  postCode: string;
}

export interface Order {
  id: string;
  customerName: string;
  email: string;
  whatsapp: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  country: string;
  city: string;
  postCode: string;
  items: {
    productId: string;
    name: string;
    price: number;
    quantity: number;
    imageUrl: string;
  }[];
  total: number;
  paymentId: string;
  status: 'Pending' | 'Dispatched' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  userEmail?: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

