export const services = [
  { id: 'hair', name: 'The Signature Cut', category: 'Hair ritual', duration: 60, price: 1800, image: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=1000&q=85', description: 'A considered cut, a nourishing wash and a finish made for you.' },
  { id: 'colour', name: 'Colour, Reimagined', category: 'Hair ritual', duration: 150, price: 5200, image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=85', description: 'Dimensional colour with a bespoke gloss and bond care.' },
  { id: 'facial', name: 'The Rose Quartz Facial', category: 'Skin ritual', duration: 75, price: 3200, image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=85', description: 'A restorative facial with sculpting massage and botanical actives.' },
  { id: 'henna', name: 'Modern Mehndi', category: 'Artistry', duration: 90, price: 2400, image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1000&q=85', description: 'Intricate, contemporary henna artistry for your occasion.' },
  { id: 'blowout', name: 'Silk Finish Blowout', category: 'Hair ritual', duration: 45, price: 1400, image: 'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=1000&q=85', description: 'Glossy movement, soft volume, and a finish that lasts.' },
  { id: 'brows', name: 'Brow & Lash Atelier', category: 'Artistry', duration: 50, price: 1600, image: 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=1000&q=85', description: 'Thoughtful shaping and definition, tailored to your features.' },
]

export const staff = [
  { id: 'aanya', name: 'Aanya Mehta', role: 'Creative Director · Hair', rating: '4.98', experience: '12 years', bio: 'Aanya brings a quietly artistic eye to every cut and colour. Her signature is effortless movement, thoughtful consultation, and hair that feels like you—only more so.', image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=85', services: ['hair', 'colour', 'blowout'] },
  { id: 'isha', name: 'Isha Kapoor', role: 'Skin Ritualist', rating: '4.96', experience: '9 years', bio: 'Rooted in skin science and guided by touch, Isha creates restorative facials that leave you luminous long after you leave the studio.', image: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=85', services: ['facial', 'brows'] },
  { id: 'zoya', name: 'Zoya Khan', role: 'Mehndi & Beauty Artist', rating: '4.99', experience: '8 years', bio: 'Zoya turns heritage into modern adornment. Her delicate henna work and eye for detail make every occasion feel personal.', image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=85', services: ['henna', 'brows'] },
]

export const reviews = [
  { quote: 'It felt less like an appointment and more like a little ceremony. I left feeling completely, unmistakably myself.', name: 'Rhea S.', detail: 'Colour, Reimagined' },
  { quote: 'The calmest hour of my month. Isha understood my skin before I even knew how to explain it.', name: 'Ananya P.', detail: 'Rose Quartz Facial' },
  { quote: 'Aanya gave me the most beautiful cut I have ever had. The entire studio is a world of its own.', name: 'Mira K.', detail: 'Signature Cut' },
]

export const money = (value: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value)
