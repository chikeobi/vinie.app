import type { CarDetails } from '@/services/vinService';

export type MockComparableCar = {
    name: string;
    miles: string;
    price: string;
};

export type MockResultDetails = {
    id: string;
    car: CarDetails;
    performanceItems: Array<{ label: string; value: string }>;
    features: string[];
    highlights: string[];
    warrantyLeft: string[];
    vehicleHistory: Array<{ label: string; value: string }>;
    similarCars: MockComparableCar[];
    marketChartLabel: string;
};

type MockSeed = {
    id: string;
    car: CarDetails;
    performanceItems: Array<{ label: string; value: string }>;
    features: string[];
    highlights: string[];
    warrantyLeft: string[];
    vehicleHistory: Array<{ label: string; value: string }>;
    similarCars: MockComparableCar[];
    marketChartLabel: string;
};

export const HOME_PINNED_MOCK_RESULT_ID = 'porsche-911-gt3-rs';

const createMockResult = (seed: MockSeed): MockResultDetails => seed;

export const MOCK_RESULTS: Record<string, MockResultDetails> = {
    [HOME_PINNED_MOCK_RESULT_ID]: createMockResult({
        id: HOME_PINNED_MOCK_RESULT_ID,
        car: {
            vin: 'WP0AF2A99PS273911',
            year: 2023,
            make: 'Porsche',
            model: '911 GT3 RS',
            trim: 'Weissach Package',
            mileage: '12,450 miles',
            engine: '4.0L naturally aspirated flat-six',
            horsepower: '518 hp',
            torque: '342 lb-ft',
            transmission: '7-speed PDK dual-clutch',
            drivetrain: 'Rear-wheel drive',
            towingCapacity: 'Not rated for towing',
            wheelSize: '20"/21" forged magnesium wheels',
            extColor: 'Guards Red',
            intColor: 'Black leather / Race-Tex',
            warranty: 'Factory coverage through 2027 or 50,000 miles',
            engineType: 'Premium unleaded',
            tankSize: '16.9-gallon tank',
            fuelGrade: 'Premium unleaded',
            mpg: '15 city / 19 hwy',
            marketPrice: '$295,000',
            daysInStock: 9,
            similarInStock: 3,
            similarInArea: 7,
            imageUrl: 'https://cdn.motor1.com/images/mgl/KbbV9/s3/2023-porsche-911-gt3-rs.jpg',
            features: [
                'Weissach Package with exposed carbon-fiber components',
                'Front axle lift system for easier real-world driving',
                'Porsche Ceramic Composite Brakes (PCCB)',
                'Adaptive sport seats with Race-Tex interior trim',
                'Track telemetry and configurable drive modes',
                'Carbon-fiber hood, roof, and aero elements',
            ],
        },
        performanceItems: [
            { label: 'Engine', value: '4.0L naturally aspirated flat-six' },
            { label: 'Horsepower', value: '518 hp' },
            { label: 'Torque', value: '342 lb-ft' },
            { label: 'Transmission', value: '7-speed PDK dual-clutch' },
            { label: 'Drivetrain', value: 'Rear-wheel drive' },
            { label: '0-60 mph', value: '3.0 seconds' },
            { label: 'Top Speed', value: '184 mph' },
            { label: 'Track Focus', value: 'Active aero + track-tuned chassis' },
        ],
        features: [
            'Weissach Package with exposed carbon-fiber components',
            'Front axle lift system for easier real-world driving',
            'Porsche Ceramic Composite Brakes (PCCB)',
            'Adaptive sport seats with Race-Tex interior trim',
            'Track telemetry and configurable drive modes',
            'Carbon-fiber hood, roof, and aero elements',
        ],
        highlights: [
            'Naturally aspirated GT engine gives buyers an emotional, collector-grade story right away.',
            'Weissach Package separates this car from a standard GT3 RS and justifies the premium position.',
            'Low-mileage exotic with factory warranty remaining makes the ownership story much easier.',
            'Front axle lift helps counter the “too extreme for real roads” objection.',
        ],
        warrantyLeft: [
            'Factory limited warranty active through March 2027 or 50,000 miles',
            'Porsche roadside assistance coverage still active',
            'Certified service inspection completed prior to listing',
        ],
        vehicleHistory: [
            { label: 'Title', value: 'Clean title' },
            { label: 'Accident', value: 'No accident reported' },
            { label: 'Owner(s)', value: 'One-owner vehicle' },
            { label: 'Origin', value: 'Southern California allocation car' },
        ],
        similarCars: [
            { name: '2023 Porsche 911 GT3 RS', miles: '18k miles', price: '$302,500' },
            { name: '2024 Porsche 911 GT3', miles: '4k miles', price: '$287,900' },
            { name: '2022 Porsche 911 Turbo S', miles: '15k miles', price: '$284,500' },
        ],
        marketChartLabel: 'GT3 RS pricing trend: limited supply is keeping values strong in this segment.',
    }),
    'porsche-taycan-4s': createMockResult({
        id: 'porsche-taycan-4s',
        car: {
            vin: 'WP0AB2Y19MSA35241',
            year: 2021,
            make: 'Porsche',
            model: 'Taycan 4S',
            trim: 'Performance Battery Plus',
            mileage: '38,200 miles',
            engine: 'Dual permanent-magnet electric motors',
            horsepower: '562 hp overboost',
            torque: '479 lb-ft',
            transmission: '2-speed rear transmission',
            drivetrain: 'All-wheel drive',
            towingCapacity: 'Not rated for towing',
            wheelSize: '20" Taycan Turbo Aero wheels',
            extColor: 'Volcano Grey Metallic',
            intColor: 'Black leather',
            warranty: 'Battery warranty through 2029 or 100,000 miles',
            engineType: 'Electric',
            tankSize: '93.4 kWh Performance Battery Plus',
            fuelGrade: 'N/A',
            mpg: '68 MPGe combined',
            marketPrice: '$74,500',
            daysInStock: 67,
            similarInStock: 2,
            similarInArea: 8,
            imageUrl: 'https://cdn.motor1.com/images/mgl/8AnxV/s3/2021-porsche-taycan-4s.jpg',
            features: [
                'Performance Battery Plus',
                'Full paint-protection film already installed',
                'Adaptive air suspension',
                'Passenger display and premium audio',
            ],
        },
        performanceItems: [
            { label: 'Powertrain', value: 'Dual electric motors' },
            { label: 'Horsepower', value: '562 hp overboost' },
            { label: 'Drivetrain', value: 'All-wheel drive' },
            { label: '0-60 mph', value: '3.8 seconds' },
            { label: 'Battery', value: '93.4 kWh Performance Battery Plus' },
            { label: 'Charging', value: '800-volt architecture' },
        ],
        features: [
            'Performance Battery Plus',
            'Full paint-protection film already installed',
            'Adaptive air suspension',
            'Passenger display and premium audio',
        ],
        highlights: [
            'Battery warranty is still a strong value anchor for hesitant EV buyers.',
            'Full PPF is a real ownership-cost differentiator compared with similar comps.',
            'Use the Porsche badge plus AWD stability story against Model S shoppers.',
        ],
        warrantyLeft: [
            'High-voltage battery warranty active through 2029',
            'Recent software campaign already completed',
            'Fast-charge hardware inspected and tested',
        ],
        vehicleHistory: [
            { label: 'Title', value: 'Clean title' },
            { label: 'Accident', value: 'Minor cosmetic claim only' },
            { label: 'Owner(s)', value: 'Two-owner vehicle' },
            { label: 'Origin', value: 'California vehicle' },
        ],
        similarCars: [
            { name: '2021 Porsche Taycan 4S', miles: '41k miles', price: '$69,000' },
            { name: '2021 Audi e-tron GT', miles: '29k miles', price: '$72,800' },
            { name: '2022 Tesla Model S', miles: '37k miles', price: '$75,400' },
        ],
        marketChartLabel: 'Local Taycan pricing softened this week after two lower-mile comps moved down.',
    }),
    'bmw-m3-competition': createMockResult({
        id: 'bmw-m3-competition',
        car: {
            vin: 'WBS43AY09NFK22314',
            year: 2022,
            make: 'BMW',
            model: 'M3 Competition',
            trim: 'xDrive Sedan',
            mileage: '22,100 miles',
            engine: '3.0L twin-turbo inline-six',
            horsepower: '503 hp',
            torque: '479 lb-ft',
            transmission: '8-speed automatic',
            drivetrain: 'All-wheel drive',
            towingCapacity: 'Not rated for towing',
            wheelSize: '19"/20" forged wheels',
            extColor: 'Brooklyn Grey Metallic',
            intColor: 'Black Merino leather',
            warranty: 'Factory coverage through 2026 or 50,000 miles',
            engineType: 'Premium unleaded',
            tankSize: '15.6-gallon tank',
            fuelGrade: 'Premium unleaded',
            mpg: '16 city / 22 hwy',
            marketPrice: '$62,900',
            daysInStock: 45,
            similarInStock: 1,
            similarInArea: 5,
            imageUrl: 'https://cdn.motor1.com/images/mgl/9mJ9R/s3/2021-bmw-m3-competition.jpg',
            features: [
                'Competition xDrive package',
                'Carbon bucket seats',
                'Adaptive M suspension',
                'M Drive Professional setup',
            ],
        },
        performanceItems: [
            { label: 'Engine', value: '3.0L twin-turbo inline-six' },
            { label: 'Horsepower', value: '503 hp' },
            { label: 'Torque', value: '479 lb-ft' },
            { label: 'Transmission', value: '8-speed automatic' },
            { label: 'Drivetrain', value: 'xDrive AWD' },
            { label: '0-60 mph', value: '3.4 seconds' },
        ],
        features: [
            'Competition xDrive package',
            'Carbon bucket seats',
            'Adaptive M suspension',
            'M Drive Professional setup',
        ],
        highlights: [
            'xDrive is the strongest differentiator against nearby rear-wheel-drive comps.',
            'Carbon buckets and Brooklyn Grey spec help justify premium positioning.',
            'Reps need to sell year-round usability, not just acceleration.',
        ],
        warrantyLeft: [
            'BMW factory coverage still active',
            'Brake service completed this quarter',
            'Tire tread measurement documented',
        ],
        vehicleHistory: [
            { label: 'Title', value: 'Clean title' },
            { label: 'Accident', value: 'No accident reported' },
            { label: 'Owner(s)', value: 'One-owner vehicle' },
            { label: 'Origin', value: 'Pacific Northwest vehicle' },
        ],
        similarCars: [
            { name: '2022 BMW M3 Competition', miles: '24k miles', price: '$59,900' },
            { name: '2021 BMW M4 Competition', miles: '18k miles', price: '$61,400' },
            { name: '2022 Audi RS5 Sportback', miles: '20k miles', price: '$58,700' },
        ],
        marketChartLabel: 'M3 Competition pricing is compressing; equipment story matters more than ever.',
    }),
    'lexus-gx-460-premium': createMockResult({
        id: 'lexus-gx-460-premium',
        car: {
            vin: 'JTJAM7BX1P5372218',
            year: 2023,
            make: 'Lexus',
            model: 'GX 460',
            trim: 'Premium',
            mileage: '18,900 miles',
            engine: '4.6L V8',
            horsepower: '301 hp',
            torque: '329 lb-ft',
            transmission: '6-speed automatic',
            drivetrain: 'Full-time 4WD',
            towingCapacity: '6,500 lbs',
            wheelSize: '18" alloy wheels',
            extColor: 'Starfire Pearl',
            intColor: 'Sepia leather',
            warranty: 'Factory coverage through 2028 or 70,000 miles',
            engineType: 'Premium unleaded',
            tankSize: '23-gallon tank',
            fuelGrade: 'Premium unleaded',
            mpg: '15 city / 19 hwy',
            marketPrice: '$58,400',
            daysInStock: 14,
            similarInStock: 4,
            similarInArea: 11,
            imageUrl: 'https://cdn.motor1.com/images/mgl/lE9R4/s3/2022-lexus-gx-460-black-line.jpg',
            features: [
                'Premium package with heated and ventilated seats',
                'Navigation and Lexus Safety System+',
                'Third-row seating',
                'KDSS off-road hardware',
            ],
        },
        performanceItems: [
            { label: 'Engine', value: '4.6L V8' },
            { label: 'Horsepower', value: '301 hp' },
            { label: 'Drivetrain', value: 'Full-time 4WD' },
            { label: 'Towing', value: '6,500 lbs' },
            { label: 'Third Row', value: 'Standard seating' },
            { label: 'Reputation', value: 'Legendary reliability' },
        ],
        features: [
            'Premium package with heated and ventilated seats',
            'Navigation and Lexus Safety System+',
            'Third-row seating',
            'KDSS off-road hardware',
        ],
        highlights: [
            'Lexus reliability and resale remain the main closing levers.',
            'V8 plus body-on-frame story separates it from crossover alternatives.',
            'This unit holds gross when reps do not let it become a payment-only deal.',
        ],
        warrantyLeft: [
            'Powertrain coverage remaining',
            'Service records available in file',
            'Certified inspection completed at intake',
        ],
        vehicleHistory: [
            { label: 'Title', value: 'Clean title' },
            { label: 'Accident', value: 'No accident reported' },
            { label: 'Owner(s)', value: 'One-owner vehicle' },
            { label: 'Origin', value: 'Texas vehicle' },
        ],
        similarCars: [
            { name: '2023 Lexus GX 460 Premium', miles: '20k miles', price: '$57,300' },
            { name: '2022 Toyota 4Runner Limited', miles: '22k miles', price: '$46,900' },
            { name: '2023 Chevrolet Tahoe LT', miles: '24k miles', price: '$59,800' },
        ],
        marketChartLabel: 'GX demand remains healthy when the reliability story is led early.',
    }),
    'mercedes-gle-450': createMockResult({
        id: 'mercedes-gle-450',
        car: {
            vin: '4JGFB5KB5RB102741',
            year: 2024,
            make: 'Mercedes-Benz',
            model: 'GLE 450',
            trim: '4MATIC SUV',
            mileage: '6,800 miles',
            engine: '3.0L turbo inline-six mild hybrid',
            horsepower: '375 hp',
            torque: '369 lb-ft',
            transmission: '9-speed automatic',
            drivetrain: 'All-wheel drive',
            towingCapacity: '7,700 lbs',
            wheelSize: '21" AMG multi-spoke wheels',
            extColor: 'Polar White',
            intColor: 'Macchiato beige',
            warranty: 'Factory coverage through 2028 or 50,000 miles',
            engineType: 'Premium unleaded',
            tankSize: '22.5-gallon tank',
            fuelGrade: 'Premium unleaded',
            mpg: '20 city / 25 hwy',
            marketPrice: '$71,200',
            daysInStock: 6,
            similarInStock: 3,
            similarInArea: 9,
            imageUrl: 'https://cdn.motor1.com/images/mgl/1Zx9p/s3/2024-mercedes-benz-gle-450.jpg',
            features: [
                'Third-row seating package',
                'MBUX panoramic display',
                'Driver assistance package',
                'Premium audio and surround cameras',
            ],
        },
        performanceItems: [
            { label: 'Engine', value: '3.0L turbo inline-six mild hybrid' },
            { label: 'Horsepower', value: '375 hp' },
            { label: 'Torque', value: '369 lb-ft' },
            { label: 'Transmission', value: '9-speed automatic' },
            { label: 'Drivetrain', value: '4MATIC AWD' },
            { label: 'Towing', value: '7,700 lbs' },
        ],
        features: [
            'Third-row seating package',
            'MBUX panoramic display',
            'Driver assistance package',
            'Premium audio and surround cameras',
        ],
        highlights: [
            'Fresh luxury inventory gets the best engagement when the tech story is front-loaded.',
            'Third-row flexibility matters for family buyers moving up from an X5 or Q7.',
            'Low-mile example with current styling makes it an easy showroom stop.',
        ],
        warrantyLeft: [
            'Factory bumper-to-bumper coverage remaining',
            'Mercedes service interval reset completed',
            'CPO eligibility review pending',
        ],
        vehicleHistory: [
            { label: 'Title', value: 'Clean title' },
            { label: 'Accident', value: 'No accident reported' },
            { label: 'Owner(s)', value: 'Corporate demo vehicle' },
            { label: 'Origin', value: 'Dealer trade' },
        ],
        similarCars: [
            { name: '2024 Mercedes-Benz GLE 450', miles: '9k miles', price: '$72,900' },
            { name: '2024 BMW X5 xDrive40i', miles: '7k miles', price: '$70,500' },
            { name: '2024 Audi Q7 55 TFSI', miles: '11k miles', price: '$69,800' },
        ],
        marketChartLabel: 'Fresh GLE inventory still commands attention when the feature stack is sold correctly.',
    }),
    'ford-ranger-lariat': createMockResult({
        id: 'ford-ranger-lariat',
        car: {
            vin: '1FTER4FH4NLD28174',
            year: 2022,
            make: 'Ford',
            model: 'Ranger',
            trim: 'Lariat 4x4',
            mileage: '27,400 miles',
            engine: '2.3L EcoBoost I-4',
            horsepower: '270 hp',
            torque: '310 lb-ft',
            transmission: '10-speed automatic',
            drivetrain: '4WD',
            towingCapacity: '7,500 lbs',
            wheelSize: '18" machined wheels',
            extColor: 'Carbonized Gray Metallic',
            intColor: 'Ebony leather',
            warranty: 'Powertrain coverage through 2027 or 60,000 miles',
            engineType: 'Regular unleaded',
            tankSize: '18-gallon tank',
            fuelGrade: 'Regular unleaded',
            mpg: '20 city / 24 hwy',
            marketPrice: '$36,700',
            daysInStock: 33,
            similarInStock: 5,
            similarInArea: 14,
            imageUrl: 'https://cdn.motor1.com/images/mgl/8o3j1/s3/2021-ford-ranger-tremor.jpg',
            features: [
                'Lariat trim with leather interior',
                'Trailer tow package',
                'FX4 off-road package',
                'Adaptive cruise and touchscreen nav',
            ],
        },
        performanceItems: [
            { label: 'Engine', value: '2.3L EcoBoost I-4' },
            { label: 'Horsepower', value: '270 hp' },
            { label: 'Torque', value: '310 lb-ft' },
            { label: 'Transmission', value: '10-speed automatic' },
            { label: 'Drivetrain', value: '4WD' },
            { label: 'Towing', value: '7,500 lbs' },
        ],
        features: [
            'Lariat trim with leather interior',
            'Trailer tow package',
            'FX4 off-road package',
            'Adaptive cruise and touchscreen nav',
        ],
        highlights: [
            'Tow package and 4x4 story need to be sold before shoppers drag it into pure payment comparison.',
            'One-owner history lowers perceived used-truck risk.',
            'This truck still makes sense against midsize Tacoma and Colorado shoppers.',
        ],
        warrantyLeft: [
            'Powertrain coverage remaining',
            'Recent service inspection complete',
            'Brake and tire measurements logged',
        ],
        vehicleHistory: [
            { label: 'Title', value: 'Clean title' },
            { label: 'Accident', value: 'No accident reported' },
            { label: 'Owner(s)', value: 'One-owner vehicle' },
            { label: 'Origin', value: 'Local trade-in' },
        ],
        similarCars: [
            { name: '2022 Ford Ranger Lariat', miles: '31k miles', price: '$35,900' },
            { name: '2022 Toyota Tacoma Limited', miles: '29k miles', price: '$38,200' },
            { name: '2023 Chevrolet Colorado Z71', miles: '18k miles', price: '$39,600' },
        ],
        marketChartLabel: 'The midsize truck buyer needs a capability-led pitch, not just a payment quote.',
    }),
};

export const getMockResultById = (id?: string | null): MockResultDetails | null => {
    if (!id) return null;
    return MOCK_RESULTS[id] ?? null;
};
