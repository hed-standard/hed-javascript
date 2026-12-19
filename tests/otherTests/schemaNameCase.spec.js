import chai from 'chai'
const assert = chai.assert
import { afterAll, describe, it } from '@jest/globals'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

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
// is defined and where it is used; unit and unit modifier names are case-sensitive. A
// case-insensitive name written with different capitalization in two schemas of a namespace group names one element, and
// the merged result uses the spelling of the first schema in the version specification that declares it.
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

  describe('in a namespace group', () => {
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

describe('Schema names stored in one spelling at load', () => {
  // A merged library file holds a copy of its standard schema partner. Its standard tags take the spelling of the
  // partner's own file, not that of the copy; without the partner, the reserved tags take
  // the spelling of reserved_tags.json.
  const mergedText = fs.readFileSync(testauxMergedPath, 'utf8')
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-name-case-'))
  const writeSchema = (name, text) => {
    const filePath = path.join(directory, name)
    fs.writeFileSync(filePath, text)
    return filePath
  }
  const respelled = mergedText.replace('<name>Delay</name>', '<name>DELAY</name>')

  afterAll(() => {
    fs.rmSync(directory, { recursive: true, force: true })
  })

  it('gives a standard tag respelled in a merged copy the partner spelling in every listing order', async () => {
    assert.include(respelled, '<name>DELAY</name>')
    const respelledPath = writeSchema('HED_testaux_1.0.0.xml', respelled)
    for (const entries of [
      [['testaux', '1.0.0', respelledPath]],
      [
        ['testaux', '1.0.0', respelledPath],
        ['', '8.5.0', ''],
      ],
      [
        ['', '8.5.0', ''],
        ['testaux', '1.0.0', respelledPath],
      ],
    ]) {
      const schemas = await build(entries)
      const label = JSON.stringify(entries.map(([library]) => library))
      assert.strictEqual(schemas.getSchema('').entries.tags.getEntry('delay').name, 'Delay', label)
      assert.deepStrictEqual(errorCodes('(Delay/3 s)', schemas), ['TEMPORAL_TAG_ERROR'], label)
    }
  })

  it('gives a reserved tag respelled in a merged copy the reserved spelling when the partner is not bundled', async () => {
    const unbundled = respelled.replace('withStandard="8.5.0"', 'withStandard="8.9.9"')
    const schemas = await build([['testaux', '1.0.0', writeSchema('HED_testaux_1.0.0_unbundled.xml', unbundled)]])
    assert.strictEqual(schemas.getSchema('').entries.tags.getEntry('delay').name, 'Delay')
    assert.deepStrictEqual(errorCodes('(Delay/3 s)', schemas), ['TEMPORAL_TAG_ERROR'])
  })

  it('gives a reserved tag respelled in a standard file the reserved spelling', async () => {
    const standardText = fs.readFileSync('spec_tests/hed-tests/json_test_data/test_schemas/hedxml/HED8.5.0.xml', 'utf8')
    const shouted = standardText
      .replace('<name>Delay</name>', '<name>DELAY</name>')
      .replace('<name>Definition</name>', '<name>DEFINITION</name>')
    assert.include(shouted, '<name>DELAY</name>')
    assert.include(shouted, '<name>DEFINITION</name>')
    const schemas = await build([['', '8.5.0', writeSchema('HED8.5.0_reserved_case.xml', shouted)]])
    const tags = schemas.getSchema('').entries.tags
    assert.strictEqual(tags.getEntry('delay').name, 'Delay')
    assert.strictEqual(tags.getEntry('definition').name, 'Definition')
    assert.deepStrictEqual(errorCodes('(Delay/3 s)', schemas), ['TEMPORAL_TAG_ERROR'])
    assert.deepStrictEqual(errorCodes('(Definition/MyDef, (Definition/Other))', schemas), ['DEFINITION_INVALID'])
  })

  // One test for each name: each builds three schema groups, and twelve builds in one test came close to or over
  // jest's five-second limit under coverage.
  it.each([
    ['timeUnits', 'unitClasses'],
    ['takesValue', 'attributes'],
    ['numericClass', 'valueClasses'],
    ['boolRange', 'properties'],
  ])(
    'gives the standard element %s of a merged copy and of a standard file the standard spelling',
    async (name, manager) => {
      const standardText = fs.readFileSync(
        'spec_tests/hed-tests/json_test_data/test_schemas/hedxml/HED8.5.0.xml',
        'utf8',
      )
      const respelled = name[0].toUpperCase() + name.slice(1)
      const mergedPath = writeSchema(
        `HED_testaux_1.0.0_${name}.xml`,
        mergedText.replaceAll(`<name>${name}</name>`, `<name>${respelled}</name>`),
      )
      const standardPath = writeSchema(
        `HED8.5.0_${name}.xml`,
        standardText.replaceAll(`<name>${name}</name>`, `<name>${respelled}</name>`),
      )
      for (const entries of [
        [['testaux', '1.0.0', mergedPath]],
        [
          ['testaux', '1.0.0', mergedPath],
          ['', '8.5.0', ''],
        ],
        [['', '8.5.0', standardPath]],
      ]) {
        const schemas = await build(entries)
        const label = `${name} ${JSON.stringify(entries.map(([library, , filePath]) => library || filePath))}`
        // A standard file is the source of the standard's spelling: only a name the code knows is respelled there.
        const expected = entries[0][0] === '' && name === 'timeUnits' ? respelled : name
        assert.strictEqual(schemas.getSchema('').entries[manager].getEntry(name.toLowerCase())?.name, expected, label)
        assert.deepStrictEqual(errorCodes('Item-count/1e, Duration/3 s', schemas), ['VALUE_INVALID'], label)
      }
    },
  )

  it('combines the values of an attribute written in several attribute elements', async () => {
    const pattern =
      /(<name>Clear-throat<\/name>[\s\S]*?<name>relatedTag<\/name>\s*)(<value>Move-face<\/value>)\s*(<value>Move-head<\/value>)/
    assert.match(mergedText, pattern)
    // Move-head, not inherited from Gesture, is in the first element; a loader keeping only the last loses it.
    const split = mergedText.replace(pattern, '$1$3</attribute><attribute><name>RelatedTag</name>$2')
    const relatedOf = async (filePath) =>
      (await build([['testaux', '1.0.0', filePath]]))
        .getSchema('')
        .entries.tags.getEntry('clear-throat')
        .valueAttributeNames.get('relatedTag')
    const related = await relatedOf(writeSchema('HED_testaux_1.0.0_split.xml', split))
    assert.includeMembers(related, ['Move-face', 'Move-head'])
    assert.sameMembers(related, await relatedOf(testauxMergedPath))
  })

  it('does not repeat a value that two attribute elements give', async () => {
    // A single-valued attribute written twice with one value is still read as one value.
    const unmergedText = fs.readFileSync(
      'spec_tests/hed-tests/json_test_data/test_schemas/testaux/hedxml_unmerged/HED_testaux_1.0.0.xml',
      'utf8',
    )
    const factor = '<name>conversionFactor</name>\n               <value>1.0</value>\n            </attribute>'
    const units = '<value>auxunit</value>\n         </attribute>'
    assert.include(unmergedText, factor)
    assert.include(unmergedText, units)
    const repeated = unmergedText
      .replace(factor, `${factor}<attribute><name>ConversionFactor</name><value>1.0</value></attribute>`)
      .replace(units, `${units}<attribute><name>defaultUnits</name><value>auxunit</value></attribute>`)
    const schemas = await build([['testaux', '1.0.0', writeSchema('HED_testaux_1.0.0_repeated.xml', repeated)]])
    const unitClass = schemas.getSchema('').entries.unitClasses.getEntry('auxUnits')
    assert.deepStrictEqual(unitClass.getAttributeValues('defaultUnits'), ['auxunit'])
    assert.strictEqual(unitClass.defaultUnit.name, 'auxunit')
    assert.strictEqual(unitClass.units.get('auxunit').conversionFactor('auxunit'), 1)
  })

  it('does not repeat an inherited tag reference that a tag gives in other case', async () => {
    // Two libraries declare one parent with relatedTag Event; one child writes it EVENT, the other Event. The
    // children are the same declaration, so the libraries load together.
    const library = (name, related) => `<?xml version="1.0" ?>
<HED version="1.0.0" library="${name}" withStandard="8.5.0" unmerged="True">
<prologue>Probe.</prologue>
<schema>
<node><name>Pr-parent</name><description>P.</description><attribute><name>relatedTag</name><value>Event</value></attribute>
<node><name>Pr-child</name><description>C.</description><attribute><name>relatedTag</name><value>${related}</value></attribute></node>
</node>
</schema>
<unitClassDefinitions/><unitModifierDefinitions/><valueClassDefinitions/><schemaAttributeDefinitions/><propertyDefinitions/>
<epilogue>Probe.</epilogue>
</HED>`
    const pra = ['pra', '1.0.0', writeSchema('HED_pra_1.0.0.xml', library('pra', 'EVENT'))]
    const prb = ['prb', '1.0.0', writeSchema('HED_prb_1.0.0.xml', library('prb', 'Event'))]
    for (const entries of [[pra], [pra, prb], [prb, pra]]) {
      const schemas = await build(entries)
      const label = JSON.stringify(entries.map(([name]) => name))
      const related = schemas.getSchema('').entries.tags.getEntry('pr-child').getAttributeValues('relatedTag')
      assert.lengthOf(related, 1, label)
      assert.strictEqual(related[0].toLowerCase(), 'event', label)
    }
  })
})

describe('Namespace groups with merged and unmerged members', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-merge-case-'))
  const writeSchema = (name, text) => {
    const filePath = path.join(directory, name)
    fs.writeFileSync(filePath, text)
    return filePath
  }
  // One tag declaration and its children; attributes is literal attribute XML.
  const node = (name, children = '', attributes = '') =>
    `<node><name>${name}</name><description>Probe ${name.toLowerCase()}.</description>${attributes}${children}</node>`
  // An unmerged library schema declaring only the given tag nodes.
  const libraryText = (library, nodes, standard = '8.5.0') =>
    `<?xml version="1.0" ?>\n<HED version="1.0.0" library="${library}" withStandard="${standard}" unmerged="True">` +
    `<prologue>Probe library ${library}.</prologue><schema>${nodes}</schema><unitClassDefinitions/>` +
    '<unitModifierDefinitions/><valueClassDefinitions/><schemaAttributeDefinitions/><propertyDefinitions/>' +
    '<epilogue>Probe.</epilogue></HED>\n'

  afterAll(() => {
    fs.rmSync(directory, { recursive: true, force: true })
  })

  it('puts a tag added under a shared parent under the kept spelling', async () => {
    const probea = writeSchema('HED_probea_1.0.0.xml', libraryText('probea', node('Parent', node('Pa-child'))))
    const probeb = writeSchema('HED_probeb_1.0.0.xml', libraryText('probeb', node('PARENT', node('Leaf'))))
    for (const [entries, parent] of [
      [
        [
          ['probea', '1.0.0', probea],
          ['probeb', '1.0.0', probeb],
        ],
        'Parent',
      ],
      [
        [
          ['probeb', '1.0.0', probeb],
          ['probea', '1.0.0', probea],
        ],
        'PARENT',
      ],
    ]) {
      const schemas = await build(entries)
      const tags = schemas.getSchema('').entries.tags
      assert.deepStrictEqual(
        [tags.getEntry('pa-child').longName, tags.getEntry('leaf').longName],
        [`${parent}/Pa-child`, `${parent}/Leaf`],
        parent,
      )
      assert.deepStrictEqual(errorCodes('Parent/Leaf, PARENT/Pa-child', schemas), [], parent)
    }
  })

  it('serves an unmerged library from the standard inside a merged member', async () => {
    // Standard 8.9.9 exists only as the copy inside the merged testaux file.
    const probea = writeSchema('HED_probea_1.0.0.xml', libraryText('probea', node('Probe-a'), '8.9.9'))
    const testaux = writeSchema(
      'HED_testaux_1.0.0.xml',
      fs.readFileSync(testauxMergedPath, 'utf8').replace('withStandard="8.5.0"', 'withStandard="8.9.9"'),
    )
    for (const entries of [
      [
        ['probea', '1.0.0', probea],
        ['testaux', '1.0.0', testaux],
      ],
      [
        ['testaux', '1.0.0', testaux],
        ['probea', '1.0.0', probea],
      ],
    ]) {
      const schemas = await build(entries)
      const label = JSON.stringify(entries.map(([library]) => library))
      assert.deepStrictEqual(errorCodes('Probe-a, Aux-measure/3 bigauxunit, Event', schemas), [], label)
    }
  })

  it('treats a shared tag whose related tags are written in other case as one tag', async () => {
    const related = (value) => `<attribute><name>relatedTag</name><value>${value}</value></attribute>`
    const schemas = await build([
      [
        'probea',
        '1.0.0',
        writeSchema('HED_probea_1.0.0.xml', libraryText('probea', node('Shared', '', related('Event')))),
      ],
      [
        'probeb',
        '1.0.0',
        writeSchema('HED_probeb_1.0.0.xml', libraryText('probeb', node('Shared', '', related('EVENT')))),
      ],
    ])
    assert.deepStrictEqual(errorCodes('Shared', schemas), [])
  })
})

describe('Merge invariants', () => {
  // Two libraries that declare the same things load together exactly when one of them loads alone, in either listing
  // order and in either file form, and the merged result holds every declared tag at its declared path.
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'hed-merge-invariants-'))
  // A small standard schema, listed in every build: HED 8.5.0 with its tags cut down to Event, the only standard tag
  // the probes use. Every other section is kept. Parsing the 8.5.0 tags took most of the time of each build.
  const standardText = fs
    .readFileSync('src/data/schemas/HED8.5.0.xml', 'utf8')
    .replace(
      /<schema>[\s\S]*<\/schema>/,
      '<schema><node><name>Event</name><description>Event.</description></node></schema>',
    )
  const standardPath = path.join(directory, 'standard', 'HED8.5.0.xml')
  fs.mkdirSync(path.dirname(standardPath), { recursive: true })
  fs.writeFileSync(standardPath, standardText)
  afterAll(() => {
    fs.rmSync(directory, { recursive: true, force: true })
  })
  // The inLibrary mark of a merged file: an attribute element, or a property element on a schema attribute.
  const mark = (library, element = 'attribute') =>
    library ? `<${element}><name>inLibrary</name><value>${library}</value></${element}>` : ''
  const tagNode = (name, m, attributes = '', children = '') =>
    `<node><name>${name}</name><description>Probe ${name.toLowerCase()}.</description>${attributes}${m}${children}</node>`
  // Each declaration builds its sections from the mark text ('' in unmerged form) and lists the long tag names
  // the merged result must hold.
  const declarations = {
    'a tag with a child': {
      tags: (m) => tagNode('Shared', m, '', tagNode('Shared-child', m)),
      names: ['Shared', 'Shared/Shared-child'],
    },
    'a tag with a library attribute whose values are tag names': {
      attributes: (library) =>
        '<schemaAttributeDefinition><name>refTag</name><description>Probe related tag.</description>' +
        `<property><name>tagDomain</name></property><property><name>tagRange</name></property>${mark(library, 'property')}` +
        '</schemaAttributeDefinition>',
      tags: (m) => tagNode('Shared', m, '<attribute><name>refTag</name><value>Event</value></attribute>'),
      names: ['Shared'],
    },
    'a tag under a placeholder': {
      tags: (m) =>
        tagNode(
          'Base-tag',
          m,
          '',
          tagNode('#', m, '<attribute><name>takesValue</name></attribute>', tagNode('Child-of-value', m)),
        ),
      names: ['Base-tag'],
      // The child stays under the value tag (not beside it), however that tag is named.
      check: (tags) => {
        const parent = tags.getEntry('child-of-value')?.parent
        return parent !== undefined && parent === tags.getEntry('base-tag')?.valueTag
      },
    },
    'value tags with a library unit class and value class': {
      unitClasses: (library) =>
        '<unitClassDefinition><name>probeUnits</name><description>Probe units.</description>' +
        `<attribute><name>defaultUnits</name><value>probeunit</value></attribute>${mark(library)}` +
        `<unit><name>probeunit</name><description>Probe unit.</description>${mark(library)}</unit></unitClassDefinition>`,
      valueClasses: (library) =>
        '<valueClassDefinition><name>probeClass</name><description>Probe class.</description>' +
        `<attribute><name>allowedCharacter</name><value>letters</value></attribute>${mark(library)}</valueClassDefinition>`,
      tags: (m) =>
        tagNode(
          'Probe-measure',
          m,
          '',
          tagNode(
            '#',
            m,
            '<attribute><name>takesValue</name></attribute><attribute><name>unitClass</name><value>probeUnits</value></attribute>' +
              '<attribute><name>valueClass</name><value>numericClass</value></attribute>',
          ),
        ) +
        tagNode(
          'Probe-word',
          m,
          '',
          tagNode(
            '#',
            m,
            '<attribute><name>takesValue</name></attribute><attribute><name>valueClass</name><value>probeClass</value></attribute>',
          ),
        ),
      names: ['Probe-measure', 'Probe-word'],
      strings: ['Probe-measure/3 probeunit', 'Probe-word/abc'],
    },
    'a Sources row': {
      sources: (library) =>
        '<schemaSource><name>Probe-source</name><link>https://probe.example</link>' +
        `<description>Probe source.</description>${mark(library)}</schemaSource>`,
      tags: (m) => tagNode('Sourced', m),
      names: ['Sourced'],
    },
  }

  const unmergedText = (library, declaration) =>
    `<?xml version="1.0" ?>\n<HED version="1.0.0" library="${library}" withStandard="8.5.0" unmerged="True">` +
    `<prologue>Probe library ${library}.</prologue><schema>${declaration.tags('')}</schema>` +
    `<unitClassDefinitions>${declaration.unitClasses?.('') ?? ''}</unitClassDefinitions><unitModifierDefinitions/>` +
    `<valueClassDefinitions>${declaration.valueClasses?.('') ?? ''}</valueClassDefinitions>` +
    `<schemaAttributeDefinitions>${declaration.attributes?.('') ?? ''}</schemaAttributeDefinitions><propertyDefinitions/>` +
    '<epilogue>Probe.</epilogue>' +
    (declaration.sources ? `<schemaSources>${declaration.sources('')}</schemaSources>` : '') +
    '</HED>\n'

  // The merged form: a copy of the small standard with the library's declarations, marked, added to each section.
  const mergedText = (library, declaration) => {
    let text = standardText.replace(/<HED [^>]*>/, `<HED version="1.0.0" library="${library}" withStandard="8.5.0">`)
    const add = (closing, content) => {
      if (content) text = text.replace(closing, `${content}${closing}`)
    }
    add('</schema>', declaration.tags(mark(library)))
    add('</unitClassDefinitions>', declaration.unitClasses?.(library))
    add('</valueClassDefinitions>', declaration.valueClasses?.(library))
    add('</schemaAttributeDefinitions>', declaration.attributes?.(library))
    add('</schemaSources>', declaration.sources?.(library))
    return text
  }

  const tryBuild = async (entries) => {
    try {
      return { schemas: await build([['', '8.5.0', standardPath], ...entries]) }
    } catch (error) {
      return { code: error.issue?.internalCode ?? String(error) }
    }
  }

  for (const [label, declaration] of Object.entries(declarations)) {
    it(`loads two libraries declaring ${label} exactly when one loads, in any order and form`, async () => {
      const files = {}
      for (const library of ['probea', 'probeb']) {
        for (const [form, text] of [
          ['unmerged', unmergedText(library, declaration)],
          ['merged', mergedText(library, declaration)],
        ]) {
          const filePath = path.join(directory, `${label.replaceAll(' ', '_')}_${form}`, `HED_${library}_1.0.0.xml`)
          fs.mkdirSync(path.dirname(filePath), { recursive: true })
          fs.writeFileSync(filePath, text)
          files[`${library} ${form}`] = filePath
        }
      }
      const alone = await tryBuild([['probea', '1.0.0', files['probea unmerged']]])
      const aloneMerged = await tryBuild([['probea', '1.0.0', files['probea merged']]])
      assert.strictEqual(aloneMerged.code, alone.code, `${label}: one library loads alike in both forms`)
      for (const formA of ['unmerged', 'merged']) {
        for (const formB of ['unmerged', 'merged']) {
          for (const order of [
            ['probea', 'probeb'],
            ['probeb', 'probea'],
          ]) {
            const forms = { probea: formA, probeb: formB }
            const where = `${label}: ${order.map((library) => `${library} ${forms[library]}`).join(', ')}`
            const result = await tryBuild(
              order.map((library) => [library, '1.0.0', files[`${library} ${forms[library]}`]]),
            )
            assert.strictEqual(result.code, alone.code, where)
            if (result.schemas === undefined) {
              continue
            }
            const tags = result.schemas.getSchema('').entries.tags
            for (const name of declaration.names) {
              const entry = tags.getEntry(name.split('/').pop().toLowerCase())
              assert.strictEqual(entry?.longName, name, `${where}: ${name}`)
            }
            if (declaration.check) {
              assert.isTrue(declaration.check(tags), `${where}: placement`)
            }
            for (const hedString of declaration.strings ?? []) {
              assert.deepStrictEqual(errorCodes(hedString, result.schemas), [], `${where}: ${hedString}`)
            }
          }
        }
      }
    })
  }
})
