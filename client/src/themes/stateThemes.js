export const STATE_THEMES = {
  'all-india': {
    id: 'all-india',
    name: 'All India',
    themeName: 'Private Journeys',
    tagline: 'Discover royal India at your own pace',
    heroGradient: 'linear-gradient(135deg, #0F172A 0%, #17243A 55%, #34445B 100%)',
    colors: { primary: '#0F172A', secondary: '#F3EFE6', accent: '#C8A45D', bg: '#FAF8F3', surface: '#FFFFFF', text: '#1A1A18', muted: '#615E58' },
    fonts: { heading: "'Cormorant Garamond', 'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: []
  },
  rajasthan: {
    id: 'rajasthan',
    name: 'Rajasthan',
    themeName: 'Royal Heritage',
    tagline: 'Forts, Havelis, Desert Landscapes & Chauffeur-Driven Royal Circuits',
    heroGradient: 'linear-gradient(135deg, #1E120C 0%, #5A2B14 55%, #8B451F 100%)',
    colors: { primary: '#8B451F', secondary: '#F4E5C5', accent: '#D6A84B', bg: '#FAF7F2', surface: '#FFFFFF', text: '#1A1614', muted: '#5C534B' },
    fonts: { heading: "'Cormorant Garamond', 'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'jaipur', name: 'Jaipur', attractions: ['Hawa Mahal', 'Amber Fort', 'City Palace', 'Nahargarh Fort', 'Jal Mahal'] },
      { id: 'udaipur', name: 'Udaipur', attractions: ['City Palace', 'Lake Pichola', 'Jag Mandir', 'Sajjangarh Fort'] },
      { id: 'jodhpur', name: 'Jodhpur', attractions: ['Mehrangarh Fort', 'Umaid Bhawan Palace', 'Jaswant Thada'] },
      { id: 'jaisalmer', name: 'Jaisalmer', attractions: ['Jaisalmer Fort', 'Sam Sand Dunes', 'Patwon Ki Haveli'] },
      { id: 'pushkar', name: 'Pushkar', attractions: ['Pushkar Lake', 'Brahma Temple', 'Savitri Temple'] },
      { id: 'ajmer', name: 'Ajmer', attractions: ['Ajmer Sharif Dargah', 'Ana Sagar Lake', 'Adhai Din ka Jhonpra'] },
      { id: 'mount-abu', name: 'Mount Abu', attractions: ['Dilwara Temples', 'Nakki Lake', 'Guru Shikhar'] },
      { id: 'ranthambore', name: 'Ranthambore', attractions: ['Ranthambore National Park', 'Ranthambore Fort', 'Padam Talao'] },
      { id: 'bikaner', name: 'Bikaner', attractions: ['Junagarh Fort', 'Karni Mata Temple', 'National Research Centre on Camel'] }
    ]
  },
  jaipur: {
    id: 'jaipur',
    name: 'Jaipur',
    themeName: 'The Pink City',
    tagline: 'Discover Jaipur — the Pink City',
    heroGradient: 'linear-gradient(135deg, #3B1821 0%, #762E3C 55%, #A94E5D 100%)',
    colors: { primary: '#762E3C', secondary: '#F6E6E4', accent: '#E78B82', bg: '#FCF7F5', surface: '#FFFFFF', text: '#281A1A', muted: '#685455' },
    fonts: { heading: "'Cormorant Garamond', 'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'jaipur', name: 'Jaipur', attractions: ['Hawa Mahal', 'Amber Fort', 'City Palace', 'Jal Mahal'] }
    ]
  },
  delhi: {
    id: 'delhi',
    name: 'Delhi / NCR',
    themeName: 'Capital Gateway',
    tagline: 'Heritage Monuments & Golden Triangle Start',
    heroGradient: 'linear-gradient(135deg, #191314 0%, #4E181A 55%, #7A2021 100%)',
    colors: { primary: '#7A2021', secondary: '#F3ECE4', accent: '#C89B3C', bg: '#FAF7F4', surface: '#FFFFFF', text: '#1C1917', muted: '#57534E' },
    fonts: { heading: "'Cormorant Garamond', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'new-delhi', name: 'New Delhi', attractions: ['India Gate', 'Rashtrapati Bhavan', 'Humayun’s Tomb', 'Lodhi Gardens'] },
      { id: 'old-delhi', name: 'Old Delhi', attractions: ['Red Fort', 'Jama Masjid', 'Chandni Chowk', 'Raj Ghat'] },
      { id: 'south-delhi', name: 'South Delhi & Mehrauli', attractions: ['Qutub Minar', 'Lotus Temple', 'Hauz Khas Village', 'Mehrauli Archaeological Park'] }
    ]
  },
  'uttar-pradesh': {
    id: 'uttar-pradesh',
    name: 'Uttar Pradesh',
    themeName: 'Cultural Heritage',
    tagline: 'Taj Mahal, Sacred Ghats, Temples & Spiritual Circuits',
    heroGradient: 'linear-gradient(135deg, #1F1013 0%, #572128 55%, #8F4A23 100%)',
    colors: { primary: '#702E35', secondary: '#F5E9D5', accent: '#C47A32', bg: '#FCF7EE', surface: '#FFFFFF', text: '#231618', muted: '#614D4F' },
    fonts: { heading: "'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'agra', name: 'Agra', attractions: ['Taj Mahal', 'Agra Fort', 'Fatehpur Sikri', 'Mehtab Bagh'] },
      { id: 'varanasi', name: 'Varanasi', attractions: ['Kashi Vishwanath', 'Dashashwamedh Ghat', 'Sarnath'] },
      { id: 'ayodhya', name: 'Ayodhya', attractions: ['Ram Janmabhoomi', 'Hanuman Garhi', 'Saryu Ghat'] },
      { id: 'mathura', name: 'Mathura & Vrindavan', attractions: ['Krishna Janmabhoomi', 'Banke Bihari Temple', 'Prem Mandir'] }
    ]
  },
  goa: {
    id: 'goa',
    name: 'Goa',
    themeName: 'Tropical Escape',
    tagline: 'Sun-Kissed Beaches, Coastal Breeze & Relaxed Holidays',
    heroGradient: 'linear-gradient(135deg, #0B3736 0%, #117572 55%, #16A6A1 100%)',
    colors: { primary: '#0E7774', secondary: '#E6F7F6', accent: '#FF8066', bg: '#FFF8EF', surface: '#FFFFFF', text: '#122626', muted: '#4A6363' },
    fonts: { heading: "'Inter', system-ui, sans-serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'north-goa', name: 'North Goa', attractions: ['Baga Beach', 'Aguada Fort', 'Calangute', 'Anjuna'] },
      { id: 'south-goa', name: 'South Goa', attractions: ['Palolem Beach', 'Colva Beach', 'Basilica of Bom Jesus'] }
    ]
  },
  kerala: {
    id: 'kerala',
    name: 'Kerala',
    themeName: 'Nature Retreat',
    tagline: 'Tranquil Backwaters, Tea Gardens & Lush Greenery',
    heroGradient: 'linear-gradient(135deg, #102419 0%, #234733 55%, #315C43 100%)',
    colors: { primary: '#315C43', secondary: '#E7EFE3', accent: '#A6B88A', bg: '#F3EBDD', surface: '#FFFFFF', text: '#17261D', muted: '#4E6356' },
    fonts: { heading: "'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'munnar', name: 'Munnar', attractions: ['Tea Gardens', 'Eravikulam National Park', 'Mattupetty Dam'] },
      { id: 'alleppey', name: 'Alleppey', attractions: ['Backwater Houseboats', 'Alappuzha Beach'] }
    ]
  },
  kashmir: {
    id: 'kashmir',
    name: 'Kashmir',
    themeName: 'Himalayan Luxury',
    tagline: 'Alpine Lakes, Snow Peaks & Peaceful Valleys',
    heroGradient: 'linear-gradient(135deg, #0E1B26 0%, #1E374C 55%, #3B698A 100%)',
    colors: { primary: '#263F55', secondary: '#E0EEF5', accent: '#A8D5E8', bg: '#EAF3F7', surface: '#FFFFFF', text: '#13202B', muted: '#485E70' },
    fonts: { heading: "'Cormorant Garamond', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'srinagar', name: 'Srinagar', attractions: ['Dal Lake', 'Mughal Gardens', 'Shankaracharya Temple'] },
      { id: 'gulmarg', name: 'Gulmarg', attractions: ['Gondola Ride', 'Apharwat Peak'] }
    ]
  },
  'himachal-pradesh': {
    id: 'himachal-pradesh',
    name: 'Himachal Pradesh',
    themeName: 'Mountain Escape',
    tagline: 'Pine Forests, Valleys & Scenic Hill Stations',
    heroGradient: 'linear-gradient(135deg, #13241C 0%, #264537 55%, #345B49 100%)',
    colors: { primary: '#345B49', secondary: '#C5D6CC', accent: '#7D9E8B', bg: '#E9E4D9', surface: '#FFFFFF', text: '#192620', muted: '#4B5E54' },
    fonts: { heading: "'Playfair Display', Georgia, serif", body: "'Inter', system-ui, sans-serif" },
    cities: [
      { id: 'shimla', name: 'Shimla', attractions: ['The Ridge', 'Mall Road', 'Kufri'] },
      { id: 'manali', name: 'Manali', attractions: ['Solang Valley', 'Rohtang Pass', 'Hadimba Temple'] }
    ]
  }
};
