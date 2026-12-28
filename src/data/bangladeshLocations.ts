import {
  getAllDistrict,
  getAllDivision,
  getAllUnion,
  getAllUpazila,
  type AdminUnit,
} from 'bd-divisions-to-unions';

export interface BdDivision {
  id: string;
  nameEn: string;
  nameBn: string;
  districts: BdDistrict[];
}

export interface BdDistrict {
  nameEn: string;
  nameBn: string;
  popularMarkets: string[];
}

export interface BdAdminItem {
  id: string;
  nameEn: string;
  nameBn: string;
}

export interface LocationSearchHit {
  level: 'district' | 'upazila' | 'union' | 'market';
  division: string;
  district: string;
  districtBn: string;
  upazila: string;
  upazilaBn: string;
  unionName: string;
  unionBn: string;
  area: string;
  count: number;
}

export const BANGLADESH_DIVISIONS: BdDivision[] = [
  {
    id: 'dhaka',
    nameEn: 'Dhaka',
    nameBn: 'ঢাকা',
    districts: [
      {
        nameEn: 'Dhaka',
        nameBn: 'ঢাকা',
        popularMarkets: [
          'Motaleb Plaza',
          'Gulistan Underground',
          'Stadium Market',
          'Bashundhara City',
          'Jamuna Future Park',
          'Mirpur 10',
          'Uttara Rajlaxmi',
          'Elephant Road',
          'Savar',
        ],
      },
      { nameEn: 'Gazipur', nameBn: 'গাজীপুর', popularMarkets: ['Joydebpur', 'Tongi', 'Board Bazar', 'Chandana Chowrasta'] },
      { nameEn: 'Narayanganj', nameBn: 'নারায়ণগঞ্জ', popularMarkets: ['Chashara', 'Signboard', 'Fatullah', 'Sadar'] },
      { nameEn: 'Tangail', nameBn: 'টাঙ্গাইল', popularMarkets: ['Sadar', 'Mirzapur', 'Kalihati', 'Madhupur'] },
      { nameEn: 'Kishoreganj', nameBn: 'কিশোরগঞ্জ', popularMarkets: ['Sadar', 'Bhairab', 'Bajitpur', 'Kuliarchar'] },
      { nameEn: 'Manikganj', nameBn: 'মানিকগঞ্জ', popularMarkets: ['Sadar', 'Saturia', 'Singair'] },
      { nameEn: 'Munshiganj', nameBn: 'মুন্সিগঞ্জ', popularMarkets: ['Sadar', 'Sreenagar', 'Tongibari'] },
      { nameEn: 'Narsingdi', nameBn: 'নরসিংদী', popularMarkets: ['Sadar', 'Madhabdi', 'Ghorashal', 'Raipura'] },
      { nameEn: 'Faridpur', nameBn: 'ফরিদপুর', popularMarkets: ['Sadar', 'Bhanga', 'Boalmari'] },
      { nameEn: 'Gopalganj', nameBn: 'গোপালগঞ্জ', popularMarkets: ['Sadar', 'Tungipara', 'Kashiani'] },
      { nameEn: 'Madaripur', nameBn: 'মাদারীপুর', popularMarkets: ['Sadar', 'Shibchar', 'Kalkini'] },
      { nameEn: 'Rajbari', nameBn: 'রাজবাড়ী', popularMarkets: ['Sadar', 'Goalanda', 'Pangsha'] },
      { nameEn: 'Shariatpur', nameBn: 'শরীয়তপুর', popularMarkets: ['Sadar', 'Zajira', 'Bhedarganj'] },
    ],
  },
  {
    id: 'chattogram',
    nameEn: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    districts: [
      {
        nameEn: 'Chattogram',
        nameBn: 'চট্টগ্রাম',
        popularMarkets: ['Reazuddin Bazar', 'Agrabad', 'GEC Circle', 'New Market', 'Chawkbazar', 'Halishahar', 'CEPZ'],
      },
      { nameEn: "Cox's Bazar", nameBn: 'কক্সবাজার', popularMarkets: ['Sadar', 'Teknaf', 'Chakaria', 'Ukhiya'] },
      { nameEn: 'Cumilla', nameBn: 'কুমিল্লা', popularMarkets: ['Kandirpar', 'Epz Road', 'Chouddagram', 'Laksam'] },
      { nameEn: 'Feni', nameBn: 'ফেনী', popularMarkets: ['Trunk Road', 'Sadar', 'Daganbhuiyan', 'Chhagalnaiya'] },
      { nameEn: 'Noakhali', nameBn: 'নোয়াখালী', popularMarkets: ['Maijdee', 'Chowmuhani', 'Sonaimuri', 'Companiganj'] },
      { nameEn: 'Brahmanbaria', nameBn: 'ব্রাহ্মণবাড়িয়া', popularMarkets: ['Sadar', 'Ashuganj', 'Akhaura', 'Kasba'] },
      { nameEn: 'Chandpur', nameBn: 'চাঁদপুর', popularMarkets: ['Sadar', 'Hajiganj', 'Matlab', 'Kachua'] },
      { nameEn: 'Lakshmipur', nameBn: 'লক্ষ্মীপুর', popularMarkets: ['Sadar', 'Raipur', 'Ramganj'] },
      { nameEn: 'Rangamati', nameBn: 'রাঙ্গামাটি', popularMarkets: ['Sadar', 'Kaptai', 'Banarupa'] },
      { nameEn: 'Khagrachhari', nameBn: 'খাগড়াছড়ি', popularMarkets: ['Sadar', 'Dighinala', 'Ramgarh'] },
      { nameEn: 'Bandarban', nameBn: 'বান্দরবান', popularMarkets: ['Sadar', 'Lama', 'Thanchi'] },
    ],
  },
  {
    id: 'rajshahi',
    nameEn: 'Rajshahi',
    nameBn: 'রাজশাহী',
    districts: [
      { nameEn: 'Rajshahi', nameBn: 'রাজশাহী', popularMarkets: ['Shaheb Bazar', 'New Market', 'Railgate', 'RDA Market', 'Laxmipur'] },
      { nameEn: 'Bogura', nameBn: 'বগুড়া', popularMarkets: ['Satmatha', 'Runner Plaza', 'Sadar', 'Sherpur'] },
      { nameEn: 'Pabna', nameBn: 'পাবনা', popularMarkets: ['Sadar', 'Ishwardi', 'Bera', 'Sujanagar'] },
      { nameEn: 'Sirajganj', nameBn: 'সিরাজগঞ্জ', popularMarkets: ['Sadar', 'Shahjadpur', 'Ullapara', 'Belkuchi'] },
      { nameEn: 'Naogaon', nameBn: 'নওগাঁ', popularMarkets: ['Sadar', 'Santahar', 'Patnitala'] },
      { nameEn: 'Natore', nameBn: 'নাটোর', popularMarkets: ['Sadar', 'Lalpur', 'Singra'] },
      { nameEn: 'Chapainawabganj', nameBn: 'চাঁপাইনবাবগঞ্জ', popularMarkets: ['Sadar', 'Shibganj', 'Rohanpur'] },
      { nameEn: 'Joypurhat', nameBn: 'জয়পুরহাট', popularMarkets: ['Sadar', 'Panchbibi', 'Kalai'] },
    ],
  },
  {
    id: 'khulna',
    nameEn: 'Khulna',
    nameBn: 'খুলনা',
    districts: [
      { nameEn: 'Khulna', nameBn: 'খুলনা', popularMarkets: ['Shibbari', 'Dakbangla', 'New Market', 'Sonadanga', 'Khalishpur'] },
      { nameEn: 'Jashore', nameBn: 'যশোর', popularMarkets: ['Daratana', 'Benapole', 'Sadar', 'Jhikargacha'] },
      { nameEn: 'Kushtia', nameBn: 'কুষ্টিয়া', popularMarkets: ['Sadar', 'Kumarkhali', 'Bheramara'] },
      { nameEn: 'Satkhira', nameBn: 'সাতক্ষীরা', popularMarkets: ['Sadar', 'Kalaroa', 'Shyamnagar'] },
      { nameEn: 'Jhenaidah', nameBn: 'ঝিনাইদহ', popularMarkets: ['Sadar', 'Shailkupa', 'Kaliganj'] },
      { nameEn: 'Chuadanga', nameBn: 'চুয়াডাঙ্গা', popularMarkets: ['Sadar', 'Alamdanga', 'Darshana'] },
      { nameEn: 'Bagerhat', nameBn: 'বাগেরহাট', popularMarkets: ['Sadar', 'Mongla', 'Fakirhat'] },
      { nameEn: 'Magura', nameBn: 'মাগুরা', popularMarkets: ['Sadar', 'Mohammadpur', 'Sreepur'] },
      { nameEn: 'Narail', nameBn: 'নড়াইল', popularMarkets: ['Sadar', 'Lohagara', 'Kalia'] },
      { nameEn: 'Meherpur', nameBn: 'মেহেরপুর', popularMarkets: ['Sadar', 'Gangni', 'Mujibnagar'] },
    ],
  },
  {
    id: 'sylhet',
    nameEn: 'Sylhet',
    nameBn: 'সিলেট',
    districts: [
      { nameEn: 'Sylhet', nameBn: 'সিলেট', popularMarkets: ['Zindabazar', 'Karim Ullah Market', 'Bandar Bazar', 'Ambarkhana', 'Beanibazar'] },
      { nameEn: 'Moulvibazar', nameBn: 'মৌলভীবাজার', popularMarkets: ['Sadar', 'Sreemangal', 'Kulaura', 'Barlekha'] },
      { nameEn: 'Habiganj', nameBn: 'হবিগঞ্জ', popularMarkets: ['Sadar', 'Madhabpur', 'Chunarughat', 'Nabiganj'] },
      { nameEn: 'Sunamganj', nameBn: 'সুনামগঞ্জ', popularMarkets: ['Sadar', 'Chhatak', 'Jagannathpur'] },
    ],
  },
  {
    id: 'barishal',
    nameEn: 'Barishal',
    nameBn: 'বরিশাল',
    districts: [
      { nameEn: 'Barishal', nameBn: 'বরিশাল', popularMarkets: ['Sadar Road', 'Chawkbazar', 'Nathullabad', 'Gournadi'] },
      { nameEn: 'Patuakhali', nameBn: 'পটুয়াখালী', popularMarkets: ['Sadar', 'Kuakata', 'Kalapara', 'Bauphal'] },
      { nameEn: 'Bhola', nameBn: 'ভোলা', popularMarkets: ['Sadar', 'Char Fasson', 'Lalmohan'] },
      { nameEn: 'Pirojpur', nameBn: 'পিরোজপুর', popularMarkets: ['Sadar', 'Mathbaria', 'Swarupkathi'] },
      { nameEn: 'Barguna', nameBn: 'বরগুনা', popularMarkets: ['Sadar', 'Amtali', 'Patharghata'] },
      { nameEn: 'Jhalokati', nameBn: 'ঝালকাঠি', popularMarkets: ['Sadar', 'Nalchity', 'Rajapur'] },
    ],
  },
  {
    id: 'rangpur',
    nameEn: 'Rangpur',
    nameBn: 'রংপুর',
    districts: [
      { nameEn: 'Rangpur', nameBn: 'রংপুর', popularMarkets: ['Jahaj Company More', 'Station Road', 'Press Club Market', 'Pirganj'] },
      { nameEn: 'Dinajpur', nameBn: 'দিনাজপুর', popularMarkets: ['Sadar', 'Hili', 'Birganj', 'Parbatipur'] },
      { nameEn: 'Gaibandha', nameBn: 'গাইবান্ধা', popularMarkets: ['Sadar', 'Gobindaganj', 'Palashbari'] },
      { nameEn: 'Kurigram', nameBn: 'কুড়িগ্রাম', popularMarkets: ['Sadar', 'Nageshwari', 'Ulipur'] },
      { nameEn: 'Nilphamari', nameBn: 'নীলফামারী', popularMarkets: ['Saidpur', 'Sadar', 'Domar'] },
      { nameEn: 'Lalmonirhat', nameBn: 'লালমনিরহাট', popularMarkets: ['Sadar', 'Patgram', 'Hatibandha'] },
      { nameEn: 'Thakurgaon', nameBn: 'ঠাকুরগাঁও', popularMarkets: ['Sadar', 'Pirganj', 'Ranisankail'] },
      { nameEn: 'Panchagarh', nameBn: 'পঞ্চগড়', popularMarkets: ['Sadar', 'Tetulia', 'Boda'] },
    ],
  },
  {
    id: 'mymensingh',
    nameEn: 'Mymensingh',
    nameBn: 'ময়মনসিংহ',
    districts: [
      { nameEn: 'Mymensingh', nameBn: 'ময়মনসিংহ', popularMarkets: ['Ganginarpar', 'Charpara', 'Station Road', 'Bhaluka', 'Trishal'] },
      { nameEn: 'Jamalpur', nameBn: 'জামালপুর', popularMarkets: ['Sadar', 'Sarishabari', 'Islampur'] },
      { nameEn: 'Netrokona', nameBn: 'নেত্রকোনা', popularMarkets: ['Sadar', 'Kendua', 'Durgapur'] },
      { nameEn: 'Sherpur', nameBn: 'শেরপুর', popularMarkets: ['Sadar', 'Nalitabari', 'Sreebardi'] },
    ],
  },
];

export interface TopMarketShortcut {
  label: string;
  division: string;
  district: string;
  area: string;
}

export const TOP_MOBILE_MARKETS: TopMarketShortcut[] = [
  { label: 'Motaleb Plaza', division: 'Dhaka', district: 'Dhaka', area: 'Motaleb Plaza' },
  { label: 'Gulistan Market', division: 'Dhaka', district: 'Dhaka', area: 'Gulistan Underground' },
  { label: 'Stadium Market', division: 'Dhaka', district: 'Dhaka', area: 'Stadium Market' },
  { label: 'Reazuddin Bazar', division: 'Chattogram', district: 'Chattogram', area: 'Reazuddin Bazar' },
  { label: 'Shaheb Bazar', division: 'Rajshahi', district: 'Rajshahi', area: 'Shaheb Bazar' },
  { label: 'Shibbari', division: 'Khulna', district: 'Khulna', area: 'Shibbari' },
  { label: 'Zindabazar', division: 'Sylhet', district: 'Sylhet', area: 'Zindabazar' },
  { label: 'Satmatha', division: 'Rajshahi', district: 'Bogura', area: 'Satmatha' },
];

// Normalize minor spelling differences between display labels and official BBS geocode dataset
const DISTRICT_ALIAS_TO_GEO: Record<string, string> = {
  barishal: 'barisal',
  cumilla: 'comilla',
  "cox's bazar": 'coxsbazar',
  coxsbazar: 'coxsbazar',
  jhalokati: 'jhalakathi',
  chattogram: 'chattogram',
  chattagram: 'chattogram',
};

const TITLE_CORRECTIONS: Record<string, string> = {
  'Dhaka South City Corporat': 'Dhaka South City Corp.',
  'Dhaka North City Corporat': 'Dhaka North City Corp.',
  'tejgao ca': 'Tejgaon CA',
  'kotoyali': 'Kotwali',
  'khilgao': 'Khilgaon',
  'kadamtoli': 'Kadamtali',
  'hazaribag': 'Hazaribagh',
  'Kamrangirchor': 'Kamrangirchar',
  'shahali': 'Shah Ali',
};

function cleanAdminTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (TITLE_CORRECTIONS[trimmed]) return TITLE_CORRECTIONS[trimmed];
  if (trimmed === trimmed.toLowerCase()) {
    return trimmed
      .split(/\s+/)
      .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
      .join(' ');
  }
  return trimmed;
}

function normalizeDistrictKey(name: string): string {
  const lower = name.trim().toLowerCase();
  return DISTRICT_ALIAS_TO_GEO[lower] || lower;
}

// Lazily build indexed maps for instant sub-millisecond cascade & search
interface IndexedUnionRecord {
  id: string;
  nameEn: string;
  nameBn: string;
  upazilaId: string;
  upazilaEn: string;
  upazilaBn: string;
  districtEn: string;
  districtBn: string;
  divisionEn: string;
  divisionBn: string;
  searchKey: string;
}

interface IndexedUpazilaRecord {
  id: string;
  nameEn: string;
  nameBn: string;
  districtId: string;
  districtEn: string;
  districtBn: string;
  divisionEn: string;
  divisionBn: string;
  unions: BdAdminItem[];
  searchKey: string;
}

let cachedIndex: {
  upazilasByDistrictKey: Record<string, IndexedUpazilaRecord[]>;
  allUpazilas: IndexedUpazilaRecord[];
  allUnions: IndexedUnionRecord[];
  upazilaCount: number;
  unionCount: number;
} | null = null;

function buildGeoIndex() {
  if (cachedIndex) return cachedIndex;

  const divsEn = getAllDivision('en');
  const divsBn = getAllDivision();
  const distMapEn = getAllDistrict('en');
  const distMapBn = getAllDistrict();
  const upzMapEn = getAllUpazila('en');
  const upzMapBn = getAllUpazila();
  const unionMapEn = getAllUnion('en');
  const unionMapBn = getAllUnion();

  // Map canonical division/district display labels from BANGLADESH_DIVISIONS
  const canonicalDivById: Record<string, { nameEn: string; nameBn: string }> = {};
  const divBnById: Record<string, string> = {};
  for (const d of divsBn) divBnById[String(d.value)] = d.title;

  for (const d of divsEn) {
    const id = String(d.value);
    const rawEn = d.title === 'Barisal' ? 'Barishal' : d.title === 'Chattagram' ? 'Chattogram' : d.title;
    canonicalDivById[id] = {
      nameEn: rawEn,
      nameBn: divBnById[id] || rawEn,
    };
  }

  const canonicalDistInfoByNormKey: Record<string, { nameEn: string; nameBn: string; divEn: string; divBn: string }> = {};
  for (const div of BANGLADESH_DIVISIONS) {
    for (const dist of div.districts) {
      canonicalDistInfoByNormKey[normalizeDistrictKey(dist.nameEn)] = {
        nameEn: dist.nameEn,
        nameBn: dist.nameBn,
        divEn: div.nameEn,
        divBn: div.nameBn,
      };
    }
  }

  const upazilasByDistrictKey: Record<string, IndexedUpazilaRecord[]> = {};
  const allUpazilas: IndexedUpazilaRecord[] = [];
  const allUnions: IndexedUnionRecord[] = [];

  for (const divEn of divsEn) {
    const divId = String(divEn.value);
    const divInfo = canonicalDivById[divId] || { nameEn: divEn.title, nameBn: divEn.title };
    const distsEn: AdminUnit[] = distMapEn[divId] || [];
    const distsBn: AdminUnit[] = distMapBn[divId] || [];
    const distBnById: Record<string, string> = {};
    for (const dbn of distsBn) distBnById[String(dbn.value)] = dbn.title;

    for (const distEn of distsEn) {
      const distId = String(distEn.value);
      const normKey = normalizeDistrictKey(distEn.title);
      const canonical = canonicalDistInfoByNormKey[normKey];
      const distNameEn = canonical?.nameEn || distEn.title;
      const distNameBn = canonical?.nameBn || distBnById[distId] || distEn.title;
      const divisionEn = canonical?.divEn || divInfo.nameEn;
      const divisionBn = canonical?.divBn || divInfo.nameBn;

      const uListEn: AdminUnit[] = upzMapEn[distId] || [];
      const uListBn: AdminUnit[] = upzMapBn[distId] || [];
      const uBnById: Record<string, string> = {};
      for (const ubn of uListBn) uBnById[String(ubn.value)] = ubn.title;

      const indexedUpzList: IndexedUpazilaRecord[] = [];
      for (const uEn of uListEn) {
        const upzId = String(uEn.value);
        const upzNameEn = cleanAdminTitle(uEn.title);
        const upzNameBn = (uBnById[upzId] || upzNameEn).trim();

        const rawUnionsEn: AdminUnit[] = unionMapEn[upzId] || [];
        const rawUnionsBn: AdminUnit[] = unionMapBn[upzId] || [];
        const unBnById: Record<string, string> = {};
        for (const unbn of rawUnionsBn) unBnById[String(unbn.value)] = unbn.title;

        const unions: BdAdminItem[] = rawUnionsEn.map((unEn) => {
          const unId = String(unEn.value);
          const unNameEn = cleanAdminTitle(unEn.title);
          const unNameBn = (unBnById[unId] || unNameEn).trim();
          allUnions.push({
            id: unId,
            nameEn: unNameEn,
            nameBn: unNameBn,
            upazilaId: upzId,
            upazilaEn: upzNameEn,
            upazilaBn: upzNameBn,
            districtEn: distNameEn,
            districtBn: distNameBn,
            divisionEn,
            divisionBn,
            searchKey: `${unNameEn} ${unNameBn} ${upzNameEn} ${upzNameBn} ${distNameEn} ${distNameBn}`.toLowerCase(),
          });
          return { id: unId, nameEn: unNameEn, nameBn: unNameBn };
        });

        unions.sort((a, b) => a.nameEn.localeCompare(b.nameEn));

        const rec: IndexedUpazilaRecord = {
          id: upzId,
          nameEn: upzNameEn,
          nameBn: upzNameBn,
          districtId: distId,
          districtEn: distNameEn,
          districtBn: distNameBn,
          divisionEn,
          divisionBn,
          unions,
          searchKey: `${upzNameEn} ${upzNameBn} ${distNameEn} ${distNameBn} ${divisionEn} ${divisionBn}`.toLowerCase(),
        };
        indexedUpzList.push(rec);
        allUpazilas.push(rec);
      }

      indexedUpzList.sort((a, b) => a.nameEn.localeCompare(b.nameEn));
      upazilasByDistrictKey[normKey] = indexedUpzList;
    }
  }

  cachedIndex = {
    upazilasByDistrictKey,
    allUpazilas,
    allUnions,
    upazilaCount: allUpazilas.length,
    unionCount: allUnions.length,
  };
  return cachedIndex;
}

export const ALL_DISTRICT_COUNT = BANGLADESH_DIVISIONS.reduce(
  (sum, d) => sum + d.districts.length,
  0
);

export function getAdminHierarchyTotals(): {
  divisions: number;
  districts: number;
  upazilas: number;
  unions: number;
} {
  const idx = buildGeoIndex();
  return {
    divisions: BANGLADESH_DIVISIONS.length,
    districts: ALL_DISTRICT_COUNT,
    upazilas: idx.upazilaCount,
    unions: idx.unionCount,
  };
}

export function findDistrictsByDivision(divisionNameEn: string): BdDistrict[] {
  const found = BANGLADESH_DIVISIONS.find((d) => d.nameEn === divisionNameEn);
  return found ? found.districts : [];
}

export function findDivisionByDistrict(districtNameEn: string): string {
  for (const div of BANGLADESH_DIVISIONS) {
    if (div.districts.some((dist) => dist.nameEn === districtNameEn)) {
      return div.nameEn;
    }
  }
  return 'Dhaka';
}

export function getUpazilasByDistrict(districtNameEn: string): BdAdminItem[] {
  if (!districtNameEn) return [];
  const idx = buildGeoIndex();
  const list = idx.upazilasByDistrictKey[normalizeDistrictKey(districtNameEn)] || [];
  return list.map((u) => ({ id: u.id, nameEn: u.nameEn, nameBn: u.nameBn }));
}

export function getUnionsByDistrictAndUpazila(
  districtNameEn: string,
  upazilaNameEn: string
): BdAdminItem[] {
  if (!districtNameEn || !upazilaNameEn) return [];
  const idx = buildGeoIndex();
  const list = idx.upazilasByDistrictKey[normalizeDistrictKey(districtNameEn)] || [];
  const target = upazilaNameEn.trim().toLowerCase();
  const found = list.find(
    (u) => u.nameEn.toLowerCase() === target || u.nameBn === upazilaNameEn.trim()
  );
  return found ? found.unions : [];
}

export function searchBangladeshLocations(
  query: string,
  listingCountsByDistrict: Record<string, number>,
  maxResults = 40
): LocationSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const idx = buildGeoIndex();
  const hits: LocationSearchHit[] = [];

  // 1. Districts & popular mobile markets
  for (const div of BANGLADESH_DIVISIONS) {
    for (const dist of div.districts) {
      const distMatch =
        dist.nameEn.toLowerCase().includes(q) ||
        dist.nameBn.toLowerCase().includes(q) ||
        div.nameEn.toLowerCase().includes(q) ||
        div.nameBn.toLowerCase().includes(q);
      if (distMatch) {
        hits.push({
          level: 'district',
          division: div.nameEn,
          district: dist.nameEn,
          districtBn: dist.nameBn,
          upazila: '',
          upazilaBn: '',
          unionName: '',
          unionBn: '',
          area: '',
          count: listingCountsByDistrict[dist.nameEn] || 0,
        });
      }
      for (const market of dist.popularMarkets) {
        if (market.toLowerCase().includes(q)) {
          hits.push({
            level: 'market',
            division: div.nameEn,
            district: dist.nameEn,
            districtBn: dist.nameBn,
            upazila: '',
            upazilaBn: '',
            unionName: '',
            unionBn: '',
            area: market,
            count: listingCountsByDistrict[dist.nameEn] || 0,
          });
        }
      }
    }
  }

  // 2. Upazilas / Thanas (504+)
  if (hits.length < maxResults) {
    for (const u of idx.allUpazilas) {
      if (
        u.nameEn.toLowerCase().includes(q) ||
        u.nameBn.toLowerCase().includes(q)
      ) {
        hits.push({
          level: 'upazila',
          division: u.divisionEn,
          district: u.districtEn,
          districtBn: u.districtBn,
          upazila: u.nameEn,
          upazilaBn: u.nameBn,
          unionName: '',
          unionBn: '',
          area: '',
          count: listingCountsByDistrict[u.districtEn] || 0,
        });
        if (hits.length >= maxResults) break;
      }
    }
  }

  // 3. Unions / City Thanas / Wards (4,964+)
  if (hits.length < maxResults) {
    for (const un of idx.allUnions) {
      if (
        un.nameEn.toLowerCase().includes(q) ||
        un.nameBn.toLowerCase().includes(q)
      ) {
        hits.push({
          level: 'union',
          division: un.divisionEn,
          district: un.districtEn,
          districtBn: un.districtBn,
          upazila: un.upazilaEn,
          upazilaBn: un.upazilaBn,
          unionName: un.nameEn,
          unionBn: un.nameBn,
          area: '',
          count: listingCountsByDistrict[un.districtEn] || 0,
        });
        if (hits.length >= maxResults) break;
      }
    }
  }

  return hits.slice(0, maxResults);
}

export function formatLocationBn(district: string, area?: string): string {
  let distBn = district;
  for (const div of BANGLADESH_DIVISIONS) {
    const match = div.districts.find((d) => d.nameEn === district);
    if (match) {
      distBn = match.nameBn;
      break;
    }
  }
  return area && area.trim() ? `${area.trim()}, ${distBn}` : distBn;
}

export function formatSubLocation(loc: {
  division?: string;
  district?: string;
  upazila?: string;
  unionName?: string;
  area?: string;
}): string {
  const parts = [loc.area, loc.unionName, loc.upazila, loc.district]
    .map((v) => (v || '').trim())
    .filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : loc.division || 'Bangladesh';
}
