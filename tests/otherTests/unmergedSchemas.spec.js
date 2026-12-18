import chai from 'chai'
const assert = chai.assert
import { describe, it } from '@jest/globals'

import { buildSchemas } from '../../src/schema/init'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { parseHedString } from '../../src/parser/parser'
import parseSchemaXML from '../../src/utils/xml'
import checkExtraRowConflicts from '../../src/schema/extraRows'

// A partnered library schema distributed in unmerged form (header unmerged="True") is merged with its standard
// partner while it is parsed (src/schema/init.js). Loading the unmerged file must give the same schema as loading
// the merged file of the same library version. The fixtures are the hed-tests test schemas: the merged files in
// test_schemas/hedxml and the unmerged ones in test_schemas/<library>/hedxml_unmerged. Their standard partners
// (8.4.0, 8.5.0) are bundled, so no test here needs the network.
const testSchemasDir = 'spec_tests/hed-tests/json_test_data/test_schemas'
const mergedPath = (library, version) => `${testSchemasDir}/hedxml/HED_${library}_${version}.xml`
const unmergedPath = (library, version) => `${testSchemasDir}/${library}/hedxml_unmerged/HED_${library}_${version}.xml`

// Every partnered library version that hed-tests ships in both forms.
const partneredLibraries = [
  ['testaux', '1.0.0'],
  ...Array.from({ length: 19 }, (_, index) => ['testclash', `${index + 1}.0.0`]),
  ['testconflict', '2.0.0'],
  ['testconflict', '2.1.0'],
  ['testconflict', '2.1.1'],
  ['testminimal', '2.0.0'],
  ['testminimal', '2.1.0'],
]

const entryManagers = ['properties', 'attributes', 'valueClasses', 'unitClasses', 'unitModifiers', 'tags']

/**
 * Build the schemas of one merge group from [library, version, path] triples ('' library for a standard schema).
 */
const build = (specs) => {
  const schemasSpec = new SchemasSpec()
  for (const [library, version, path] of specs) {
    schemasSpec.addSchemaSpec(new SchemaSpec('', version, library, path))
  }
  return buildSchemas(schemasSpec)
}

/**
 * List how two loaded schemas differ: missing or extra entries, entries that are not equivalent (which ignores
 * inLibrary and hedId), and units of a unit class.
 */
const differences = (first, second) => {
  const found = []
  const compareMaps = (label, firstMap, secondMap) => {
    for (const name of firstMap.keys()) {
      if (!secondMap.has(name)) {
        found.push(`${label} "${name}" only in the merged schema`)
      } else if (!firstMap.get(name).equivalent(secondMap.get(name))) {
        found.push(`${label} "${name}" differs`)
      }
    }
    for (const name of secondMap.keys()) {
      if (!firstMap.has(name)) {
        found.push(`${label} "${name}" only in the unmerged schema`)
      }
    }
  }
  for (const manager of entryManagers) {
    compareMaps(manager, new Map(first.entries[manager]), new Map(second.entries[manager]))
  }
  for (const [name, unitClass] of first.entries.unitClasses) {
    const other = second.entries.unitClasses.getEntry(name)
    if (other !== undefined) {
      compareMaps(`units of ${name}`, unitClass.units, other.units)
    }
  }
  return found
}

/**
 * The entries of a loaded schema that carry inLibrary, with its value, as "manager:name=library" strings.
 */
const inLibraryEntries = (schema) => {
  const found = []
  for (const manager of entryManagers) {
    for (const [name, entry] of schema.entries[manager]) {
      if (entry.hasAttribute?.('inLibrary')) {
        found.push(`${manager}:${name}=${entry.getAttributeValues('inLibrary').join(',')}`)
      }
    }
  }
  for (const [className, unitClass] of schema.entries.unitClasses) {
    for (const [name, unit] of unitClass.units) {
      if (unit.hasAttribute('inLibrary')) {
        found.push(`units of ${className}:${name}=${unit.getAttributeValues('inLibrary').join(',')}`)
      }
    }
  }
  return found.sort()
}

describe('Unmerged partnered library schemas', () => {
  describe.each(partneredLibraries)('%s_%s', (library, version) => {
    let merged, unmerged

    const load = async () => {
      merged ??= (await build([[library, version, mergedPath(library, version)]])).baseSchema
      unmerged ??= (await build([[library, version, unmergedPath(library, version)]])).baseSchema
    }

    it('loads to the same schema as the merged file', async () => {
      await load()
      assert.strictEqual(unmerged.withStandard, merged.withStandard)
      assert.deepEqual(differences(merged, unmerged), [])
    })

    it('reports the library name and version as the merged file does', async () => {
      await load()
      assert.deepEqual([unmerged.library, unmerged.version], [merged.library, merged.version])
    })

    it('marks the same entries with inLibrary', async () => {
      await load()
      assert.deepEqual(inLibraryEntries(unmerged), inLibraryEntries(merged))
    })
  })

  describe('in a merge group', () => {
    it('with its standard partner listed gives the same schema', async () => {
      const merged = (await build([['testminimal', '2.1.0', mergedPath('testminimal', '2.1.0')]])).baseSchema
      const listed = (
        await build([
          ['', '8.5.0', ''],
          ['testminimal', '2.1.0', unmergedPath('testminimal', '2.1.0')],
        ])
      ).baseSchema
      assert.deepEqual(differences(merged, listed), [])
    })

    it('with another library gives the same schema whichever forms are loaded', async () => {
      const group = (minimalPath, conflictPath) =>
        build([
          ['testminimal', '2.1.0', minimalPath],
          ['testconflict', '2.1.0', conflictPath],
        ])
      const allMerged = (await group(mergedPath('testminimal', '2.1.0'), mergedPath('testconflict', '2.1.0')))
        .baseSchema
      const allUnmerged = (await group(unmergedPath('testminimal', '2.1.0'), unmergedPath('testconflict', '2.1.0')))
        .baseSchema
      const mixed = (await group(mergedPath('testminimal', '2.1.0'), unmergedPath('testconflict', '2.1.0'))).baseSchema
      assert.deepEqual(differences(allMerged, allUnmerged), [], 'both unmerged')
      assert.deepEqual(differences(allMerged, mixed), [], 'one merged, one unmerged')
    })

    it('hangs a new tag of the second library under the tag the first one declared', async () => {
      // Both libraries declare Event (from their standard partner); only testconflict has Event/Rooted-tag.
      for (const [minimalPath, conflictPath] of [
        [mergedPath('testminimal', '2.1.0'), mergedPath('testconflict', '2.1.0')],
        [mergedPath('testminimal', '2.1.0'), unmergedPath('testconflict', '2.1.0')],
        [unmergedPath('testminimal', '2.1.0'), unmergedPath('testconflict', '2.1.0')],
      ]) {
        const schemas = await build([
          ['testminimal', '2.1.0', minimalPath],
          ['testconflict', '2.1.0', conflictPath],
        ])
        const tags = schemas.baseSchema.entries.tags
        assert.strictEqual(tags.getEntry('rooted-tag').parent, tags.getEntry('event'), conflictPath)
        const [, errors] = parseHedString('Event/Rooted-tag', schemas, false, false, true)
        assert.isEmpty(errors, conflictPath)
      }
    })
  })

  describe('the unmerged header attribute', () => {
    it('is read as a boolean in either case', () => {
      for (const value of ['True', 'true']) {
        const xml = parseSchemaXML(
          `<HED version="1.0.0" library="x" withStandard="8.4.0" unmerged="${value}"><schema></schema>` +
            '<unitClassDefinitions/><unitModifierDefinitions/><valueClassDefinitions/>' +
            '<schemaAttributeDefinitions/><propertyDefinitions/></HED>',
        )
        assert.strictEqual(xml.HED.$.unmerged, true, value)
      }
    })
  })

  describe('validation with an unmerged library', () => {
    it('lets a rooted tag inherit extensionAllowed from its anchor in the partner (testclash 7.0.0)', async () => {
      for (const path of [mergedPath('testclash', '7.0.0'), unmergedPath('testclash', '7.0.0')]) {
        const schemas = await build([['testclash', '7.0.0', path]])
        const [, errors, warnings] = parseHedString('Rooted-tag/Blah', schemas, false, false, true)
        assert.isEmpty(errors, path)
        assert.deepEqual(
          warnings.map((issue) => issue.hedCode),
          ['TAG_EXTENDED'],
          path,
        )
      }
    })

    // A duplicate node is a compliance error of one schema (SCHEMA_DUPLICATE_NODE), which loads anyway (specification
    // 3.1.2.4); the first tag of the name is kept and the duplicate child does not become its own parent.
    for (const [label, fixture] of [
      ['apart from case', 'duplicate_child'],
      ['exactly', 'duplicate_exact'],
    ]) {
      it(`loads a library with a tag whose name repeats its parent ${label}, keeping the parent`, async () => {
        const schemas = await build([['testminimal', '2.1.0', `tests/schemaData/HED_testminimal_2.1.0_${fixture}.xml`]])
        const tag = schemas.baseSchema.entries.tags.getEntry('mini-tag')
        assert.isUndefined(tag.parent)
        const [, errors] = parseHedString('Mini-tag, Mini-one', schemas, false, false, true)
        assert.isEmpty(errors)
      })
    }

    it('loads an unmerged library that names a partner unit class only to add a unit', async () => {
      const schemas = await build([['testminimal', '2.1.0', 'tests/schemaData/HED_testminimal_2.1.0_adds_unit.xml']])
      const timeUnits = schemas.baseSchema.entries.unitClasses.getEntry('timeUnits')
      assert.isTrue(timeUnits.units.has('fortnight'))
      assert.isTrue(timeUnits.units.has('s'))
      const [, errors] = parseHedString('Time-value/3 fortnight', schemas, false, false, true)
      assert.isEmpty(errors)
    })

    // A partnered library schema that uses a name of its standard partner cannot be loaded (specification 3.1.2.4,
    // 7.4.1), for every kind of schema element and for schema attributes.
    for (const fixture of [
      'redeclares_unit_class',
      'redeclares_unit',
      'redeclares_unit_modifier',
      'redeclares_value_class',
      'redeclares_schema_attribute',
    ]) {
      it(`rejects an unmerged library that ${fixture.replaceAll('_', ' ')} of its standard partner`, async () => {
        try {
          await build([['testminimal', '2.1.0', `tests/schemaData/HED_testminimal_2.1.0_${fixture}.xml`]])
          assert.fail(`${fixture} was accepted`)
        } catch (error) {
          assert.strictEqual(error.issue?.internalCode, 'lazyPartneredSchemaOverloadsStandardEntry', error.message)
          assert.strictEqual(error.issue?.hedCode, 'SCHEMA_LOAD_FAILED')
        }
      })
    }

    it('rejects an unmerged library that redeclares a tag of its standard partner', async () => {
      const path = 'tests/schemaData/HED_testminimal_2.1.0_redeclares_event.xml'
      try {
        await build([['testminimal', '2.1.0', path]])
        assert.fail('the redeclaration of Event was accepted')
      } catch (error) {
        assert.strictEqual(error.issue?.internalCode, 'lazyPartneredSchemaOverloadsStandardTag', error.message)
      }
    })
  })

  // Element compatibility in a merge group (specification 3.1.2.4), with the hed-tests test schemas testclash 20.0.0
  // and 21.0.0.
  describe('element compatibility', () => {
    it('rejects a unit that two libraries list in different unit classes', async () => {
      for (const order of [
        [
          ['testaux', '1.0.0', mergedPath('testaux', '1.0.0')],
          ['testclash', '20.0.0', mergedPath('testclash', '20.0.0')],
        ],
        [
          ['testclash', '20.0.0', mergedPath('testclash', '20.0.0')],
          ['testaux', '1.0.0', mergedPath('testaux', '1.0.0')],
        ],
      ]) {
        try {
          await build(order)
          assert.fail('the unit in two unit classes was accepted')
        } catch (error) {
          assert.strictEqual(
            error.issue?.internalCode,
            'lazyPartneredSchemasShareUnitInDifferentUnitClasses',
            error.message,
          )
          assert.include(error.message, 'bigauxunit')
        }
      }
    })

    // Rows of the extra sections (HED specification 3.1.2.4, Appendix B SCHEMA_LOAD_FAILED e). The fixtures are
    // copies of the unmerged hed-tests schemas testaux 1.2.0 and testclash 22.0.0 to 25.0.0.
    const extraRowsPath = (library, version) => `tests/schemaData/HED_${library}_${version}_unmerged.xml`

    it('keeps extra-section rows that two libraries share with the same contents', async () => {
      await build([
        ['testaux', '1.2.0', extraRowsPath('testaux', '1.2.0')],
        ['testclash', '22.0.0', extraRowsPath('testclash', '22.0.0')],
      ])
    })

    for (const [version, section, field] of [
      ['23.0.0', 'Sources', 'link'],
      ['24.0.0', 'Prefixes', 'namespace'],
      ['25.0.0', 'External annotations', 'iri'],
    ]) {
      it(`rejects a ${section} row that two libraries give different contents (testclash ${version})`, async () => {
        const testaux = ['testaux', '1.2.0', extraRowsPath('testaux', '1.2.0')]
        const testclash = ['testclash', version, extraRowsPath('testclash', version)]
        for (const order of [
          [testaux, testclash],
          [testclash, testaux],
        ]) {
          try {
            await build(order)
            assert.fail(`the conflicting ${section} row was accepted`)
          } catch (error) {
            assert.strictEqual(error.issue?.internalCode, 'lazyPartneredSchemasConflictingRow', error.message)
            assert.strictEqual(error.issue?.hedCode, 'SCHEMA_LOAD_FAILED', error.message)
            assert.include(error.message, `${section} row`)
            assert.include(error.message, field)
          }
        }
      })
    }

    // Merged files of testaux 1.0.0 whose copy of the standard schema partner differs from 8.5.0: pmdesc in the
    // description of the tag Sensory-event, pmunit in that of the unit class accelerationUnits, pmattr in those of the
    // schema attribute takesValue and the property boolRange and in the conversionFactor of the unit second (1 for
    // 1.0), pmhash in a "#" child of the tag Event, without inLibrary; pmsame is unchanged.
    // Loading does not check compliance. A merged file's own copy of the partner is used whether or not 8.5.0 is listed,
    // so each loads the same way alone and with 8.5.0 listed in either order; with another merged library listed first,
    // the copy of that library is used.
    for (const name of ['pmdesc', 'pmunit', 'pmattr', 'pmhash']) {
      it(`loads a merged file whose partner copy differs (${name}) with and without the partner listed`, async () => {
        const changed = [name, '1.0.0', `tests/schemaData/HED_${name}_1.0.0.xml`]
        const standard = ['', '8.5.0', '']
        const same = ['pmsame', '1.0.0', 'tests/schemaData/HED_pmsame_1.0.0.xml']
        for (const specs of [[changed], [standard, changed], [changed, standard], [same, changed], [changed, same]]) {
          const label = specs.map(([library, version]) => library || version).join(', ')
          const schemas = await build(specs).catch((error) => assert.fail(`${label}: ${error.message}`))
          const [, errors] = parseHedString('Sensory-event, Acceleration/3 m-per-s^2', schemas, false, false, true)
          assert.isEmpty(errors, label)
        }
      })
    }

    it("uses a merged file's copy of the partner whether or not the standard schema is listed", async () => {
      const changed = ['pmhash', '1.0.0', 'tests/schemaData/HED_pmhash_1.0.0.xml']
      const standard = ['', '8.5.0', '']
      for (const specs of [[changed], [standard, changed], [changed, standard]]) {
        const label = specs.map(([library, version]) => library || version).join(', ')
        const schemas = await build(specs)
        const [, errors] = parseHedString('Event/5', schemas, false, false, true)
        assert.isEmpty(errors, label)
      }
    })

    // pmhashchild is pmhash with a child under the "#" its partner copy adds to Event. A "#" has no children, a
    // compliance error of the schema, which loads anyway. The copy's "#" and its child are kept when the file is the
    // base, with or without 8.5.0 listed. When a merged library listed earlier is the base, its Event is kept: the
    // copy's "#" is discarded, and its child with it, so the child does not become a top-level tag.
    it('discards the children of a partner copy "#" that is not kept', async () => {
      const changed = ['pmhashchild', '1.0.0', 'tests/schemaData/HED_pmhashchild_1.0.0.xml']
      const standard = ['', '8.5.0', '']
      const same = ['pmsame', '1.0.0', 'tests/schemaData/HED_pmsame_1.0.0.xml']
      for (const specs of [[changed], [standard, changed], [changed, standard]]) {
        const label = specs.map(([library, version]) => library || version).join(', ')
        const schemas = await build(specs)
        assert.strictEqual(schemas.baseSchema.entries.tags.getEntry('hash-child')?.parent?.name, 'Event-#', label)
      }
      const schemas = await build([same, changed])
      assert.isUndefined(schemas.baseSchema.entries.tags.getEntry('hash-child'))
    })

    it('records every library that contributes a shared element in inLibrary, in the order listed', async () => {
      const testconflict = ['testconflict', '2.0.0', mergedPath('testconflict', '2.0.0')]
      const testclash = ['testclash', '21.0.0', mergedPath('testclash', '21.0.0')]
      for (const [order, expected] of [
        [
          [testconflict, testclash],
          ['testconflict', 'testclash'],
        ],
        [
          [testclash, testconflict],
          ['testclash', 'testconflict'],
        ],
      ]) {
        const schema = (await build(order)).baseSchema
        assert.deepEqual(schema.entries.tags.getEntry('shared-item').getAttributeValues('inLibrary'), expected)
      }
    })

    it('records the contributors in the order listed when merged and unmerged files are mixed', async () => {
      // Merged files are parsed before unmerged ones, whatever the listing order.
      const testconflict = ['testconflict', '2.0.0', unmergedPath('testconflict', '2.0.0')]
      const testclash = ['testclash', '21.0.0', mergedPath('testclash', '21.0.0')]
      for (const order of [
        [testconflict, testclash],
        [testclash, testconflict],
      ]) {
        const schema = (await build(order)).baseSchema
        assert.deepEqual(
          schema.entries.tags.getEntry('shared-item').getAttributeValues('inLibrary'),
          order.map(([library]) => library),
        )
      }
    })

    it('records every unmerged library that declares a shared unit class or unit in inLibrary', async () => {
      // testclash 15.0.0 declares testaux's unit class auxUnits and its units again, and adds smallauxunit.
      for (const unmerged of [false, true]) {
        const path = unmerged ? unmergedPath : mergedPath
        const schema = (
          await build([
            ['testaux', '1.0.0', path('testaux', '1.0.0')],
            ['testclash', '15.0.0', path('testclash', '15.0.0')],
          ])
        ).baseSchema
        const unitClass = schema.entries.unitClasses.getEntry('auxUnits')
        const label = unmerged ? 'unmerged' : 'merged'
        assert.deepEqual(unitClass.getAttributeValues('inLibrary'), ['testaux', 'testclash'], label)
        assert.deepEqual(
          unitClass.units.get('auxunit').getAttributeValues('inLibrary'),
          ['testaux', 'testclash'],
          label,
        )
        assert.deepEqual(unitClass.units.get('smallauxunit').getAttributeValues('inLibrary'), ['testclash'], label)
      }
    })

    it('records inLibrary in lowercase', async () => {
      // pmcase is a merged file whose inLibrary values are written PmCase.
      const schema = (await build([['pmcase', '1.0.0', 'tests/schemaData/HED_pmcase_1.0.0.xml']])).baseSchema
      const values = new Set()
      for (const manager of entryManagers) {
        for (const [, entry] of schema.entries[manager]) {
          for (const value of entry.getAttributeValues?.('inLibrary') ?? []) {
            values.add(value)
          }
        }
      }
      assert.deepEqual([...values], ['pmcase'])
    })

    it('merges a shared element that differs only in hedId', async () => {
      const schemas = await build([
        ['testconflict', '2.0.0', mergedPath('testconflict', '2.0.0')],
        ['testclash', '21.0.0', mergedPath('testclash', '21.0.0')],
      ])
      const [, errors] = parseHedString('Shared-item, Clash-one', schemas, false, false, true)
      assert.isEmpty(errors)
    })

    describe('extra-section rows compared directly', () => {
      // A library schema with the given Sources rows, each [name, link, marker], where marker is the spelling of an
      // inLibrary attribute on the row or undefined.
      const library = (name, unmerged, rows) =>
        parseSchemaXML(
          `<HED version="1.0.0" library="${name}" withStandard="8.5.0"${unmerged ? ' unmerged="True"' : ''}>` +
            '<schema></schema><unitClassDefinitions/><unitModifierDefinitions/><valueClassDefinitions/>' +
            '<schemaAttributeDefinitions/><propertyDefinitions/><schemaSources>' +
            rows
              .map(
                ([source, link, marker]) =>
                  `<schemaSource><name>${source}</name><link>${link}</link>` +
                  (marker ? `<attribute><name>${marker}</name><value>${name}</value></attribute>` : '') +
                  '</schemaSource>',
              )
              .join('') +
            '</schemaSources></HED>',
        )
      const conflictCode = (schemaXmls) => {
        try {
          checkExtraRowConflicts(schemaXmls)
          return undefined
        } catch (error) {
          return error.issue?.internalCode
        }
      }

      it('recognizes the inLibrary mark of a merged row in any capitalization', () => {
        for (const marker of ['inLibrary', 'InLibrary', 'INLIBRARY']) {
          const first = library('a', false, [['S', 'https://example.org/a', marker]])
          const second = library('b', false, [['S', 'https://example.org/b', marker]])
          assert.strictEqual(conflictCode([first, second]), 'lazyPartneredSchemasConflictingRow', marker)
        }
      })

      // The standard schema partner 8.5.0 with its Sources row Original, or another link for it.
      const partner = (link = 'https://www.hedtags.org') =>
        parseSchemaXML(
          '<HED version="8.5.0"><schema></schema><unitClassDefinitions/><unitModifierDefinitions/>' +
            '<valueClassDefinitions/><schemaAttributeDefinitions/><propertyDefinitions/><schemaSources>' +
            `<schemaSource><name>Original</name><link>${link}</link></schemaSource>` +
            '</schemaSources></HED>',
        )
      // A merged library file with the partner's row Original and its own rows.
      const merged = (name, ownRows, partnerFirst = true) => {
        const partnerRow = ['Original', 'https://www.hedtags.org']
        const own = ownRows.map(([source, link]) => [source, link, 'inLibrary'])
        return library(name, false, partnerFirst ? [partnerRow, ...own] : [...own, partnerRow])
      }

      it('loads library rows that repeat a partner row with the same contents, in either form', () => {
        for (const key of ['Original', 'ORIGINAL']) {
          const unmerged = (name) => library(name, true, [[key, 'https://www.hedtags.org']])
          const same = [[key, 'https://www.hedtags.org']]
          assert.isUndefined(conflictCode([partner(), unmerged('a')]), `${key}: unmerged alone`)
          assert.isUndefined(conflictCode([partner(), unmerged('a'), unmerged('b')]), `${key}: unmerged`)
          assert.isUndefined(conflictCode([merged('a', same)]), `${key}: merged alone`)
          assert.isUndefined(conflictCode([merged('a', same, false)]), `${key}: merged, library row first`)
          assert.isUndefined(conflictCode([merged('a', same), merged('b', same)]), `${key}: merged`)
          assert.isUndefined(conflictCode([merged('a', same), unmerged('b')]), `${key}: merged and unmerged`)
        }
      })

      it('rejects library rows that repeat a partner key with other contents, alone or in a group', () => {
        for (const key of ['Original', 'ORIGINAL']) {
          const unmerged = (name) => library(name, true, [[key, `https://example.org/${name}`]])
          const own = (name) => [[key, `https://example.org/${name}`]]
          for (const [label, schemas] of [
            ['unmerged alone', [partner(), unmerged('a')]],
            ['unmerged', [partner(), unmerged('a'), unmerged('b')]],
            ['merged alone', [merged('a', own('a'))]],
            ['merged, library row first', [merged('a', own('a'), false)]],
            ['merged', [merged('a', own('a')), merged('b', own('b'))]],
            ['merged and unmerged', [merged('a', own('a')), unmerged('b')]],
          ]) {
            assert.strictEqual(conflictCode(schemas), 'lazyPartneredSchemasConflictingRow', `${key}: ${label}`)
          }
        }
      })

      it('compares keys without regard to case and does not report their case as a difference', () => {
        const first = library('a', true, [['Shared', 'https://example.org/one']])
        assert.isUndefined(conflictCode([first, library('b', true, [['SHARED', 'https://example.org/one']])]))
        assert.strictEqual(
          conflictCode([first, library('b', true, [['SHARED', 'https://example.org/two']])]),
          'lazyPartneredSchemasConflictingRow',
        )
        try {
          checkExtraRowConflicts([first, library('b', true, [['SHARED', 'https://example.org/two']])])
        } catch (error) {
          assert.include(error.message, 'different link')
          assert.notInclude(error.message, 'different link, name')
          assert.notInclude(error.message, 'different name')
        }
      })

      it('reads schemas given as a single-use iterable in both passes', () => {
        const first = library('a', true, [['Shared', 'https://example.org/one']])
        const second = library('b', true, [['SHARED', 'https://example.org/two']])
        assert.strictEqual(conflictCode([first, second].values()), 'lazyPartneredSchemasConflictingRow')
      })

      it('compares every row of a key repeated within one schema with the other schemas, not with each other', () => {
        const repeated = library('a', true, [
          ['S', 'https://example.org/one'],
          ['S', 'https://example.org/two'],
        ])
        assert.isUndefined(conflictCode([repeated]))
        for (const link of ['https://example.org/one', 'https://example.org/two']) {
          assert.strictEqual(
            conflictCode([repeated, library('b', true, [['S', link]])]),
            'lazyPartneredSchemasConflictingRow',
            link,
          )
        }
      })
    })
  })
})
