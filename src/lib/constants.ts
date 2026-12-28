export const UAE_PPF_PATH = "/b2c/ppf-installation/uae";

export const SITE = {
  name: "ABK Trading & Service",
  shortName: "ABK",
  domain: "abktradingservice.com",
  url:
    (process.env.NEXT_PUBLIC_SITE_URL ?? "https://abktradingservice.com")
      .trim()
      .replace(/\/$/, ""),
  tagline: "Your One-Stop Supplier for Premium Car Care & PPF Solutions",
  phone: "+974 3083 8355",
  phoneE164: "+97430838355",
  phoneSecondary: "+974 7779 0915",
  phoneSecondaryE164: "+97477790915",
  phoneLandline: "+974 4451 4476",
  phoneLandlineE164: "+97444514476",
  whatsapp: "97430838355",
  email: "sales@abktradingservice.com",
  address: {
    line1: "Showroom no. 2, Building 70",
    line2: "Street 1306, Zone 56, Mesaimeer",
    city: "Doha",
    country: "Qatar",
    countryCode: "QA",
    full: "Showroom no. 2, Building 70, Street 1306, Zone 56, Mesaimeer, Doha, Qatar",
  },
  // Google Business Profile: "ABK Trading and Service — Vertek & Autotriz"
  // (car accessories store, 4.9★). Pin + CID captured from Google Maps on
  // 2026-08-22. `mapsUrl` opens the listing itself (reviews, hours, Directions)
  // on web and in the Maps app; `geo` feeds the LocalBusiness JSON-LD and the
  // geo.* meta tags — keep both in sync with the GBP pin if the shop moves.
  gbpName: "ABK Trading and Service — Vertek & Autotriz",
  mapsUrl: "https://maps.google.com/?cid=9860894303806767987",
  // Embeds the listing, not a text search: Google Maps cannot find the street
  // address and answers with unrelated shops across Qatar.
  mapsEmbedUrl: "https://www.google.com/maps?cid=9860894303806767987&output=embed",
  geo: { latitude: 25.2040478, longitude: 51.5029268 },
  social: {
    // The profile itself, not a /share/ redirect: sameAs has to name the entity.
    facebook: "https://www.facebook.com/profile.php?id=61576517493433",
    instagram: "https://www.instagram.com/abk.trading",
    tiktok: "https://www.tiktok.com/@abk.trading",
  },
  hours: {
    weekdays: "Sat – Thu",
    weekdaysMorning: "10:00 – 13:00",
    weekdaysEvening: "16:00 – 22:00",
    friday: "Closed",
  },
} as const;
