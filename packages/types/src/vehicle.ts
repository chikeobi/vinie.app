export interface FeatureCategories {
  performance: Array<{ label: string; value: string }>
  exterior: Array<{ label: string; value: string }>
  safety: Array<{ label: string; value: string }>
  convenience: Array<{ label: string; value: string }>
  techEntertainment: Array<{ label: string; value: string }>
  vehicleHistory: Array<{ label: string; value: string }>
}

export interface MarketStats {
  medianPrice: number
  minPrice: number
  maxPrice: number
  avgMiles: number
  activeCount: number
  listingPrice: number
}

export interface Vehicle {
  id: string
  vin: string
  year: number
  make: string
  model: string
  trim?: string
  mileage: number
  price: number
  daysOnLot: number
  imageUrl?: string
  dealershipId: string
  engine?: string
  horsepower?: string
  torque?: string
  transmission?: string
  drivetrain?: string
  mpg?: string
  warranty?: string
  extColor?: string
  intColor?: string
  wheelSize?: string
  features?: string[]
  featureCategories?: FeatureCategories
  marketStats?: MarketStats
  similarCars?: Array<{
    title: string
    location: string
    price: string
  }>
  historyReport?: {
    provider: string
    url?: string
    summary?: string
    fetchedAt?: number
    attachedBy?: string
  }
  isPinned?: boolean
  isSpecial?: boolean
  hasPriceDrop?: boolean
  isAged?: boolean
  isFresh?: boolean
}

export interface SalesContent {
  highlights_rewritten: string[]
  market_angle: string
  likely_objections: string[]
}
