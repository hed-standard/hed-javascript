import chai from 'chai'
const assert = chai.assert
import { describe, it } from '@jest/globals'

import { buildSchemas } from '../../src/schema/init'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { parseHedString } from '../../src/parser/parser'

// Tag, unit class, value class, schema attribute and schema property names are case-insensitive, both where the name
// is defined and where it is used; unit and unit modifier names are case-sensitive (HED specification 3.1.5). A
// case-insensitive name written with different capitalization in two schemas of a merge group names one element, and
// the merged result uses the spelling of the first schema in the version specification that declares it (HED
// specification 3.1.2.4).
//
// Fixtures: HED_testaux_1.0.0_name_case_unmerged.xml is the hed-tests testaux 1.0.0 with takesValue, unitClass,
// valueClass, defaultUnits, allowedCharacter, boolRange and the values auxUnits and auxClass written with other
// capitalization. HED_testclash_26.0.0_unmerged.xml is the hed-tests testclash 26.0.0, which writes testaux's unit
// class auxUnits as AuxUnits.
const testauxPath = 'spec_tests/hed-tests/json_test_data/test_schemas/testaux/hedxml_unmerged/HED_testaux_1.0.0.xml'
const nameCasePath = 'tests/schemaData/HED_testaux_1.0.0_name_case_unmerged.xml'
const testclashPath = 'tests/schemaData/HED_testclash_26.0.0_unmerged.xml'

const build = (entries) => {
  const schemasSpec = new SchemasSpec()
  for (const [library, version, path] of entries) {
    schemasSpec.addSchemaSpec(new SchemaSpec('', version, library, path))
  }
  return buildSchemas(schemasSpec)
}

const errorCodes = (hedString, schemas) => {
  const [, errors] = parseHedString(hedString, schemas, false, false, true)
  return errors.map((error) => error.hedCode)
}

describe('Case-insensitive schema names', () => {
  describe('in one schema', () => {
    it('resolves attribute, property, unit class and value class names written with other capitalization', async () => {
      const schemas = await build([['testaux', '1.0.0', nameCasePath]])
      assert.deepStrictEqual(errorCodes('Aux-measure/3 bigauxunit', schemas), [])
      assert.deepStrictEqual(errorCodes('Aux-value/abc', schemas), [])
      assert.deepStrictEqual(errorCodes('Aux-measure/3 Hz', schemas), ['UNITS_INVALID'])
      assert.deepStrictEqual(errorCodes('Aux-value/abc1', schemas), ['CHARACTER_INVALID'])
      const entries = schemas.getSchema('').entries
      const placeholder = entries.tags.getEntry('aux-measure').valueTag
      assert.isTrue(placeholder.hasBooleanAttribute('takesValue'))
      assert.deepStrictEqual(
        placeholder.unitClasses.map((unitClass) => unitClass.name),
        ['auxUnits'],
      )
      const auxProperties = [...entries.attributes.getEntry('auxAttribute').properties]
      assert.deepStrictEqual(
        auxProperties.map((property) => property.name),
        ['boolRange'],
      )
      assert.strictEqual(auxProperties[0], entries.properties.getEntry('boolRange'))
    })

    it('looks up unit class, value class, attribute and property names in any case', async () => {
      const schemas = await build([['testaux', '1.0.0', testauxPath]])
      const entries = schemas.getSchema('').entries
      assert.strictEqual(entries.unitClasses.getEntry('TIMEUNITS')?.name, 'timeUnits')
      assert.strictEqual(entries.valueClasses.getEntry('numericclass')?.name, 'numericClass')
      assert.strictEqual(entries.attributes.getEntry('TakesValue')?.name, 'takesValue')
      assert.strictEqual(entries.properties.getEntry('BOOLRANGE')?.name, 'boolRange')
      assert.isTrue(entries.unitClasses.hasEntry('AuxUnits'))
      assert.includeMembers([...entries.unitClasses.keys()], ['timeUnits', 'auxUnits'])
    })

    it('keeps unit modifier names case-sensitive', async () => {
      const schemas = await build([['testaux', '1.0.0', testauxPath]])
      const unitModifiers = schemas.getSchema('').entries.unitModifiers
      assert.strictEqual(unitModifiers.getEntry('m')?.name, 'm')
      assert.strictEqual(unitModifiers.getEntry('M')?.name, 'M')
      assert.isUndefined(unitModifiers.getEntry('AUXMOD'))
    })
  })

  describe('in a merge group', () => {
    const testaux = ['testaux', '1.0.0', testauxPath]
    const testclash = ['testclash', '26.0.0', testclashPath]

    for (const [order, spelling] of [
      [[testaux, testclash], 'auxUnits'],
      [[testclash, testaux], 'AuxUnits'],
    ]) {
      it(`merges a unit class spelled differently and keeps the first spelling (${spelling})`, async () => {
        const schemas = await build(order)
        const unitClasses = schemas.getSchema('').entries.unitClasses
        assert.strictEqual(unitClasses.getEntry('AUXUNITS')?.name, spelling)
        assert.deepStrictEqual(
          [...unitClasses.keys()].filter((name) => name.toLowerCase() === 'auxunits'),
          [spelling],
        )
        assert.deepStrictEqual(errorCodes('Aux-measure/3 bigauxunit, Clash-one', schemas), [])
        assert.deepStrictEqual(errorCodes('Aux-measure/3 Hz', schemas), ['UNITS_INVALID'])
      })
    }
  })
})
