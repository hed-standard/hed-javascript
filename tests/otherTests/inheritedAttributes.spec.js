import chai from 'chai'
const assert = chai.assert
import { beforeAll, describe, it } from '@jest/globals'

import { buildSchemas, buildSchemasFromVersion } from '../../src/schema/init'
import { SchemaSpec, SchemasSpec } from '../../src/schema/specs'
import { BidsSidecar, BidsTsvFile } from '../../src/bids'
import parseTSV from '../../src/bids/tsvParser'
import { Definition, DefinitionManager } from '../../src/parser/definitionManager'
import { parseHedString } from '../../src/parser/parser'

// The test library testinherit 1.0.0 (partnered with standard 8.5.0) has Uniq-thing (unique) with the child
// Uniq-child and the sibling Uniq-thing-other, Top-thing (topLevelTagGroup) with the child Top-child, and the
// unrelated Top-other (topLevelTagGroup). No released schema has such tags with a child.
const testinheritPath = 'tests/schemaData/HED_testinherit_1.0.0.xml'

describe('Inherited unique and topLevelTagGroup attributes', () => {
  let inheritSchemas
  let standardSchemas

  beforeAll(async () => {
    const specs = new SchemasSpec().addSchemaSpec(new SchemaSpec('', '1.0.0', 'testinherit', testinheritPath))
    inheritSchemas = await buildSchemas(specs)
    standardSchemas = await buildSchemasFromVersion('8.5.0')
  })

  // The HED codes of the errors (not warnings) in a list of Issue or BidsHedIssue objects.
  const errorCodes = (issues) =>
    issues
      .filter((issue) => (issue.severity ?? issue.level) === 'error')
      .map((issue) => issue.hedIssue?.hedCode ?? issue.hedCode)

  const newDefManager = (hedSchemas) => {
    const defManager = new DefinitionManager()
    const [definition, issues] = Definition.createDefinition('(Definition/MyColor, (Label/Pie))', hedSchemas)
    assert.isEmpty(issues, 'the test definition should be valid')
    defManager.addDefinition(definition)
    return defManager
  }

  const validateString = (hedString, hedSchemas = inheritSchemas) => {
    const [, errorIssues] = parseHedString(hedString, hedSchemas, false, false, true)
    return errorCodes(errorIssues)
  }

  const validateSidecar = (annotation, hedSchemas = inheritSchemas) => {
    const sidecar = { event_code: { HED: { face: annotation } } }
    const bidsSidecar = new BidsSidecar('sidecar', { path: 'sidecar.json' }, sidecar, newDefManager(hedSchemas))
    return errorCodes(bidsSidecar.validate(hedSchemas))
  }

  const validateEvents = (tsvText, hedSchemas = inheritSchemas) => {
    const tsvFile = new BidsTsvFile('events', { path: 'events.tsv' }, parseTSV(tsvText), {}, newDefManager(hedSchemas))
    return errorCodes(tsvFile.validate(hedSchemas))
  }

  // TAG_NOT_UNIQUE: a tag with unique and its descendants, taken
  // together, occur at most once in the annotation of an event.
  describe('unique counts a tag and its descendants together (TAG_NOT_UNIQUE)', () => {
    const cases = [
      ['Uniq-thing, (Uniq-thing, Red)', ['TAG_NOT_UNIQUE']],
      ['Uniq-thing, Uniq-child', ['TAG_NOT_UNIQUE']],
      ['Uniq-child, Uniq-thing', ['TAG_NOT_UNIQUE']],
      ['Uniq-child, (Uniq-child, Red)', ['TAG_NOT_UNIQUE']],
      ['Uniq-child, Red', []],
      ['Uniq-thing, Uniq-thing-other', []],
      ['Uniq-thing-other, (Uniq-thing-other, Red)', []],
    ]
    it.each(cases)('string "%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateString(hedString), expected)
    })
    it.each(cases)('sidecar "%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateSidecar(hedString), expected)
    })

    it('joins the rows of one event marker', () => {
      assert.deepEqual(validateEvents('onset\tduration\tHED\n1.0\t0\tUniq-thing\n1.0\t0\tUniq-child\n'), [
        'TAG_NOT_UNIQUE',
      ])
      assert.isEmpty(validateEvents('onset\tduration\tHED\n1.0\t0\tUniq-thing\n2.0\t0\tUniq-child\n'))
    })

    // A group with Delay is moved to its delayed time and takes no part in the checks of its
    // own row, so it is its own scope. HED strings and sidecar values, which have no time, are checked the same way.
    describe('a group moved by Delay is its own scope', () => {
      const scopeCases = [
        ['Uniq-thing, (Delay/2 s, (Uniq-child))', []],
        ['(Delay/1 s, (Uniq-thing)), (Delay/2 s, (Uniq-child))', []],
        ['(Delay/2 s, (Uniq-thing, Uniq-child))', ['TAG_NOT_UNIQUE']],
        ['Uniq-thing, Uniq-child, (Delay/2 s, (Red))', ['TAG_NOT_UNIQUE']],
        ['Uniq-thing, (Delay/2 s, Uniq-child)', ['TAG_NOT_UNIQUE']],
      ]
      it.each(scopeCases)('string "%s" gives %j', (hedString, expected) => {
        assert.deepEqual(validateString(hedString), expected)
      })
      it.each(scopeCases)('sidecar "%s" gives %j', (hedString, expected) => {
        assert.deepEqual(validateSidecar(hedString), expected)
      })

      it('checks the moved group in the event marker at its delayed time', () => {
        const events = (rows) => validateEvents('onset\tduration\tHED\n' + rows.join('\n') + '\n')
        assert.isEmpty(events(['1.0\t0\tUniq-thing, (Delay/2 s, (Uniq-child))']))
        assert.isEmpty(events(['1.0\t0\t(Delay/1 s, (Uniq-thing)), (Delay/2 s, (Uniq-child))']))
        assert.deepEqual(events(['1.0\t0\t(Delay/2 s, (Uniq-thing)), (Delay/2 s, (Uniq-child))']), ['TAG_NOT_UNIQUE'])
        assert.deepEqual(events(['1.0\t0\t(Delay/2 s, (Uniq-thing))', '3.0\t0\tUniq-child']), ['TAG_NOT_UNIQUE'])
        assert.isEmpty(events(['1.0\t0\t(Delay/2 s, (Uniq-thing))', '1.0\t0\tUniq-child']))
      })

      // The scopes depend on the form of the group, not on the value of Delay, so a placeholder value is scoped as
      // the row it becomes.
      it('scopes a placeholder Delay value by the form of its group', () => {
        const sidecar = { delay: { HED: 'Uniq-thing, (Delay/# s, (Uniq-child))' } }
        const bidsSidecar = new BidsSidecar('sidecar', { path: 'sidecar.json' }, sidecar, newDefManager(inheritSchemas))
        assert.isEmpty(errorCodes(bidsSidecar.validate(inheritSchemas)))
        const tsvFile = new BidsTsvFile(
          'events',
          { path: 'events.tsv' },
          parseTSV('onset\tduration\tdelay\n1.0\t0\t2\n'),
          sidecar,
          newDefManager(inheritSchemas),
        )
        assert.isEmpty(errorCodes(tsvFile.validate(inheritSchemas)))
      })
    })
  })

  // TAG_GROUP_ERROR: a top-level group holds at most one tag with
  // topLevelTagGroup; a tag and its descendant count as two.
  // DEFINITION_INVALID: the contents of a definition hold no tag with unique, own or inherited, at any level.
  describe('a definition holds no unique tag (DEFINITION_INVALID)', () => {
    const cases = [
      ['(Definition/Apple, (Uniq-thing))', ['DEFINITION_INVALID']],
      ['(Definition/Apple, (Red, (Uniq-thing)))', ['DEFINITION_INVALID']],
      ['(Definition/Apple, (Uniq-child))', ['DEFINITION_INVALID']],
      ['(Definition/Apple, (Uniq-thing, Uniq-child))', ['DEFINITION_INVALID']],
      ['(Definition/Apple, (Event-context, Red))', ['DEFINITION_INVALID']],
      ['(Definition/Apple, (Uniq-thing-other))', []],
      ['(Definition/Apple, (Red, (Blue)))', []],
    ]
    it.each(cases)('sidecar "%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateSidecar(hedString), expected)
    })
    it.each(cases)('external definition "%s" gives %j', (hedString, expected) => {
      const [, issues] = Definition.createDefinition(hedString, inheritSchemas)
      assert.deepEqual(errorCodes(issues), expected)
    })

    it('names the definition and the tag in the message', () => {
      const [, issues] = Definition.createDefinition('(Definition/Apple, (Red, (Uniq-child)))', inheritSchemas)
      assert.lengthOf(issues, 1)
      assert.equal(issues[0].internalCode, 'uniqueTagInDefinition')
      assert.include(issues[0].message, 'Definition/Apple')
      assert.include(issues[0].message, 'Uniq-child')
    })

    it('allows a unique tag beside the use of a definition', () => {
      assert.isEmpty(validateString('Def/MyColor, Uniq-thing'))
    })
  })

  describe('one topLevelTagGroup tag per top-level group (TAG_GROUP_ERROR)', () => {
    const cases = [
      ['(Top-thing, Top-child)', ['TAG_GROUP_ERROR']],
      ['(Top-thing, Top-other)', ['TAG_GROUP_ERROR']],
      ['(Top-child, Top-other, Red)', ['TAG_GROUP_ERROR']],
      ['(Top-child, Red)', []],
      ['(Top-thing, Red), (Top-child, Blue)', []],
    ]
    it.each(cases)('string "%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateString(hedString), expected)
    })
    it.each(cases)('sidecar "%s" gives %j', (hedString, expected) => {
      assert.deepEqual(validateSidecar(hedString), expected)
    })

    it('checks the assembled row', () => {
      assert.deepEqual(validateEvents('onset\tduration\tHED\n1.0\t0\t(Top-thing, Top-child)\n'), ['TAG_GROUP_ERROR'])
      assert.isEmpty(validateEvents('onset\tduration\tHED\n1.0\t0\t(Top-child, Red)\n'))
    })

    it('leaves the reserved tags of a standard schema to their own rules', () => {
      assert.isEmpty(validateString('(Onset, Delay/3 s, Def/MyColor)', standardSchemas))
      assert.deepEqual(validateString('(Onset, Offset)', standardSchemas), ['TAG_GROUP_ERROR'])
      assert.deepEqual(validateString('(Onset, Def/MyColor, Offset)', standardSchemas), ['TAG_GROUP_ERROR'])
    })
  })
})

// The fixture testvalueinherit 1.0.0 has Grp-parent (tagGroup), Top-parent (topLevelTagGroup), Uniq-parent (unique) and
// Ext-parent (extensionAllowed), each with a child that takes a value (Grp-valued/#, ...); Top-parent also has
// Top-child. A tag that takes a value inherits tagGroup, topLevelTagGroup and unique like any other descendant.
describe('Inherited attributes of tags that take a value', () => {
  let valueSchemas

  beforeAll(async () => {
    const path = 'tests/schemaData/HED_testvalueinherit_1.0.0.xml'
    const specs = new SchemasSpec().addSchemaSpec(new SchemaSpec('', '1.0.0', 'testvalueinherit', path))
    valueSchemas = await buildSchemas(specs)
  })

  it.each([
    ['grp-valued', 'tagGroup'],
    ['top-valued', 'topLevelTagGroup'],
    ['uniq-valued', 'unique'],
  ])('%s has %s', (key, attribute) => {
    assert.isTrue(valueSchemas.getSchema('').entries.tags.getEntry(key).booleanAttributeNames.has(attribute))
  })

  // A tag with a "#" child cannot be extended, so it does not inherit extensionAllowed.
  it('does not give extensionAllowed to a tag with a "#" child or to the "#"', () => {
    const tags = valueSchemas.getSchema('').entries.tags
    assert.isTrue(tags.getEntry('ext-parent').booleanAttributeNames.has('extensionAllowed'))
    assert.isFalse(tags.getEntry('ext-valued').booleanAttributeNames.has('extensionAllowed'))
    assert.isFalse(tags.getEntry('ext-valued').valueTag.booleanAttributeNames.has('extensionAllowed'))
  })

  it('does not give extensionAllowed to Age in 8.5.0, though Agent-trait has it', async () => {
    const tags = (await buildSchemasFromVersion('8.5.0')).getSchema('').entries.tags
    assert.isTrue(tags.getEntry('agent-trait').booleanAttributeNames.has('extensionAllowed'))
    assert.isFalse(tags.getEntry('age').booleanAttributeNames.has('extensionAllowed'))
  })

  it('reads what follows a tag with a "#" child as its value, not as an extension', () => {
    const [parsedString, errorIssues] = parseHedString('Ext-valued/abc', valueSchemas, false, false, true)
    assert.isEmpty(errorIssues)
    const [tag] = parsedString.tags
    assert.isDefined(tag.takesValueTag)
    assert.strictEqual(tag.value, 'abc')
  })

  it.each([
    ['Grp-valued/abc', ['TAG_GROUP_ERROR']],
    ['(Grp-valued/abc)', []],
    ['Top-valued/abc', ['TAG_GROUP_ERROR']],
    ['((Top-valued/abc))', ['TAG_GROUP_ERROR']],
    ['(Top-child, Top-valued/abc)', ['TAG_GROUP_ERROR']],
    ['(Top-valued/abc)', []],
    ['Uniq-valued/a, Uniq-valued/b', ['TAG_NOT_UNIQUE']],
    ['Uniq-parent, Uniq-valued/a', ['TAG_NOT_UNIQUE']],
    ['Uniq-valued/a, Red', []],
    ['Ext-valued/abc', []],
  ])('string "%s" gives %j', (hedString, expected) => {
    const [, errorIssues] = parseHedString(hedString, valueSchemas, false, false, true)
    assert.deepEqual(
      errorIssues.filter((issue) => issue.level === 'error').map((issue) => issue.hedCode),
      expected,
    )
  })
})

// The schema makes isPartOf, relatedTag and suggestedTag inherited (they have no annotationProperty). No validation
// uses them, but each tag's value attributes include its ancestors' values after its own, closest first, as in
// hed-python; a "#" child inherits them too.
describe('Inherited isPartOf, relatedTag and suggestedTag attributes', () => {
  let tags

  beforeAll(async () => {
    tags = (await buildSchemasFromVersion('8.5.0')).getSchema('').entries.tags
  })

  const cases = [
    ['event', 'Event', ['Task-property']],
    ['experiment-control', 'a child without its own value', ['Task-property']],
    ['sensory-event', 'own values first', ['Task-event-role', 'Sensory-presentation', 'Task-property']],
    ['luminance-contrast-#', 'a "#" child', ['Percentage', 'Ratio']],
  ]
  it.each(cases)('suggestedTag of %s (%s) is %j', (key, label, expected) => {
    assert.deepEqual(tags.getEntry(key).valueAttributeNames.get('suggestedTag'), expected)
  })

  // The fixture testrelations 1.0.0 sets all three attributes on each tag of the chain Rel-top (Red, Blue), Rel-middle
  // (Green, Red) and Rel-bottom (Blue, Yellow), which has a "#" child.
  describe('own values first, then the closest ancestor first, without repeats', () => {
    let relationTags

    beforeAll(async () => {
      const path = 'tests/schemaData/HED_testrelations_1.0.0.xml'
      const specs = new SchemasSpec().addSchemaSpec(new SchemaSpec('', '1.0.0', 'testrelations', path))
      relationTags = (await buildSchemas(specs)).getSchema('').entries.tags
    })

    const chain = [
      ['rel-top', ['Red', 'Blue']],
      ['rel-middle', ['Green', 'Red', 'Blue']],
      ['rel-bottom', ['Blue', 'Yellow', 'Green', 'Red']],
      ['rel-bottom-#', ['Blue', 'Yellow', 'Green', 'Red']],
    ]
    const cases = ['isPartOf', 'relatedTag', 'suggestedTag'].flatMap((attribute) =>
      chain.map(([key, expected]) => [attribute, key, expected]),
    )
    it.each(cases)('%s of %s is %j', (attribute, key, expected) => {
      assert.deepEqual(relationTags.getEntry(key).valueAttributeNames.get(attribute), expected)
    })
  })
})
