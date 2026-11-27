class SalonUser {
  final String id;
  final String name;
  final String email;
  final String phone;

  const SalonUser({
    required this.id,
    required this.name,
    required this.email,
    this.phone = '',
  });

  factory SalonUser.fromJson(Map<String, dynamic> json) => SalonUser(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        email: json['email']?.toString() ?? '',
        phone: json['phone']?.toString() ?? '',
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'email': email,
        'phone': phone,
      };
}

class SalonService {
  final String id;
  final String name;
  final String category;
  final int duration;
  final int price;
  final String image;
  final String description;

  const SalonService({
    required this.id,
    required this.name,
    required this.category,
    required this.duration,
    required this.price,
    required this.image,
    required this.description,
  });

  factory SalonService.fromJson(Map<String, dynamic> json) => SalonService(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        category: json['category']?.toString() ?? '',
        duration: (json['duration'] as num?)?.toInt() ?? 60,
        price: (json['price'] as num?)?.toInt() ?? 0,
        image: json['image']?.toString() ?? '',
        description: json['description']?.toString() ?? '',
      );
}

class SalonStaff {
  final String id;
  final String name;
  final String role;
  final String rating;
  final String experience;
  final String bio;
  final String image;
  final List<String> services;

  const SalonStaff({
    required this.id,
    required this.name,
    required this.role,
    required this.rating,
    required this.experience,
    required this.bio,
    required this.image,
    required this.services,
  });

  factory SalonStaff.fromJson(Map<String, dynamic> json) => SalonStaff(
        id: json['id']?.toString() ?? '',
        name: json['name']?.toString() ?? '',
        role: json['role']?.toString() ?? '',
        rating: json['rating']?.toString() ?? '4.95',
        experience: json['experience']?.toString() ?? '',
        bio: json['bio']?.toString() ?? '',
        image: json['image']?.toString() ?? '',
        services: (json['services'] as List?)?.map((e) => e.toString()).toList() ?? const [],
      );
}

class SalonAppointment {
  final String id;
  final String ownerEmail;
  final String recipient;
  final String phone;
  final List<String> services;
  final String expert;
  final String date;
  final String time;
  final int total;
  final String status;

  const SalonAppointment({
    required this.id,
    required this.ownerEmail,
    required this.recipient,
    required this.phone,
    required this.services,
    required this.expert,
    required this.date,
    required this.time,
    required this.total,
    required this.status,
  });

  factory SalonAppointment.fromJson(Map<String, dynamic> json) => SalonAppointment(
        id: json['id']?.toString() ?? '',
        ownerEmail: json['ownerEmail']?.toString() ?? '',
        recipient: json['recipient']?.toString() ?? '',
        phone: json['phone']?.toString() ?? '',
        services: (json['services'] as List?)?.map((e) => e.toString()).toList() ?? const [],
        expert: json['expert']?.toString() ?? 'any',
        date: json['date']?.toString() ?? '',
        time: json['time']?.toString() ?? '',
        total: (json['total'] as num?)?.toInt() ?? 0,
        status: json['status']?.toString() ?? 'upcoming',
      );
}

const defaultServices = <SalonService>[
  SalonService(
    id: 'hair',
    name: 'The Signature Cut',
    category: 'Hair ritual',
    duration: 60,
    price: 1800,
    image: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=1000&q=85',
    description: 'A considered cut, a nourishing wash and a finish made for you.',
  ),
  SalonService(
    id: 'colour',
    name: 'Colour, Reimagined',
    category: 'Hair ritual',
    duration: 150,
    price: 5200,
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1000&q=85',
    description: 'Dimensional colour with a bespoke gloss and bond care.',
  ),
  SalonService(
    id: 'facial',
    name: 'The Rose Quartz Facial',
    category: 'Skin ritual',
    duration: 75,
    price: 3200,
    image: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=85',
    description: 'A restorative facial with sculpting massage and botanical actives.',
  ),
  SalonService(
    id: 'henna',
    name: 'Modern Mehndi',
    category: 'Artistry',
    duration: 90,
    price: 2400,
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=1000&q=85',
    description: 'Intricate, contemporary henna artistry for your occasion.',
  ),
  SalonService(
    id: 'blowout',
    name: 'Silk Finish Blowout',
    category: 'Hair ritual',
    duration: 45,
    price: 1400,
    image: 'https://images.unsplash.com/photo-1524250502761-1ac6f2e30d43?auto=format&fit=crop&w=1000&q=85',
    description: 'Glossy movement, soft volume, and a finish that lasts.',
  ),
  SalonService(
    id: 'brows',
    name: 'Brow & Lash Atelier',
    category: 'Artistry',
    duration: 50,
    price: 1600,
    image: 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?auto=format&fit=crop&w=1000&q=85',
    description: 'Thoughtful shaping and definition, tailored to your features.',
  ),
];

const defaultStaff = <SalonStaff>[
  SalonStaff(
    id: 'aanya',
    name: 'Aanya Mehta',
    role: 'Creative Director · Hair',
    rating: '4.98',
    experience: '12 years',
    bio: 'Aanya brings a quietly artistic eye to every cut and colour. Her signature is effortless movement, thoughtful consultation, and hair that feels like you—only more so.',
    image: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=85',
    services: ['hair', 'colour', 'blowout'],
  ),
  SalonStaff(
    id: 'isha',
    name: 'Isha Kapoor',
    role: 'Skin Ritualist',
    rating: '4.96',
    experience: '9 years',
    bio: 'Rooted in skin science and guided by touch, Isha creates restorative facials that leave you luminous long after you leave the studio.',
    image: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=85',
    services: ['facial', 'brows'],
  ),
  SalonStaff(
    id: 'zoya',
    name: 'Zoya Khan',
    role: 'Mehndi & Beauty Artist',
    rating: '4.99',
    experience: '8 years',
    bio: 'Zoya turns heritage into modern adornment. Her delicate henna work and eye for detail make every occasion feel personal.',
    image: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=85',
    services: ['henna', 'brows'],
  ),
];

