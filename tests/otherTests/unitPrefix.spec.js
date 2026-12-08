import chai from 'chai'
const assert = chai.assert
import { beforeAll, describe, it } from '@jest/globals'

import { buildSchemasFromVersion } from '../../src/schema/init'
import { parseHedString } from '../../src/parser/parser'

// Specification section 3.1.4.4: the deprecated unitPrefix attribute has no effect on validation. A unit is always
// written after its value, so "$ 50" has the value "$" and the unit "50".
describe('A unit with the unitPrefix attribute', () => {
  let hedSchemas

  beforeAll(async () => {
    hedSchemas = await buildSchemasFromVersion('8.5.0')
  })

  const codes = (issues) => issues.map((issue) => issue.hedCode)
  const parse = (hedString) => parseHedString(hedString, hedSchemas, false, false, true)

  it('is an error when written before the value', () => {
    assert.deepStrictEqual(codes(parse('Quantity/$ 50')[1]), ['UNITS_INVALID'])
  })

  it('is valid with a deprecation warning when written after the value', () => {
    const [, errors, warnings] = parse('Quantity/50 $')
    assert.deepStrictEqual(codes(errors), [])
    assert.deepStrictEqual(codes(warnings), ['ELEMENT_DEPRECATED'])
  })

  it('is extracted from its unit class like any other unit', () => {
    const currencyUnits = hedSchemas.baseSchema.entries.unitClasses.getEntry('currencyUnits')
    const [unit, unitString, valueString] = currencyUnits.extractUnit('50 $')
    assert.strictEqual(unit.name, '$')
    assert.strictEqual(unitString, '$')
    assert.strictEqual(valueString, '50')
    assert.deepStrictEqual(currencyUnits.extractUnit('$ 50'), [null, '50', '$'])
  })
})
