import { useEffect, useState } from 'react'
import { Text, View } from 'react-native'
import type { Vehicle } from '@vinie/types'
import type { UiTheme } from './theme'

export interface BattleCardProps {
  vehicle: Vehicle
  theme: UiTheme
  requestUrl: string
  errorMessage: string
  title?: string
}

export default function BattleCard({
  vehicle,
  theme,
  requestUrl,
  errorMessage,
  title = 'AI Sales Brief',
}: BattleCardProps) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  function computeWarrantySummary(v: Vehicle): string | null {
    const raw = (v.warranty || '').trim()
    if (!raw) return null

    const parts = raw
      .split(/\u2022|\u00B7|\.|\*|\||•|;|,/)
      .map((segment) => segment.trim())
      .filter(Boolean)
    const age = new Date().getFullYear() - v.year

    for (const part of parts) {
      const match = part.match(
        /^(.*?)(?:\b|\s)(\d+)\s*yr(?:s)?(?:\s*\/\s*([0-9,]+)\s*mi)?/i,
      )
      if (!match) continue

      const years = Number(match[2])
      const miles = match[3] ? Number(match[3].replace(/,/g, '')) : undefined
      const remainingYears = Number.isFinite(years) ? Math.max(0, years - age) : undefined
      const remainingMiles =
        typeof miles === 'number' ? Math.max(0, miles - v.mileage) : undefined

      if (remainingYears && remainingYears > 0 && remainingMiles && remainingMiles > 0) {
        return `${remainingYears} yr${remainingYears > 1 ? 's' : ''} / ${remainingMiles.toLocaleString()} mi remaining`
      }
      if (remainingYears && remainingYears > 0) {
        return `${remainingYears} yr${remainingYears > 1 ? 's' : ''} remaining`
      }
      if (remainingMiles && remainingMiles > 0) {
        return `${remainingMiles.toLocaleString()} mi remaining`
      }
      return 'Expired or likely expired'
    }

    return null
  }

  function generateLocalBrief(v: Vehicle, warrantySummary: string | null): string {
    const bullets: string[] = []

    if (v.marketStats?.medianPrice) {
      const diff = Math.round(v.marketStats.medianPrice - v.price)
      if (diff > 0) {
        bullets.push(`Priced $${diff.toLocaleString()} below local median. Lead with value.`)
      } else if (diff < 0) {
        bullets.push(`Priced $${Math.abs(diff).toLocaleString()} above median. Highlight condition and equipment.`)
      } else {
        bullets.push('Priced in line with the local market median. Emphasize condition and ownership value.')
      }
    } else {
      bullets.push(`Price: $${v.price.toLocaleString()} with ${v.mileage.toLocaleString()} miles. Frame the value clearly.`)
    }

    if (v.daysOnLot <= 7) {
      bullets.push('Fresh arrival. Create urgency and push for a quick test drive.')
    } else if (v.daysOnLot >= 45) {
      bullets.push('Aged on the lot. Bring up pricing flexibility or manager support early.')
    } else {
      bullets.push(`${v.daysOnLot} days on lot. Focus on availability and recent maintenance history.`)
    }

    if (warrantySummary) {
      bullets.push(`Warranty: ${warrantySummary}. Use this to reduce buyer hesitation.`)
    } else if (v.features && v.features.length) {
      bullets.push(`${v.features[0]} stands out. Call it out early in the walkaround.`)
    } else {
      bullets.push('Lean on condition, ownership value, and any recent service work.')
    }

    return bullets.map((bullet) => `• ${bullet}`).join('\n')
  }

  useEffect(() => {
    let cancelled = false

    async function fetchBrief() {
      try {
        const warrantySummary = computeWarrantySummary(vehicle)
        const response = await fetch(requestUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            vin: vehicle.vin,
            year: vehicle.year,
            make: vehicle.make,
            model: vehicle.model,
            trim: vehicle.trim,
            mileage: vehicle.mileage,
            price: vehicle.price,
            daysOnLot: vehicle.daysOnLot,
            warrantySummary,
            marketStats: vehicle.marketStats ?? null,
          }),
        })

        if (!response.ok || !response.body) {
          if (!cancelled) {
            setContent(generateLocalBrief(vehicle, warrantySummary))
            setLoading(false)
            setError(true)
          }
          return
        }

        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        setLoading(false)

        while (true) {
          const result = await reader.read()
          if (result.done || cancelled) break
          setContent((previous) => previous + decoder.decode(result.value))
        }
      } catch {
        if (!cancelled) {
          const warrantySummary = computeWarrantySummary(vehicle)
          setContent(generateLocalBrief(vehicle, warrantySummary))
          setError(true)
          setLoading(false)
        }
      }
    }

    void fetchBrief()

    return () => {
      cancelled = true
    }
  }, [requestUrl, vehicle])

  return (
    <View
      className="rounded-[14px] p-4"
      style={{
        backgroundColor: theme.surface,
        shadowColor: theme.shadowColor ?? '#000000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 24,
        elevation: 2,
      }}
    >
      <Text
        className="mb-3 text-[13px] font-bold uppercase tracking-wide"
        style={{ color: theme.accent }}
      >
        {title}
      </Text>

      {loading ? (
        <View className="gap-2.5">
          {[1, 2, 3].map((item) => (
            <View key={item} className="flex-row items-start gap-2">
              <View
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: theme.border }}
              />
              <View className="flex-1 gap-1">
                <View
                  className="h-3.5 rounded"
                  style={{
                    backgroundColor: theme.surfaceMuted,
                    width: `${75 + item * 8}%`,
                  }}
                />
                {item < 3 ? (
                  <View
                    className="h-3.5 rounded"
                    style={{
                      backgroundColor: theme.surfaceMuted,
                      width: `${50 + item * 10}%`,
                    }}
                  />
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {error ? (
        <Text className="text-[14px]" style={{ color: theme.textMuted }}>
          {errorMessage}
        </Text>
      ) : null}

      {!loading && !error ? (
        <View className="gap-1.5">
          {content.split('\n').map((line, index) => {
            const trimmed = line.trim()
            if (!trimmed) return null

            const isBullet = trimmed.startsWith('•') || trimmed.startsWith('-')

            return (
              <View key={index} className="flex-row items-start gap-2">
                {isBullet ? (
                  <View
                    className="mt-[6px] h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: theme.accent }}
                  />
                ) : null}
                <Text
                  className="text-[14px] leading-relaxed"
                  style={{
                    color: theme.text,
                    marginLeft: isBullet ? undefined : 14,
                    flex: 1,
                  }}
                >
                  {isBullet ? trimmed.replace(/^[•-]\s*/, '') : trimmed}
                </Text>
              </View>
            )
          })}
        </View>
      ) : null}
    </View>
  )
}
