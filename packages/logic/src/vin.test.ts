import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeYearFromVin, isValidVin, isVinFormatValid } from './vin.ts'

test('isVinFormatValid accepts 17-char alphanumeric VINs', () => {
  assert.equal(isVinFormatValid('1HGCM82633A004352'), true)
  assert.equal(isVinFormatValid('5GZCZ43D13S812715'), true)
})

test('isVinFormatValid rejects wrong length', () => {
  assert.equal(isVinFormatValid(''), false)
  assert.equal(isVinFormatValid('1HGCM82633A00435'), false)   // 16 chars
  assert.equal(isVinFormatValid('1HGCM82633A0043521'), false) // 18 chars
})

test('isVinFormatValid rejects forbidden characters (I, O, Q)', () => {
  assert.equal(isVinFormatValid('1HGCM82633A00435I'), false)
  assert.equal(isVinFormatValid('1HGCM82633A00435O'), false)
  assert.equal(isVinFormatValid('1HGCM82633A00435Q'), false)
})

test('isValidVin passes checksum on known-good VINs', () => {
  assert.equal(isValidVin('1HGCM82633A004352'), true)
  assert.equal(isValidVin('5GZCZ43D13S812715'), true)
})

test('isValidVin rejects bad checksum', () => {
  assert.equal(isValidVin('1HGCM82633A004353'), false)
  assert.equal(isValidVin('1HGCM82633A00435X'), false)
})

test('isVinFormatValid accepts valid format even when checksum fails', () => {
  assert.equal(isVinFormatValid('1HGCM82633A00435X'), true)
})

test('decodeYearFromVin returns correct year for letter codes', () => {
  // Synthetic 17-char strings where position 9 (0-indexed) is the year code.
  // '0000000000A000000': position 9 = 'A' → 2010
  assert.equal(decodeYearFromVin('000000000A0000000'), 2010)
  // position 9 = 'S' → 2025
  assert.equal(decodeYearFromVin('000000000S0000000'), 2025)
  // position 9 = '3' (digit) → 2003
  assert.equal(decodeYearFromVin('1HGCM82633A004352'), 2003)
})

test('decodeYearFromVin returns 0 for unknown codes', () => {
  assert.equal(decodeYearFromVin('00000000000000000'), 0)
})
