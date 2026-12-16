import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  getPropertyCoordinates,
  formatDisplayAddress,
  generateSecureTitle,
  getPublicDescription,
  formatPropertyPrice,
  isApartmentOrOfficetel,
  cleanApartmentBuildingName,
  cleanApartmentAddress,
} from '@/utils/geoJitter';

export const PUBLIC_LISTING_COLUMNS =
  'id, property_no, building_name, address, sido, sigungu, bname, latitude, longitude, property_type, transaction_type, deposit, rent, sale_price, maintenance_fee, exclusive_area, contract_area, land_area, total_floor_area, building_area, floor, total_floors, rooms, restroom, direction, approval_date, parking, elevator, available_date, building_purpose, building_type, vat_status, features, etc, current_status, registered_platforms, created_at';

function getServerSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase configuration missing');
  }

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
  const saleNum = Number(item.sale_price);
  const landNum = Number(item.land_area);
  const saleManwon = !isNaN(saleNum) && saleNum > 0 && saleNum < 100 ? saleNum * 10000 : saleNum;
  const pyeongPrice =
    item.pyeong_price ||
    (saleManwon > 0 && landNum > 0
      ? Math.round(saleManwon / (landNum * 0.3025))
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
    sanitized.address = cleanApartmentAddress(item.address);
  }

  return sanitized;
}

async function fetchAllActiveRows(selectCols: string): Promise<any[]> {
  const supabase = getServerSupabaseClient();
  const pageSize = 1000;
  let allRows: any[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from('properties')
      .select(selectCols)
      .in('is_completed', ['N', 'H'])
      .order('created_at', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error || !data) {
      break;
    }

    allRows = allRows.concat(data);
    if (data.length < pageSize) {
      break;
    }
    from += pageSize;
  }

  return allRows;
}

export async function fetchPublicListingsServer(limit?: number): Promise<{
  items: any[];
  totalCount: number;
}> {
  try {
    const data = await fetchAllActiveRows(PUBLIC_LISTING_COLUMNS);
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

export const fetchPublicPropertyByIdServer = cache(async (id: string): Promise<{
  property: any;
  isPublic: boolean;
} | null> => {
  try {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
      return null;
    }

    const supabase = getServerSupabaseClient();
    const { data, error } = await supabase
      .from('properties')
      .select(`${PUBLIC_LISTING_COLUMNS}, is_completed`)
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const isPublic =
      ['N', 'H'].includes(data.is_completed) && isHomeRegistered(data);

    if (!isPublic) {
      return { property: null, isPublic: false };
    }

    return {
      property: mapPublicListing(data),
      isPublic: true,
    };
  } catch (err) {
    console.warn('fetchPublicPropertyByIdServer error:', err);
    return null;
  }
});

export async function fetchPublicListingIdsServer(): Promise<
  Array<{ id: string; created_at?: string }>
> {
  try {
    const data = await fetchAllActiveRows('id, created_at, registered_platforms');
    return data
      .filter(isHomeRegistered)
      .map((item: any) => ({ id: item.id, created_at: item.created_at }));
  } catch (err) {
    console.warn('fetchPublicListingIdsServer error:', err);
    return [];
  }
}
