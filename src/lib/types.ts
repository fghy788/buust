export type Category = 'restaurant' | 'cafe' | 'hotel';
export type Place = { id: string; name: string; district: string; category: string; description: string; image: string; photo: string; x: number; y: number; nation: string; tags: string[]; address?: string; latitude?: number | null; longitude?: number | null; catalogId?: string; dataKind?: 'public' | 'restaurant' };
export type Product = { id: string; merchant: string; title: string; category: Category; kind: '식사권' | '음료권' | '숙박권' | '할인권'; price: number; originalPrice: number; image: string; district: string; rating: number; benefit: string; description: string; catalogId?: string; imageCaption?: string; demo?: boolean };
export type Stop = { id: string; placeId: string; name: string; minutes: number; note: string; productIds: string[] };
export type Itinerary = { id: string; title: string; subtitle: string; author: string; avatar: string; nation: string; duration: string; review: string; stops: Stop[]; tags: string[]; source: 'ai' | 'travel' | 'course' | 'saved'; image: string; /** Course this traveller followed (course id). */ followed?: string };
export type Ticket = { id: string; productId: string; purchasedAt: string; status: 'available' | 'used'; booking?: {date: string; guests: number}; rating?: number; review?: string };
export type CheckoutItem = { productId: string; booking?: {date: string; guests: number} };
export type Profile = { name: string; nation: string; language: string };
/** What a traveller registers once and shows instead of a Korean phone number or ID card (demo, like Visit Japan Web). */
export type TravelPass = { verified: boolean; adult: boolean; stay: string; stayArea: string; checkIn: string; checkOut: string; contactType: string; contact: string };
