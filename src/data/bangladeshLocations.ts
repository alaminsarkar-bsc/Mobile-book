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

export const ALL_DISTRICT_COUNT = BANGLADESH_DIVISIONS.reduce(
  (sum, d) => sum + d.districts.length,
  0
);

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
