export const STATE_DISPLAY_NAMES = {
  rajasthan: 'Rajasthan',
  jaipur: 'Jaipur',
  delhi: 'Delhi / NCR',
  'uttar-pradesh': 'Uttar Pradesh',
  goa: 'Goa',
  kerala: 'Kerala',
  kashmir: 'Kashmir',
  'himachal-pradesh': 'Himachal Pradesh'
};

export const PACKAGE_IMAGES = {
  'golden-triangle-classic': 'https://upload.wikimedia.org/wikipedia/commons/4/47/Fatehpur_Sikri_042.JPG',
  'jaipur-same-day-sightseeing': 'https://upload.wikimedia.org/wikipedia/commons/7/77/Jaipur%2C_Jal_Mahal.jpg',
  'varanasi-ayodhya-spiritual-tour': '/images/home/varanasi-ghats.jpg',
  'royal-rajasthan-heritage': 'https://upload.wikimedia.org/wikipedia/commons/6/69/City_Palace%2C_Jaipur.jpg',
  'delhi-heritage-day-tour': '/images/cities/south-delhi-qutub.jpg',
  'agra-taj-same-day': 'https://upload.wikimedia.org/wikipedia/commons/8/8d/Agra_03-2016_16_Agra_Fort.jpg',
  'udaipur-lakes-escape': 'https://upload.wikimedia.org/wikipedia/commons/6/69/Udaipur_City_Palace.jpg',
  'desert-lakes-rajasthan': '/images/home/jaisalmer-desert.jpg',
  'himalayan-escape': '/images/home/himachal-manali.jpg',
  'kerala-backwaters': '/images/home/kerala-backwaters.jpg',
  'goa-coastal-escape': '/images/home/goa-beach.jpg',
  'kashmir-paradise-tour': '/images/home/kashmir-dal-lake.jpg'
};

export const buildCustomTripUrl = ({
  state,
  cities,
  days,
  nights,
  accommodation,
  vehicle,
  preferences
} = {}) => {
  const params = new URLSearchParams();
  if (state) params.set('state', state);
  if (cities) params.set('cities', cities);
  if (days) params.set('days', String(days));
  if (nights !== undefined && nights !== null) params.set('nights', String(nights));
  if (accommodation) params.set('accommodation', accommodation);
  if (vehicle) params.set('vehicle', vehicle);
  if (preferences) params.set('preferences', preferences);
  const query = params.toString();
  return query ? `/custom-trip?${query}` : '/custom-trip';
};

export const STATE_CONTENT = {
  rajasthan: {
    eyebrow: 'ROYAL HERITAGE · FORTS, HAVELIS & DESERT',
    heroImage: '/images/home/rajasthan-amber-fort.jpg',
    intro: 'Forts on ridgelines, painted havelis, desert dunes and lake palaces. Rajasthan is where Sawariya Tour and Travels began — we arrange multi-city chauffeur touring across the royal circuit along with comfortable hotel stay options.',
    bestTime: 'October – March',
    idealDuration: '5 – 8 Days',
    suggestedDays: 7,
    suggestedNights: 6,
    suggestedCitiesText: 'Jaipur, Jodhpur, Jaisalmer, Udaipur',
    defaultAccommodation: 'Standard Stay',
    recommendedVehicle: 'Toyota Innova Crysta',
    arrivalHubs: 'Jaipur · Udaipur · Jodhpur · Delhi NCR',
    travelTip: 'Start Amber Fort and Mehrangarh Fort early in the morning to avoid midday heat and enjoy calmer viewpoints.',
    highlights: [
      { title: 'Multi-City Royal Touring', copy: 'Connect Jaipur, Jodhpur, Jaisalmer, Udaipur, Pushkar and Ranthambore seamlessly in one private car.' },
      { title: 'Hotel & Heritage Stays', copy: 'Optional 3★ comfort hotels, 4★ boutique stays, palace heritage hotels and Sam desert camps arranged on request.' },
      { title: 'Private AC Chauffeur', copy: 'Experienced Rajasthan drivers who know scenic halts, fort parking, sunrise points and authentic local stops.' },
      { title: 'Flexible Pacing & Clear Quote', copy: 'Car-only or car-plus-hotel quotes itemized upfront with transparent tolls, permits and night charges.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / 3★ Stay', tag: 'Popular for families', copy: 'Clean, well-located city hotels near central sightseeing areas with breakfast options.' },
      { tier: 'Premium / 4★ Stay', tag: 'Balanced luxury', copy: 'Boutique havelis and modern 4-star hotels in Jaipur, Udaipur and Jodhpur with great hospitality.' },
      { tier: 'Heritage & Desert Camp', tag: 'Royal experience', copy: 'Restored palace properties, lakeside hotels and overnight Thar desert camps in Jaisalmer.' }
    ],
    sampleRoute: [
      { day: 'Day 1–2', title: 'Jaipur — The Pink City', detail: 'Amber Fort, Jal Mahal, Hawa Mahal, City Palace & Nahargarh sunset with hotel stay.' },
      { day: 'Day 3', title: 'Pushkar / Ajmer to Jodhpur', detail: 'Sacred Pushkar Lake & Brahma Temple en route to Jodhpur, overnight stay near the old city.' },
      { day: 'Day 4–5', title: 'Jodhpur & Jaisalmer Dunes', detail: 'Mehrangarh Fort, drive to Golden City, Jaisalmer Fort & evening desert camp stay.' },
      { day: 'Day 6–7', title: 'Udaipur Lakes & Departure', detail: 'Lake Pichola, City Palace, Saheliyon Ki Bari & hotel stay before departure transfer.' }
    ],
    relatedPackageSlugs: ['royal-rajasthan-heritage', 'desert-lakes-rajasthan', 'udaipur-lakes-escape', 'jaipur-same-day-sightseeing'],
    cities: {
      jaipur: {
        subtitle: 'The Pink City',
        description: 'Rajasthan’s capital pairs rose-coloured bazaars with hilltop forts, royal courtyards and lively evening dining.',
        image: '/images/home/jaipur-hawa-mahal.jpg',
        highlights: ['Hawa Mahal', 'Amber Fort', 'City Palace', 'Nahargarh Fort'],
        idealStay: '2 nights',
        hotelNote: 'Heritage havelis, 3★/4★ city hotels & luxury palaces available near Bani Park, C-Scheme and Amber Road.'
      },
      udaipur: {
        subtitle: 'City of Lakes',
        description: 'Marble palaces reflect across Lake Pichola in one of India’s most romantic and peaceful settings.',
        image: '/images/home/udaipur-lake-palace.jpg',
        highlights: ['City Palace', 'Lake Pichola', 'Jag Mandir', 'Sajjangarh Fort'],
        idealStay: '2 nights',
        hotelNote: 'Optional lakeside boutique stays, family resorts and heritage retreats overlooking Lake Pichola or Fateh Sagar.'
      },
      jodhpur: {
        subtitle: 'The Blue City',
        description: 'Indigo lanes spill below towering Mehrangarh Fort, surrounded by vibrant clock-tower spice markets.',
        image: '/images/home/jodhpur-blue-city.jpg',
        highlights: ['Mehrangarh Fort', 'Umaid Bhawan Palace', 'Jaswant Thada'],
        idealStay: '1–2 nights',
        hotelNote: 'Choose between fort-view boutique havelis in the old quarter or modern 4★ highway-accessible hotels.'
      },
      jaisalmer: {
        subtitle: 'The Golden City',
        description: 'A living sandstone fort rises above the Thar Desert, with golden dunes and sunset camel safaris nearby.',
        image: '/images/home/jaisalmer-desert.jpg',
        highlights: ['Jaisalmer Fort', 'Sam Sand Dunes', 'Patwon Ki Haveli'],
        idealStay: '2 nights',
        hotelNote: 'Split stays work best — one night in a golden-stone city hotel and one night in a desert camp.'
      },
      pushkar: {
        subtitle: 'Sacred Lake Town',
        description: 'A relaxed pilgrimage town known for its serene ghats, Brahma Temple and desert-edge Aravalli sunsets.',
        image: '/images/cities/pushkar-lake-ghats.jpg',
        highlights: ['Pushkar Lake', 'Brahma Temple', 'Savitri Temple'],
        idealStay: '1 night / day stop',
        hotelNote: 'Calm boutique resorts and lakeside guesthouses arranged as an overnight stop or easy Jaipur add-on.'
      },
      ajmer: {
        subtitle: 'Sufi & Aravalli Heritage',
        description: 'A historic pilgrimage hub offering Dargah Sharif visits, marble pavilions along Ana Sagar Lake and quick Pushkar access.',
        image: '/images/cities/ajmer-ana-sagar.jpg',
        highlights: ['Ajmer Sharif Dargah', 'Ana Sagar Lake', 'Adhai Din ka Jhonpra'],
        idealStay: 'Half day / 1 night',
        hotelNote: 'Convenient family hotels near the central city and lake road, ideal when combining Ajmer with Pushkar.'
      },
      'mount-abu': {
        subtitle: 'Rajasthan’s Hill Station',
        description: 'Cool Aravalli air, forested winding roads, boat rides on Nakki Lake and exquisitely carved Dilwara marble temples.',
        image: 'https://upload.wikimedia.org/wikipedia/commons/4/40/Nakki_lake_%2C_Mount_Abu%2C_Rajasthan.jpg',
        highlights: ['Dilwara Temples', 'Nakki Lake', 'Guru Shikhar'],
        idealStay: '1–2 nights',
        hotelNote: 'Hill-view resorts and peaceful family retreats available near Nakki Lake and Sunset Point.'
      },
      ranthambore: {
        subtitle: 'Tiger Safari Country',
        description: 'A thrilling wildlife escape pairing jungle safari zones with an ancient hilltop fort and tranquil lakes.',
        image: '/images/home/ranthambore-tiger.jpg',
        highlights: ['Ranthambore National Park', 'Ranthambore Fort', 'Padam Talao'],
        idealStay: '1–2 nights',
        hotelNote: 'Wildlife lodges, forest-edge cottages and 4★ resorts arranged alongside private transfer from Jaipur.'
      },
      bikaner: {
        subtitle: 'Desert Fort City',
        description: 'Famous for ornate red sandstone Junagarh Fort, historic havelis, spice bazaars and peaceful desert excursions.',
        image: 'https://upload.wikimedia.org/wikipedia/commons/6/66/Junagarh_Fort_%28inside_area%29.jpg',
        highlights: ['Junagarh Fort', 'Karni Mata Temple', 'Camel Research Centre'],
        idealStay: '1 night',
        hotelNote: 'Heritage mansion stays and clean transit hotels ideal between Jaipur and Jaisalmer.'
      }
    }
  },
  delhi: {
    eyebrow: 'CAPITAL GATEWAY · MONUMENTS, OLD CITY & NCR',
    heroImage: '/images/home/delhi-india-gate.jpg',
    intro: 'Trace Delhi’s layered history from grand imperial boulevards and UNESCO Mughal landmarks to Old Delhi’s bustling lanes and modern NCR districts. Travel across New Delhi, Old Delhi and South Delhi in one comfortable private car — with optional hotel stays and seamless extensions to Agra & Jaipur.',
    bestTime: 'October – March',
    idealDuration: '2 – 4 Days',
    suggestedDays: 3,
    suggestedNights: 2,
    suggestedCitiesText: 'New Delhi, Old Delhi, South Delhi',
    defaultAccommodation: 'Standard Stay',
    recommendedVehicle: 'Maruti Suzuki Ertiga',
    arrivalHubs: 'New Delhi · Connaught Place · South Delhi · NCR',
    travelTip: 'Combine New Delhi monuments in the morning with Old Delhi heritage lanes and Chandni Chowk later in the afternoon for smoother traffic flow.',
    highlights: [
      { title: 'Multi-Zone Delhi Touring', copy: 'Cover New Delhi, Old Delhi and South Delhi seamlessly without juggling multiple cabs or metro transfers.' },
      { title: 'Hotel Stay in Delhi / NCR', copy: 'Optional 3★, 4★ and 5★ hotel arrangements near Connaught Place, Karol Bagh or South Delhi.' },
      { title: 'Agra & Jaipur Extensions', copy: 'Easily extend your Delhi stay into a Taj Mahal same-day trip or the classic 5-day Golden Triangle tour.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / 3★ Hotels', tag: 'Great value', copy: 'Clean, well-connected stays near Karol Bagh, Paharganj or South Delhi with easy highway access.' },
      { tier: 'Premium / 4★ Hotels', tag: 'Business & family', copy: 'Spacious hotels near Connaught Place, South Delhi and Saket for comfortable city sightseeing.' },
      { tier: 'Luxury / 5★ Properties', tag: 'Signature stay', copy: 'Central Lutyens-area and diplomatic-enclave luxury hotels for international travellers and special trips.' }
    ],
    sampleRoute: [
      { day: 'Day 1', title: 'Arrival & New Delhi Landmarks', detail: 'Hotel pickup, India Gate, Rashtrapati Bhavan drive-past & Lodhi Gardens.' },
      { day: 'Day 2', title: 'Old Delhi & South Delhi Heritage', detail: 'Red Fort, Jama Masjid, Chandni Chowk, Raj Ghat, Humayun’s Tomb, Qutub Minar & Lotus Temple.' },
      { day: 'Day 3', title: 'Leisure / Optional Agra Extension', detail: 'Shopping & local dining, departure transfer — or add a private same-day Agra Taj Mahal excursion.' }
    ],
    relatedPackageSlugs: ['delhi-heritage-day-tour', 'golden-triangle-classic', 'agra-taj-same-day'],
    cities: {
      'new-delhi': {
        subtitle: 'Imperial Boulevards & Gardens',
        description: 'Tree-lined avenues lead past India Gate, Rashtrapati Bhavan, Humayun’s Tomb and tranquil Lodhi Gardens — perfect for unhurried private sightseeing.',
        image: '/images/home/delhi-india-gate.jpg',
        highlights: ['India Gate', 'Rashtrapati Bhavan', 'Humayun’s Tomb', 'Lodhi Gardens'],
        idealStay: '1–2 nights',
        hotelNote: 'Optional stays near Connaught Place, central New Delhi and South Delhi arranged with your car package.'
      },
      'old-delhi': {
        subtitle: 'Historic Walled City',
        description: 'Mughal grandeur meets vibrant bazaars at Red Fort, Jama Masjid, Chandni Chowk and Raj Ghat with doorstep chauffeur pickup and drop.',
        image: '/images/cities/old-delhi-red-fort.jpg',
        highlights: ['Red Fort', 'Jama Masjid', 'Chandni Chowk', 'Raj Ghat'],
        idealStay: 'Half / Full day',
        hotelNote: 'Most guests stay in central New Delhi or Aerocity while visiting Old Delhi comfortably by private car.'
      },
      'south-delhi': {
        subtitle: 'UNESCO Heritage & Modern Cafés',
        description: 'Home to towering Qutub Minar, the serene Lotus Temple, Mehrauli’s archaeological ruins and Hauz Khas Village overlooking green parklands.',
        image: '/images/cities/south-delhi-qutub.jpg',
        highlights: ['Qutub Minar', 'Lotus Temple', 'Hauz Khas Village', 'Mehrauli Park'],
        idealStay: '1 night / Full day',
        hotelNote: 'Boutique guesthouses and 4★ hotels near Saket, Greater Kailash and Hauz Khas available on request.'
      }
    }
  },
  'uttar-pradesh': {
    eyebrow: 'LIVING HERITAGE · TAJ MAHAL, TEMPLES & GHATS',
    heroImage: '/images/home/agra-taj-mahal.jpg',
    intro: 'Experience Mughal architectural wonders in Agra alongside India’s most sacred spiritual hubs — Varanasi, Ayodhya and Mathura-Vrindavan. We arrange smooth intercity travel with hotel stays suited for families and pilgrims.',
    bestTime: 'October – March',
    idealDuration: '4 – 6 Days',
    suggestedDays: 4,
    suggestedNights: 3,
    suggestedCitiesText: 'Varanasi, Ayodhya, Mathura, Agra',
    defaultAccommodation: 'Standard Stay',
    recommendedVehicle: 'Maruti Suzuki Ertiga',
    arrivalHubs: 'Agra · Varanasi · Ayodhya · Delhi NCR',
    travelTip: 'Visit the Taj Mahal right at sunrise for golden light and softer crowds, and reach Dashashwamedh Ghat 45 minutes early for the evening Ganga Aarti.',
    highlights: [
      { title: 'Spiritual & Heritage Circuit', copy: 'Combine Agra, Mathura-Vrindavan, Ayodhya, Prayagraj and Varanasi smoothly with one dedicated vehicle.' },
      { title: 'Hotel & Ghat-Side Stays', copy: 'Optional 3★/4★ hotels near temples, river ghats and Tajganj arranged according to family comfort.' },
      { title: 'Senior-Friendly Darshan Pacing', copy: 'Flexible departure times, gentle breaks and experienced drivers familiar with temple drop zones.' },
      { title: 'Clear Intercity Pricing', copy: 'No surprise charges — highway tolls, parking and state border permits are disclosed upfront.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / Pilgrim 3★', tag: 'Family friendly', copy: 'Clean, peaceful hotels close to Kashi Vishwanath corridor, Ram Janmabhoomi or Taj Mahal gates.' },
      { tier: 'Premium / 4★ Hotels', tag: 'Added comfort', copy: 'Modern properties with spacious family rooms and dining in Agra, Varanasi and Lucknow.' },
      { tier: 'Heritage & River-View', tag: 'Memorable stay', copy: 'Boutique ghat-view residences in Varanasi and Taj-view luxury stays in Agra on request.' }
    ],
    sampleRoute: [
      { day: 'Day 1', title: 'Varanasi Arrival & Ganga Aarti', detail: 'Pickup, hotel check-in & evening boat-view or ghat seating for Dashashwamedh Ganga Aarti.' },
      { day: 'Day 2', title: 'Kashi Vishwanath & Sarnath', detail: 'Morning temple darshan, Sarnath Buddhist complex & local silk bazaar with overnight stay.' },
      { day: 'Day 3–4', title: 'Prayagraj & Ayodhya Darshan', detail: 'Triveni Sangam stop, drive to Ayodhya, hotel stay, Ram Janmabhoomi & Saryu Ghat evening visit.' }
    ],
    relatedPackageSlugs: ['varanasi-ayodhya-spiritual-tour', 'agra-taj-same-day', 'golden-triangle-classic'],
    cities: {
      agra: {
        subtitle: 'City of the Taj Mahal',
        description: 'Witness the timeless Taj Mahal, red sandstone Agra Fort, sunset views from Mehtab Bagh and Fatehpur Sikri nearby.',
        image: '/images/home/agra-taj-mahal.jpg',
        highlights: ['Taj Mahal', 'Agra Fort', 'Fatehpur Sikri', 'Mehtab Bagh'],
        idealStay: '1 night / Same-day',
        hotelNote: 'Tajganj comfort hotels and Taj-view 4★/5★ properties available for sunrise visits.'
      },
      varanasi: {
        subtitle: 'The Eternal Spiritual City',
        description: 'Ancient river ghats, evening Ganga Aarti lamps, Kashi Vishwanath Temple and peaceful Sarnath create an unforgettable cultural journey.',
        image: '/images/home/varanasi-ghats.jpg',
        highlights: ['Kashi Vishwanath', 'Dashashwamedh Ghat', 'Sarnath'],
        idealStay: '2 nights',
        hotelNote: 'Choose calm heritage ghat-area stays or modern family hotels in Cantonment / Sigra.'
      },
      ayodhya: {
        subtitle: 'Sacred City on the Saryu',
        description: 'Visit the grand Ram Janmabhoomi temple, Hanuman Garhi and tranquil illuminated evening ghats along the Saryu River.',
        image: '/images/cities/ayodhya-ram-mandir.jpg',
        highlights: ['Ram Janmabhoomi', 'Hanuman Garhi', 'Saryu Ghat'],
        idealStay: '1–2 nights',
        hotelNote: 'Clean family hotels and comfortable dharamshala-style or 3★/4★ properties arranged near temple routes.'
      },
      mathura: {
        subtitle: 'Land of Krishna & Temples',
        description: 'Combine Shri Krishna Janmabhoomi in Mathura with Vrindavan’s Banke Bihari Temple and glowing evening architecture at Prem Mandir.',
        image: '/images/cities/mathura-prem-mandir.jpg',
        highlights: ['Krishna Janmabhoomi', 'Banke Bihari Temple', 'Prem Mandir'],
        idealStay: '1 night / Same-day',
        hotelNote: 'Ideal as a peaceful stopover between Delhi and Agra, with family hotel options in Vrindavan.'
      }
    }
  },
  goa: {
    eyebrow: 'COASTAL INDIA · BEACHES, FORTS & HERITAGE QUARTERS',
    heroImage: '/images/home/goa-beach.jpg',
    intro: 'Slow down by the Arabian Sea with golden beaches, Portuguese-era coastal forts, Old Goa churches and relaxed day drives between North and South Goa — complete with optional beach resort stays and private AC transfers.',
    bestTime: 'November – March',
    idealDuration: '3 – 5 Days',
    suggestedDays: 4,
    suggestedNights: 3,
    suggestedCitiesText: 'North Goa, South Goa',
    defaultAccommodation: 'Premium hotel',
    recommendedVehicle: 'Maruti Suzuki Swift Dzire',
    arrivalHubs: 'Panaji · North Goa · South Goa',
    travelTip: 'Explore North Goa’s lively forts and cafés one day, and save the next full day for Old Goa churches and South Goa’s serene sunset beaches.',
    highlights: [
      { title: 'North & South Goa in One Car', copy: 'Move effortlessly between Fort Aguada, Baga, Old Goa, Colva and Palolem without waiting for local taxis.' },
      { title: 'Beach Resort & Boutique Stays', copy: 'Optional 3★ beach-side hotels, 4★ family resorts and quiet South Goa retreats arranged on request.' },
      { title: 'Custom Pace for Couples & Groups', copy: 'Mix beaches, heritage lanes, spice plantations and sunset cruises on your own schedule.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / 3★ Beach Hotels', tag: 'Relaxed stay', copy: 'Clean hotels close to Calangute, Candolim or Colva with easy beach access.' },
      { tier: 'Premium / 4★ Resorts', tag: 'Family favourite', copy: 'Poolside resorts with spacious rooms in North or South Goa for a laid-back holiday.' },
      { tier: 'Luxury / Boutique Sea-View', tag: 'Special escape', copy: 'Peaceful coastal retreats and villa-style stays ideal for honeymoons and celebrations.' }
    ],
    sampleRoute: [
      { day: 'Day 1', title: 'Hotel Check-In & Coastal Sunset', detail: 'Resort pickup and an easy sunset walk along the beach.' },
      { day: 'Day 2', title: 'North Goa Forts & Beaches', detail: 'Fort Aguada lighthouse, Sinquerim, Calangute, Baga & Anjuna coastline with hotel stay.' },
      { day: 'Day 3–4', title: 'Old Goa & South Goa Escape', detail: 'Basilica of Bom Jesus, Colva & Palolem Beach serenity, followed by departure transfer.' }
    ],
    relatedPackageSlugs: ['goa-coastal-escape'],
    cities: {
      'north-goa': {
        subtitle: 'Coastal Forts & Lively Beaches',
        description: 'Weathered Portuguese ramparts at Fort Aguada, sandy stretches from Calangute to Anjuna, coastal cafés and golden sunset cliffs.',
        image: '/images/cities/north-goa-aguada.jpg',
        highlights: ['Fort Aguada', 'Baga Beach', 'Calangute', 'Anjuna'],
        idealStay: '2 nights',
        hotelNote: 'Beach-access hotels and boutique Candolim/Calangute resorts available on request.'
      },
      'south-goa': {
        subtitle: 'Calm Bays & Old Heritage',
        description: 'Quiet crescent beaches like Palolem and Colva paired with UNESCO Old Goa churches, leafy lanes and relaxed coastal dining.',
        image: '/images/home/goa-beach.jpg',
        highlights: ['Palolem Beach', 'Colva Beach', 'Basilica of Bom Jesus'],
        idealStay: '2 nights',
        hotelNote: 'Tranquil garden resorts, seaside cottages and 4★/5★ South Goa stays arranged with private transfers.'
      }
    }
  },
  kerala: {
    eyebrow: 'SOUTH INDIA · BACKWATERS, TEA HILLS & LAGOONS',
    heroImage: '/images/home/kerala-backwaters.jpg',
    intro: 'Journey from misty emerald tea plantations in Munnar to Alleppey’s palm-fringed canals and peaceful backwater houseboats — with private AC chauffeur transfers and handpicked hotel or houseboat stay options.',
    bestTime: 'September – March',
    idealDuration: '5 – 7 Days',
    suggestedDays: 6,
    suggestedNights: 5,
    suggestedCitiesText: 'Kochi, Munnar, Alleppey',
    defaultAccommodation: 'Premium hotel',
    recommendedVehicle: 'Toyota Innova Crysta',
    arrivalHubs: 'Kochi · Munnar · Alleppey',
    travelTip: 'Leave Kochi early for Munnar so you can enjoy roadside waterfalls, viewpoints and tea estates in crisp daylight.',
    highlights: [
      { title: 'Hills-to-Backwaters Touring', copy: 'Smooth scenic drives connecting Kochi, Munnar tea estates, and Alleppey’s quiet canals in one private vehicle.' },
      { title: 'Hill Resorts & Houseboat Stays', copy: 'Optional tea-garden resorts in Munnar and traditional Kerala houseboat stays in Alleppey arranged on request.' },
      { title: 'Ghat-Experienced Chauffeurs', copy: 'Steady, courteous drivers comfortable with winding Western Ghats roads and family pacing.' },
      { title: 'Flexible Nature Itineraries', copy: 'Add Thekkady spice gardens, Kovalam or Athirappilly waterfalls anytime through the Custom Trip Builder.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / 3★ Stay', tag: 'Value retreat', copy: 'Clean hill-town hotels and serene homestays close to Munnar viewpoints and Alleppey jetties.' },
      { tier: 'Premium / 4★ Resorts', tag: 'Most chosen', copy: 'Valley-view tea-estate resorts paired with a private deluxe houseboat experience.' },
      { tier: 'Luxury / Boutique Escape', tag: 'Honeymoon pick', copy: 'Infinity-pool hillside stays and premium AC houseboats with freshly cooked local meals.' }
    ],
    sampleRoute: [
      { day: 'Day 1–2', title: 'Kochi to Munnar Tea Hills', detail: 'Kochi hotel pickup, scenic waterfall drive up into Munnar & valley-view stay.' },
      { day: 'Day 3–4', title: 'Munnar Estates & Viewpoints', detail: 'Eravikulam National Park, Mattupetty Dam, tea museum & misty morning hill walks.' },
      { day: 'Day 5–6', title: 'Alleppey Backwaters & Drop', detail: 'Drive to Alleppey canals for an optional houseboat stay before returning to Kochi.' }
    ],
    relatedPackageSlugs: ['kerala-backwaters'],
    cities: {
      munnar: {
        subtitle: 'Misty Tea Plantations',
        description: 'Rolling emerald hills, cool mountain mist, winding tea-estate roads and Eravikulam’s sweeping Western Ghats vistas.',
        image: '/images/cities/munnar-tea-gardens.jpg',
        highlights: ['Tea Gardens', 'Eravikulam National Park', 'Mattupetty Dam'],
        idealStay: '2–3 nights',
        hotelNote: 'Tea-estate cottages, valley-view resorts and cozy family stays arranged on request.'
      },
      alleppey: {
        subtitle: 'Venice of the East',
        description: 'Calm palm-lined backwaters, traditional wooden kettuvallam houseboats, sunset paddy fields and unhurried coastal breezes.',
        image: '/images/home/kerala-backwaters.jpg',
        highlights: ['Backwater Houseboats', 'Alappuzha Beach', 'Vembanad Lake'],
        idealStay: '1–2 nights',
        hotelNote: 'Optional private deluxe houseboat overnight stay or peaceful waterfront resort rooms.'
      }
    }
  },
  kashmir: {
    eyebrow: 'HIMALAYAN SERENITY · DAL LAKE, MEADOWS & SNOW PEAKS',
    heroImage: '/images/home/kashmir-dal-lake.jpg',
    intro: 'Discover Srinagar’s Mughal gardens and serene Dal Lake waters alongside Gulmarg’s towering snow-capped slopes and pine forests. Travel comfortably with dedicated private chauffeurs and optional houseboat & valley hotel stays.',
    bestTime: 'March – October (Snow: Dec – Feb)',
    idealDuration: '4 – 6 Days',
    suggestedDays: 5,
    suggestedNights: 4,
    suggestedCitiesText: 'Srinagar, Gulmarg',
    defaultAccommodation: 'Premium hotel',
    recommendedVehicle: 'Toyota Innova Crysta',
    arrivalHubs: 'Srinagar · Gulmarg · Jammu',
    travelTip: 'Pre-plan Gondola cable-car slots in Gulmarg early, and reserve one peaceful evening on Dal Lake for golden hour views.',
    highlights: [
      { title: 'Lakes & Mountain Valleys', copy: 'Pair Srinagar’s Mughal gardens and old city comfortably with scenic day drives or overnight stays in Gulmarg.' },
      { title: 'Houseboat & Valley Hotel Stays', copy: 'Optional traditional Dal Lake houseboat stays plus cozy 3★/4★ heated mountain hotels on request.' },
      { title: 'Dedicated Mountain Chauffeurs', copy: 'Reliable local hill drivers who handle hotel pickups, scenic photo halts and weather-aware scheduling.' },
      { title: 'Transparent Seasonal Quotes', copy: 'Clear breakdown covering vehicle, stay tier options and permit notes before you confirm.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / 3★ Hotels', tag: 'Cozy value', copy: 'Warm, clean hotels in Srinagar Boulevard area and Gulmarg gateway towns.' },
      { tier: 'Houseboat + 4★ Stay', tag: 'Signature combo', copy: 'Experience one night on a classic carved cedarwood Dal Lake houseboat plus valley hotels.' },
      { tier: 'Luxury Mountain Resorts', tag: 'Alpine retreat', copy: 'Scenic 5★ resorts with Himalayan views, ideal for honeymoons and relaxed family holidays.' }
    ],
    sampleRoute: [
      { day: 'Day 1', title: 'Srinagar & Dal Lake', detail: 'Hotel or houseboat check-in & serene evening promenade along Dal Lake.' },
      { day: 'Day 2', title: 'Mughal Gardens & Old Srinagar', detail: 'Shankaracharya Temple, Nishat & Shalimar Gardens, craft bazaars and overnight stay.' },
      { day: 'Day 3–5', title: 'Gulmarg Alpine Meadows & Drop', detail: 'Drive through pine forests to Gulmarg slopes, Gondola viewpoint & Srinagar departure drop.' }
    ],
    relatedPackageSlugs: ['kashmir-paradise-tour'],
    cities: {
      srinagar: {
        subtitle: 'Lakes, Gardens & Houseboats',
        description: 'Snow-ringed Dal Lake, wooden houseboats, terraced Mughal gardens and Shankaracharya hilltop panoramas define Kashmir’s summer capital.',
        image: '/images/home/kashmir-dal-lake.jpg',
        highlights: ['Dal Lake', 'Mughal Gardens', 'Shankaracharya Temple'],
        idealStay: '2–3 nights',
        hotelNote: 'Mix classic Dal Lake houseboat stays with modern heated Boulevard Road hotels.'
      },
      gulmarg: {
        subtitle: 'Meadow of Flowers & Snow',
        description: 'Towering Himalayan peaks, pine-framed meadows, winter skiing slopes and the scenic Gondola cable car up to Apharwat.',
        image: '/images/cities/gulmarg-snow-valley.jpg',
        highlights: ['Gondola Ride', 'Apharwat Peak', 'Pine Meadows'],
        idealStay: '1–2 nights',
        hotelNote: 'Optional alpine cottages and mountain-view resorts arranged near the Gondola base.'
      }
    }
  },
  'himachal-pradesh': {
    eyebrow: 'MOUNTAIN ESCAPE · PINE FORESTS, VALLEYS & RIDGE TOWNS',
    heroImage: '/images/home/himachal-manali.jpg',
    intro: 'Take the scenic road through deodar pine forests, heritage ridge towns and snow-framed mountain valleys across Shimla and Manali — with experienced hill chauffeurs and comfortable valley-view hotel stay options.',
    bestTime: 'March – June & Oct – Jan',
    idealDuration: '5 – 7 Days',
    suggestedDays: 6,
    suggestedNights: 5,
    suggestedCitiesText: 'Shimla, Manali',
    defaultAccommodation: 'Standard Stay',
    recommendedVehicle: 'Toyota Innova Crysta',
    arrivalHubs: 'Chandigarh · Shimla · Manali · Delhi NCR',
    travelTip: 'Schedule intercity mountain drives between Shimla and Manali during daylight hours to enjoy river valleys and arrive comfortably before dusk.',
    highlights: [
      { title: 'Shimla & Manali Combined', copy: 'Travel comfortably from Chandigarh or Delhi across both iconic hill stations in one private hill-ready vehicle.' },
      { title: 'Mountain-View Hotel Stays', copy: 'Optional 3★/4★ valley-view hotels, pine cottages and cozy family resorts arranged in Shimla and Manali.' },
      { title: 'Hill-Experienced Chauffeurs', copy: 'Steady mountain drivers familiar with Solang Valley, Kufri, Atal Tunnel routes and safe driving pace.' },
      { title: 'Custom Stops Along the Way', copy: 'Add Kullu, Kasol, Dharamshala or Narkanda easily inside your tailored Himachal itinerary.' }
    ],
    hotelTiers: [
      { tier: 'Comfort / 3★ Hill Hotels', tag: 'Family friendly', copy: 'Warm, accessible hotels near Mall Road, Shimla and peaceful Manali suburbs.' },
      { tier: 'Premium / 4★ Valley Resorts', tag: 'Best views', copy: 'Balcony-view mountain properties overlooking pine ridges and river valleys.' },
      { tier: 'Boutique Pine Cottages', tag: 'Couples & groups', copy: 'Cozy hillside retreats ideal for honeymoons, winter trips and extended stays.' }
    ],
    sampleRoute: [
      { day: 'Day 1–2', title: 'Shimla Ridge & Kufri', detail: 'Pickup from Chandigarh/Delhi, drive into Shimla, Mall Road, The Ridge & Kufri excursion.' },
      { day: 'Day 3', title: 'Scenic Drive to Manali', detail: 'Daytime river-valley journey via Kullu with photo stops & hotel check-in at Manali.' },
      { day: 'Day 4–6', title: 'Manali Valleys & Departure', detail: 'Hadimba Temple, Solang Valley / Rohtang excursion (seasonal) and smooth return transfer.' }
    ],
    relatedPackageSlugs: ['himalayan-escape'],
    cities: {
      shimla: {
        subtitle: 'Historic Ridge & Pine Hills',
        description: 'Overlooking layered Himalayan peaks, Shimla pairs heritage Christ Church and The Ridge promenade with nearby Kufri forest views.',
        image: 'https://commons.wikimedia.org/wiki/Special:FilePath/Christ_Church_Shimla.jpg?width=1200',
        highlights: ['The Ridge', 'Mall Road', 'Kufri', 'Christ Church'],
        idealStay: '2 nights',
        hotelNote: 'Optional heritage town hotels and peaceful forest-view resorts near Kufri & Mashobra.'
      },
      manali: {
        subtitle: 'Snow Peaks & Alpine Valleys',
        description: 'Surrounded by deodar forests and the Beas River, Manali opens up to Solang Valley adventures, Hadimba Temple and high mountain passes.',
        image: '/images/home/himachal-manali.jpg',
        highlights: ['Solang Valley', 'Rohtang Pass', 'Hadimba Temple'],
        idealStay: '3 nights',
        hotelNote: 'Choose river-view cottages, family resorts or cozy boutique stays near Old Manali & Mall Road.'
      }
    }
  }
};

// Reuse Rajasthan's Jaipur details cleanly if someone visits /explore/jaipur directly
STATE_CONTENT.jaipur = {
  ...STATE_CONTENT.rajasthan,
  eyebrow: 'THE PINK CITY · FORTS, PALACES & BAZAARS',
  heroImage: '/images/home/jaipur-hawa-mahal.jpg',
  intro: 'Discover Jaipur — our home base — with private chauffeur sightseeing across Amber Fort, Hawa Mahal, City Palace, Jal Mahal and Nahargarh Fort, plus optional heritage hotel stays and easy day trips to Pushkar, Ajmer or Agra.',
  idealDuration: '1 – 3 Days',
  suggestedDays: 2,
  suggestedNights: 1,
  suggestedCitiesText: 'Jaipur',
  relatedPackageSlugs: ['jaipur-same-day-sightseeing', 'golden-triangle-classic', 'royal-rajasthan-heritage'],
  cities: {
    jaipur: STATE_CONTENT.rajasthan.cities.jaipur
  }
};
