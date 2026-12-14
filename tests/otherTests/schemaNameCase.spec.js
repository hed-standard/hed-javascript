import chai from 'chai'
const assert = chai.assert
import { describe, it } from '@jest/globals'

import { buildSchemas } from '../../src/schema/init'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { parseHedString } from '../../src/parser/parser'
import parseSchemaXML from '../../src/utils/xml'
import { HedSchemaXMLCollection } from '../../src/schema/xmlType'
import PropertyParser from '../../src/schema/parser/property'
import AttributeParser from '../../src/schema/parser/attribute'
import SchemaAttribute from '../../src/schema/entries/attribute'
import SchemaEntryWithAttributes from '../../src/schema/entries/schemaEntryWithAttributes'
import SchemaEntryManager from '../../src/schema/entries/schemaEntryManager'
import SchemaUnit from '../../src/schema/entries/unit'

// Tag, unit class, value class, schema attribute and schema property names are case-insensitive, both where the name
// is defined and where it is used; unit and unit modifier names are case-sensitive (HED specification 3.1.5). A
// case-insensitive name written with different capitalization in two schemas of a merge group names one element, and
// the merged result uses the spelling of the first schema in the version specification that declares it (HED
// specification 3.1.2.4).
//
// Fixtures: HED_testaux_1.0.0_name_case_unmerged.xml is the hed-tests testaux 1.0.0 with takesValue, unitClass,
// valueClass, defaultUnits, allowedCharacter, boolRange and the values auxUnits and auxClass written with other
// capitalization. HED_testclash_26.0.0_unmerged.xml is the hed-tests testclash 26.0.0, which writes testaux's unit
// class auxUnits as AuxUnits. HED_testclash_26.0.0_tag_case_unmerged.xml is that file with testaux's tag Aux-measure
// added as AUX-MEASURE.
const testauxPath = 'spec_tests/hed-tests/json_test_data/test_schemas/testaux/hedxml_unmerged/HED_testaux_1.0.0.xml'
const testauxMergedPath = 'spec_tests/hed-tests/json_test_data/test_schemas/hedxml/HED_testaux_1.0.0.xml'
const tagCasePath = 'tests/schemaData/HED_testclash_26.0.0_tag_case_unmerged.xml'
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

    // The merged libraries are parsed before the unmerged ones, so these orders tell listing order from parse order.
    const testauxMerged = ['testaux', '1.0.0', testauxMergedPath]
    const standard = ['', '8.5.0', undefined]
    for (const [order, spelling] of [
      [[testclash, testauxMerged], 'AuxUnits'],
      [[testauxMerged, testclash], 'auxUnits'],
      [[testclash, testauxMerged, standard], 'AuxUnits'],
    ]) {
      const label = order.map(([library]) => library || 'standard').join(', ')
      it(`keeps the spelling of the first listed schema, not the first parsed (${label})`, async () => {
        const schemas = await build(order)
        const unitClasses = schemas.getSchema('').entries.unitClasses
        assert.deepStrictEqual(
          [...unitClasses.keys()].filter((name) => name.toLowerCase() === 'auxunits'),
          [spelling],
        )
        assert.deepStrictEqual(errorCodes('Aux-measure/3 bigauxunit', schemas), [])
      })
    }

    const tagCase = ['testclash', '26.0.0', tagCasePath]
    for (const [order, spelling] of [
      [[tagCase, testauxMerged], 'AUX-MEASURE'],
      [[testauxMerged, tagCase], 'Aux-measure'],
      [[testaux, tagCase], 'Aux-measure'],
      [[tagCase, testaux], 'AUX-MEASURE'],
    ]) {
      it(`merges a tag spelled differently and keeps the first listed spelling (${spelling})`, async () => {
        const schemas = await build(order)
        const tags = schemas.getSchema('').entries.tags
        assert.strictEqual(tags.getEntry('aux-measure')?.name, spelling)
        assert.strictEqual(tags.getEntry('aux-measure-#')?.name, `${spelling}-#`)
        assert.deepStrictEqual(errorCodes('Aux-measure/3 bigauxunit', schemas), [])
        assert.deepStrictEqual(errorCodes('aux-MEASURE/3 Hz', schemas), ['UNITS_INVALID'])
      })
    }
  })

  describe('attribute and property definitions spelled differently', () => {
    it('finds an attribute on an entry by any capitalization and keeps the defined spelling public', () => {
      const siUnit = new SchemaAttribute('SiUnit', undefined, new Set(), false)
      const defaultUnits = new SchemaAttribute('DefaultUnits', undefined, new Set(), false)
      const entry = new SchemaEntryWithAttributes('x', undefined, new Set([siUnit]), new Map([[defaultUnits, ['s']]]))
      assert.isTrue(entry.hasAttribute('SIUnit'))
      assert.isTrue(entry.hasBooleanAttribute('siunit'))
      assert.isTrue(entry.hasAttribute('defaultUnits'))
      assert.strictEqual(entry.getSingleAttributeValue('defaultUnits'), 's')
      assert.deepStrictEqual(entry.getAttributeValues('DEFAULTUNITS'), ['s'])
      assert.strictEqual(entry.getAttributeValue('defaultunits'), 's')
      assert.deepStrictEqual([...entry.booleanAttributeNames], ['SiUnit'])
      assert.deepStrictEqual([...entry.valueAttributeNames.keys()], ['DefaultUnits'])
    })

    it('recognizes an SI unit whose attribute is defined as SiUnit', () => {
      const siUnit = new SchemaAttribute('SiUnit', undefined, new Set(), false)
      const unit = new SchemaUnit('metre', undefined, new Set([siUnit]), new Map(), new SchemaEntryManager(new Map()))
      assert.isTrue(unit.isSIUnit)
    })

    it('compares two declarations whose ignored and class-valued attributes are defined with other spellings', () => {
      const inLibrary = new SchemaAttribute('InLibrary', undefined, new Set(), false)
      const unitClass = new SchemaAttribute('UnitClass', undefined, new Set(), false)
      const first = new SchemaEntryWithAttributes(
        'x',
        undefined,
        new Set(),
        new Map([
          [inLibrary, ['a']],
          [unitClass, ['auxUnits']],
        ]),
      )
      const second = new SchemaEntryWithAttributes(
        'x',
        undefined,
        new Set(),
        new Map([
          [inLibrary, ['b']],
          [unitClass, ['AuxUnits']],
        ]),
      )
      assert.isTrue(first.equivalent(second))
    })

    it('decides recursion by the property, however the property definition is spelled', () => {
      const xml = parseSchemaXML(`<?xml version="1.0" ?>
<HED version="8.4.0">
  <schema/>
  <unitClassDefinitions/>
  <unitModifierDefinitions/>
  <valueClassDefinitions/>
  <schemaAttributeDefinitions>
    <schemaAttributeDefinition>
      <name>noteAttribute</name>
      <property><name>annotationProperty</name></property>
    </schemaAttributeDefinition>
    <schemaAttributeDefinition>
      <name>plainAttribute</name>
    </schemaAttributeDefinition>
  </schemaAttributeDefinitions>
  <propertyDefinitions>
    <propertyDefinition><name>AnnotationProperty</name></propertyDefinition>
  </propertyDefinitions>
</HED>`)
      const collection = new HedSchemaXMLCollection(xml, '8.4.0')
      const properties = new PropertyParser(collection).parse()
      const attributes = new AttributeParser(collection, properties).parse()
      assert.isFalse(attributes.getEntry('noteAttribute').recursive)
      assert.isTrue(attributes.getEntry('plainAttribute').recursive)
    })
  })
})
