import { createClient } from '@supabase/supabase-js';
import {
  getPropertyCoordinates,
  formatDisplayAddress,
  generateSecureTitle,
  getPublicDescription,
  formatPropertyPrice,
  isApartmentOrOfficetel,
  cleanApartmentBuildingName,
} from '@/utils/geoJitter';

export const PUBLIC_LISTING_COLUMNS =
  'id, property_no, building_name, address, sido, sigungu, bname, latitude, longitude, property_type, transaction_type, deposit, rent, sale_price, premium, maintenance_fee, exclusive_area, contract_area, land_area, total_floor_area, building_area, floor, total_floors, rooms, restroom, direction, approval_date, parking, elevator, available_date, building_purpose, building_type, vat_status, features, etc, current_status, registered_platforms, created_at';

function getServerSupabaseClient() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://lalmyznpdqzjshewndyp.supabase.co';
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    'sb_publishable_fundWNwRhexjcTaH31WJ8A_2dsjmFwd';

  return createClient(supabaseUrl, supabaseKey);
}

function isHomeRegistered(item: any): boolean {
  return (
    item?.registered_platforms?.home === true ||
    item?.registered_platforms?.home === 'true'
  );
}

export function mapPublicListing(item: any) {
  const coords = getPropertyCoordinates(item);
  const displayAddr = formatDisplayAddress(item);
  const title = generateSecureTitle(item);
  const formattedPrice = formatPropertyPrice(item);
  const isAptOrOffi = isApartmentOrOfficetel(item);

  const area = item.exclusive_area || item.contract_area || item.land_area;
  const pyeongPrice =
    item.pyeong_price ||
    (item.sale_price && item.land_area
      ? Math.round(Number(item.sale_price) / (Number(item.land_area) * 0.3025))
      : undefined);

  const sanitized: any = {
    id: item.id,
    property_no: item.property_no,
    sido: item.sido,
    sigungu: item.sigungu,
    bname: item.bname,
    property_type: item.property_type || '상가점포',
    transaction_type: item.transaction_type || '임대',
    deposit: item.deposit,
    rent: item.rent,
    sale_price: item.sale_price,
    maintenance_fee: item.maintenance_fee,
    exclusive_area: item.exclusive_area,
    contract_area: item.contract_area,
    land_area: item.land_area,
    total_floor_area: item.total_floor_area,
    building_area: item.building_area,
    floor: item.floor,
    total_floors: item.total_floors,
    rooms: item.rooms,
    restroom: item.restroom,
    direction: item.direction,
    approval_date: item.approval_date,
    parking: item.parking,
    elevator: item.elevator,
    available_date: item.available_date,
    building_purpose: item.building_purpose,
    building_type: item.building_type,
    vat_status: item.vat_status,
    features: item.features,
    current_status: item.current_status,
    etc: item.etc && item.etc !== 'null' ? item.etc : undefined,
    created_at: item.created_at,
    public_title: title,
    public_description: getPublicDescription(item),
    masked_address: displayAddr,
    approx_lat: coords.lat,
    approx_lng: coords.lng,
    price: formattedPrice,
    pyeong_price: pyeongPrice,
    area,
    images: item.images || [],
  };

  if (isAptOrOffi) {
    sanitized.building_name = cleanApartmentBuildingName(item.building_name);
    sanitized.address = item.address;
  }

  return sanitized;
}

export async function fetchPublicListingsServer(limit?: number): Promise<{
  items: any[];
  totalCount: number;
}> {
  try {
    const supabase = getServerSupabaseClient();
    const { data, error } = await supabase
      .from('properties')
      .select(PUBLIC_LISTING_COLUMNS)
      .in('is_completed', ['N', 'H'])
      .order('created_at', { ascending: false });

    if (error || !data) {
      return { items: [], totalCount: 0 };
    }

    const publicListings = data.filter(isHomeRegistered);
    const totalCount = publicListings.length;
    const sliced = typeof limit === 'number' ? publicListings.slice(0, limit) : publicListings;

    return {
      items: sliced.map(mapPublicListing),
      totalCount,
    };
  } catch (err) {
    console.warn('fetchPublicListingsServer error:', err);
    return { items: [], totalCount: 0 };
  }
}

export async function fetchPublicPropertyByIdServer(id: string): Promise<{
  property: any;
  isPublic: boolean;
} | null> {
  try {
    const supabase = getServerSupabaseClient();
    const { data, error } = await supabase
      .from('properties')
      .select(`${PUBLIC_LISTING_COLUMNS}, is_completed`)
      .eq('id', id)
      .single();

    if (error || !data) {
      return null;
    }

    const isPublic =
      ['N', 'H'].includes(data.is_completed) && isHomeRegistered(data);

    return {
      property: mapPublicListing(data),
      isPublic,
    };
  } catch (err) {
    console.warn('fetchPublicPropertyByIdServer error:', err);
    return null;
  }
}

export async function fetchPublicListingIdsServer(): Promise<
  Array<{ id: string; created_at?: string }>
> {
  try {
    const supabase = getServerSupabaseClient();
    const { data, error } = await supabase
      .from('properties')
      .select('id, created_at, registered_platforms')
      .in('is_completed', ['N', 'H'])
      .order('created_at', { ascending: false });

    if (error || !data) {
      return [];
    }

    return data
      .filter(isHomeRegistered)
      .map((item: any) => ({ id: item.id, created_at: item.created_at }));
  } catch (err) {
    console.warn('fetchPublicListingIdsServer error:', err);
    return [];
  }
}
