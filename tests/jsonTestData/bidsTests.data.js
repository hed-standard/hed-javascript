import { BidsHedIssue } from '../../src/bids'
import { generateIssue } from '../../src/issues/issues'

export const bidsTestData = [
  {
    name: 'valid-bids-datasets-with-limited-hed',
    description: 'HED or data is missing in various places',
    tests: [
      {
        testname: 'no-hed-at-all-but-both-tsv-json-non-empty',
        explanation: 'Neither the sidecar or tsv has HED but neither non-empty',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            description: 'Duration of the event in seconds.',
          },
        },
        eventsString: 'onset\tduration\n' + '7\t4',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'only-header-in-tsv-with-return',
        explanation: 'TSV only has header and trailing return and white space',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            description: 'Duration of the event in seconds.',
          },
        },
        eventsString: 'onset\tduration\n  ',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'empty-json-empty-tsv',
        explanation: 'Both sidecar and tsv are empty except for white space',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: '\n  \n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
    ],
  },
  {
    name: 'invalid-syntax',
    description: 'Syntax errors in various places',
    tests: [
      {
        testname: 'mismatched-parentheses-in-tsv',
        explanation: 'HED column has mismatched parentheses',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '7\t4\t(Red, Def/MyColor',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('unclosedParenthesis', {
              index: '0',
              string: '(Red, Def/MyColor',
              tsvLine: '2',
              msg: 'Unclosed group due to unmatched "(".',
            }),
            {
              path: 'mismatched-parentheses-in-tsv.tsv',
            },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('unclosedParenthesis', {
              index: '0',
              string: '(Red, Def/MyColor',
              tsvLine: '2',
              msg: 'Unclosed group due to unmatched "(".',
            }),
            { path: 'mismatched-parentheses-in-tsv.tsv' },
            { tsvLine: 2 },
          ),
        ],
      },
    ],
  },
  {
    name: 'invalid-tag-tests',
    description: 'JSON is valid but tsv is invalid',
    tests: [
      {
        testname: 'invalid-bad-tag-in-tsv',
        explanation: 'Unrelated sidecar is valid but HED column tag is invalid',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '7\t4\tBaloney',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              msg: 'Tag extensions must have a parent in the HED schema.',
              tsvLine: '2',
            }),
            {
              path: 'invalid-bad-tag-in-tsv.tsv',
            },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              msg: 'Tag extensions must have a parent in the HED schema.',
              tsvLine: 2,
            }),
            { path: 'invalid-bad-tag-in-tsv.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-bad-tag-in-JSON',
        explanation: 'Sidecar has a bad tag but tsv HED column tag is valid',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), Baloney',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n' + '7\t4\tface\tGreen',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              sidecarKey: 'event_code',
              filePath: 'invalid-bad-tag-in-JSON.json',
              msg: 'Tag extensions must have a parent in the HED schema.',
            }),
            { path: 'invalid-bad-tag-in-JSON.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              sidecarKey: 'event_code',
              filePath: 'invalid-bad-tag-in-JSON.tsv',
              msg: 'Tag extensions must have a parent in the HED schema.',
            }),
            {
              path: 'invalid-bad-tag-in-JSON.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-bad-value-tag-in-JSON',
        explanation: 'Sidecar has a bad takes value tag but tsv HED column tag is valid',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue)',
            },
          },
          bad_tag: {
            HED: 'Glabel/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n' + '7\t4\tface\tGreen',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Glabel/#',
              sidecarKey: 'bad_tag',
              msg: 'Tag extensions must have a parent in the HED schema.',
              filePath: 'invalid-bad-value-tag-in-JSON.json',
            }),
            {
              path: 'invalid-bad-value-tag-in-JSON.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Glabel/#',
              sidecarKey: 'bad_tag',
              msg: 'Tag extensions must have a parent in the HED schema.',
              filePath: 'invalid-bad-value-tag-in-JSON.tsv',
            }),
            {
              path: 'invalid-bad-value-tag-in-JSON.tsv',
            },
          ),
        ],
      },
      {
        testname: 'valid-json-invalid-value-class-on-combo',
        explanation: 'Sidecar is valid but when combined with tsv, tag value has invalid value class',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue)',
            },
          },
          bad_value: {
            HED: 'label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tbad_value\n' + '7\t4\tface\tapple blank',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidValueCharacter', {
              character: ' ',
              codePoint: 'U+0020',
              index: 11,
              tag: 'label/apple blank',
              allows: 'nameClass allows letters, digits, hyphen, underscore, nonascii',
              charSet: 'letters, digits, hyphen, underscore, nonascii',
              tsvLine: '2',
            }),
            {
              path: 'valid-json-invalid-value-class-on-combo.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-bad-tag-in-JSON-no-use',
        explanation: 'Bad tag in JSON',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow)), Baloney',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '7\t4\tGreen',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              sidecarKey: 'event_code',
              msg: 'Tag extensions must have a parent in the HED schema.',
              filePath: 'invalid-bad-tag-in-JSON-no-use.json',
            }),
            {
              path: 'invalid-bad-tag-in-JSON-no-use.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              sidecarKey: 'event_code',
              msg: 'Tag extensions must have a parent in the HED schema.',
              filePath: 'invalid-bad-tag-in-JSON-no-use.tsv',
            }),
            {
              path: 'invalid-bad-tag-in-JSON-no-use.tsv',
            },
          ),
        ],
      },
      {
        testname: 'valid-sidecar-tsv-curly-brace',
        explanation: 'The sidecar is valid, but tsv HED column has braces}',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n' + '7\t4\tface\tRed,{blue}',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(generateIssue('curlyBracesInHedColumn', { string: 'Red,{blue}', tsvLine: '2' }), {
            path: 'valid-sidecar-tsv-curly-brace.tsv',
          }),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(generateIssue('curlyBracesInHedColumn', { string: 'Red,{blue}', tsvLine: '2' }), {
            path: 'valid-sidecar-tsv-curly-brace.tsv',
          }),
        ],
      },
    ],
  },
  {
    name: 'duplicate-tag-tests',
    description: 'Duplicate tags can appear in isolation or in combination',
    tests: [
      {
        testname: 'valid-no-duplicate-tsv',
        explanation: 'No duplicates in tsv, no groups, no JSON',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tEvent/Sensory-event,Item/Object, Purple\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-duplicate-tsv',
        explanation: 'Duplicate at different level in tsv',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '(Item/Object, Sensory-event)',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\n' +
          '19\t6\tball\tEvent/Sensory-event,Item/Object, Purple, (Item/Object, Purple)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-repeats-different-nesting-tsv',
        explanation: 'Duplicate groups not at same level in tsv',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\t(Red, Blue, (Green)), (Red, Blue, ((Green)))\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-duplicate-groups-first-level-tsv',
        explanation: 'The HED string has first level duplicate groups',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          vehicle: {
            HED: {
              car: 'Car',
              train: 'Train',
              boat: 'Boat',
            },
          },
        },
        eventsString: 'onset\tduration\tvehicle\tHED\n' + '19\t6\tboat\t(Green, Blue),(Green, Blue)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Blue,Green)]', string: '(Green, Blue),(Green, Blue)' }),
            {
              path: 'invalid-duplicate-groups-first-level-tsv.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Blue,Green)]', string: '(Green, Blue),(Green, Blue)' }),
            {
              path: 'invalid-duplicate-groups-first-level-tsv.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-different-forms-same-tag-tsv',
        explanation: 'Duplicate tags in different forms',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tTrain,Vehicle/Train\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Train]', string: 'Train,Vehicle/Train' }),
            { path: 'invalid-different-forms-same-tag-tsv.tsv' },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Train]', string: 'Train,Vehicle/Train' }),
            { path: 'invalid-different-forms-same-tag-tsv.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-repeated-nested-groups-tsv',
        explanation: 'The HED string has first level repeated nested groups',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          vehicle: {
            HED: {
              car: 'Car',
              train: 'Train',
              boat: 'Boat',
            },
          },
        },
        eventsString:
          'onset\tduration\tvehicle\tHED\n' +
          '19\t6\tboat\t(Red, (Blue, Green, (Yellow)), Red, (Blue, Green, (Yellow)))\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((Yellow),Blue,Green)],[Red]',
              string: '(Red, (Blue, Green, (Yellow)), Red, (Blue, Green, (Yellow)))',
            }),
            {
              path: 'invalid-repeated-nested-groups-tsv.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((Yellow),Blue,Green)],[Red]',
              string: '(Red, (Blue, Green, (Yellow)), Red, (Blue, Green, (Yellow)))',
            }),
            {
              path: 'invalid-repeated-nested-groups-tsv.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-first-level-duplicate-combo',
        explanation: 'Each is okay but when combined, duplicate tag',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          vehicle: {
            HED: {
              car: 'Car',
              train: 'Train',
              boat: 'Boat',
            },
          },
          speed: {
            HED: 'Speed/# mph',
          },
          transport: {
            HED: {
              car: 'Car',
              train: 'Train',
              boat: 'Boat',
              maglev: 'Vehicle',
            },
          },
        },
        eventsString: 'onset\tduration\tvehicle\ttransport\tspeed\n' + '19\t6\tboat\tboat\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Boat]', string: 'Boat,Boat,Speed/5 mph' }),
            {
              path: 'invalid-first-level-duplicate-combo.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-first-level-duplicate-combo-reordered',
        explanation: 'Each is okay but when combined, duplicate group in different order',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '(Green, Purple), Blue, Orange',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n' + '19\t6\tball\tWhite,(Purple, Green), (Orange)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[(Green,Purple)]',
              string: '(Green, Purple), Blue, Orange,White,(Purple, Green), (Orange)',
            }),
            {
              path: 'invalid-first-level-duplicate-combo-reordered.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-nested-duplicate-json-reordered',
        explanation: 'Deeply nested duplicates in JSON entry reordered',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange, (White, (((Purple, Black), Blue, Orange)),  Green)',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n' + '19\t6\tball\tSensory-event\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((((Black,Purple),Blue,Orange)),Green,White)]',
              string:
                '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange, (White, (((Purple, Black), Blue, Orange)),  Green)',
            }),
            {
              path: 'invalid-nested-duplicate-json-reordered.json',
            },
            { sidecarKey: 'event_code', filePath: 'invalid-nested-duplicate-json-reordered.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((((Black,Purple),Blue,Orange)),Green,White)]',
              string:
                '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange, (White, (((Purple, Black), Blue, Orange)),  Green)',
            }),
            {
              path: 'invalid-nested-duplicate-json-reordered.tsv',
            },
            { sidecarKey: 'event_code', filePath: 'invalid-nested-duplicate-json-reordered.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-nested-duplicate-combo-reordered',
        explanation: 'Deeply nested duplicates reordered',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\n' + '19\t6\tball\t(White, (((Purple, Black), Blue, Orange)),  Green)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((((Black,Purple),Blue,Orange)),Green,White)]',
              string:
                '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange,(White, (((Purple, Black), Blue, Orange)),  Green)',
            }),
            {
              path: 'invalid-nested-duplicate-combo-reordered.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-multiple-rows',
        explanation: 'Duplicates across rows.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\n' +
          '19\t0\tball\t(Red, Blue, Green)\n' +
          '20\t0\tball\t(Blue, Red, Green)\n19\t0\tn/a\t(Blue, Red, Green)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'invalid-duplicate-multiple-rows.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[(Blue,Green,Red)]',
              string: '(Red, Blue, Green),(Blue, Red, Green)',
            }),
            {
              path: 'invalid-duplicate-multiple-rows.tsv',
            },
            { tsvLine: '2,4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'invalid-duplicate-multiple-rows.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[(Blue,Green,Red)]',
              string:
                '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange,(Red, Blue, Green),(Blue, Red, Green)',
            }),
            {
              path: 'invalid-duplicate-multiple-rows.tsv',
            },
            { tsvLine: '2,4' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-multiple-onset',
        explanation: 'Duplicates across rows because onsets are the same.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\n' +
          '19\t0\tball\t(Onset, Def/MyColor)\n' +
          '20\t0\tball\t(Blue, Red, Green)\n19\t0\tn/a\t(Def/MyColor, Onset)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'invalid-duplicate-multiple-onset.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[(Def/mycolor,Onset)]',
              string: '(Onset, Def/MyColor),(Def/MyColor, Onset)',
            }),
            {
              path: 'invalid-duplicate-multiple-onset.tsv',
            },
            { tsvLine: '2,4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'invalid-duplicate-multiple-onset.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[(Def/mycolor,Onset)]',
              string:
                '(Green, ((Blue, Orange, (Black, Purple))), White), Blue, Orange,(Onset, Def/MyColor),(Def/MyColor, Onset)',
            }),
            {
              path: 'invalid-duplicate-multiple-onset.tsv',
            },
            { tsvLine: '2,4' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-onsets-equal-as-numbers',
        explanation: 'Rows at 1.0 and 1.00 are one event marker',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\tRed\n1.00\t0\tRed\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red]', string: 'Red,Red' }),
            { path: 'invalid-duplicate-onsets-equal-as-numbers.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red]', string: 'Red,Red' }),
            { path: 'invalid-duplicate-onsets-equal-as-numbers.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-onsets-within-tolerance',
        explanation: 'Rows whose onsets differ by less than 1e-9 are one event marker',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\tRed\n2.0\t0\tBlue\n1.0000000001\t0\tRed\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '1.0000000001', tsvLine: '4' }),
            { path: 'invalid-duplicate-onsets-within-tolerance.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red]', string: 'Red,Red' }),
            { path: 'invalid-duplicate-onsets-within-tolerance.tsv' },
            { tsvLine: '2,4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '1.0000000001', tsvLine: '4' }),
            { path: 'invalid-duplicate-onsets-within-tolerance.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red]', string: 'Red,Red' }),
            { path: 'invalid-duplicate-onsets-within-tolerance.tsv' },
            { tsvLine: '2,4' },
          ),
        ],
      },
      {
        testname: 'valid-onsets-beyond-tolerance',
        explanation: 'Rows whose onsets differ by more than 1e-9 are different event markers',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\tRed\n1.000001\t0\tRed\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-na-onsets-not-joined',
        explanation: 'Rows whose onset is n/a are never joined',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\nn/a\t0\tRed\nn/a\t0\tRed\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-delay-group-at-delayed-time',
        explanation: 'A Delay group is checked at its row time plus the delay, as its inner group',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\t(Delay/2 s, (Red))\n3.0\t0\t(Red)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Red)]', string: '(Red),(Red)' }),
            { path: 'invalid-delay-group-at-delayed-time.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Red)]', string: '(Red),(Red)' }),
            { path: 'invalid-delay-group-at-delayed-time.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
      },
      {
        testname: 'invalid-delay-group-at-delayed-time-within-tolerance',
        explanation: 'A Delay group joins the rows within 1e-9 s of its delayed time',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\t(Delay/2 s, (Red))\n3.0000000001\t0\t(Red)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Red)]', string: '(Red),(Red)' }),
            { path: 'invalid-delay-group-at-delayed-time-within-tolerance.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Red)]', string: '(Red),(Red)' }),
            { path: 'invalid-delay-group-at-delayed-time-within-tolerance.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
      },
      {
        testname: 'invalid-two-delay-groups-at-same-delayed-time',
        explanation: 'Two Delay groups that land at the same time form an event marker with no row there',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\t(Delay/2 s, (Red))\n2.0\t0\t(Delay/1 s, (Red))\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Red)]', string: '(Red),(Red)' }),
            { path: 'invalid-two-delay-groups-at-same-delayed-time.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[(Red)]', string: '(Red),(Red)' }),
            { path: 'invalid-two-delay-groups-at-same-delayed-time.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
      },
      {
        testname: 'invalid-delay-beside-duration-at-delayed-time',
        explanation: 'A Delay beside Duration is checked at the delayed time as its group without the Delay tag',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n2.0\t0\t(Delay/1 s, Duration/2 s, (Red))\n3.0\t0\t(Duration/2 s, (Red))\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((Red),Duration/2 s)]',
              string: '(Duration/2 s, (Red)),(Duration/2 s, (Red))',
            }),
            { path: 'invalid-delay-beside-duration-at-delayed-time.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[((Red),Duration/2 s)]',
              string: '(Duration/2 s, (Red)),(Duration/2 s, (Red))',
            }),
            { path: 'invalid-delay-beside-duration-at-delayed-time.tsv' },
            { tsvLine: '2,3' },
          ),
        ],
      },
      {
        testname: 'valid-delay-group-moved-from-its-row',
        explanation: 'A Delay group is moved to its delayed time, so it does not repeat a group of its own row',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\t(Red), (Delay/2 s, (Red))\n5.0\t0\tBlue\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-delay-group-at-delayed-time-no-repeat',
        explanation: 'A Delay group at its delayed time beside a different group',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\t(Delay/2 s, (Red))\n3.0\t0\t(Blue)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-delay-group-no-row-at-delayed-time',
        explanation: 'A Delay group whose delayed time has no row',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n1.0\t0\t(Delay/2 s, (Red))\n5.0\t0\t(Red)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-duplicate-tags-on-data-rows-1-and-3',
        explanation:
          'Duplicate tags on data rows 1 and 3 (TSV lines 2 and 4) - verifies both line numbers are reported',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t0\tRed, Blue\n' + '20\t0\tGreen\n' + '19\t0\tBlue, Red\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'invalid-duplicate-tags-on-data-rows-1-and-3.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[Blue],[Red]',
              string: 'Red, Blue,Blue, Red',
            }),
            { path: 'invalid-duplicate-tags-on-data-rows-1-and-3.tsv' },
            { tsvLine: '2,4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'invalid-duplicate-tags-on-data-rows-1-and-3.tsv' },
            { tsvLine: '4' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', {
              tags: '[Blue],[Red]',
              string: 'Red, Blue,Blue, Red',
            }),
            { path: 'invalid-duplicate-tags-on-data-rows-1-and-3.tsv' },
            { tsvLine: '2,4' },
          ),
        ],
      },
      {
        testname: 'valid-same-onset-rows-1-and-3-no-duplicate-tags',
        explanation: 'Data rows 1 and 3 share the same onset time but have no duplicate tags - should pass',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t0\tRed\n' + '20\t0\tBlue\n' + '19\t0\tGreen\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'valid-same-onset-rows-1-and-3-no-duplicate-tags.tsv' },
            { tsvLine: '4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('onsetsUnordered', { onset: '19', tsvLine: '4' }),
            { path: 'valid-same-onset-rows-1-and-3-no-duplicate-tags.tsv' },
            { tsvLine: '4' },
          ),
        ],
      },
      {
        testname: 'verify-tsv-line-number-on-row-three',
        explanation: 'Duplicate tag on the third row - verifies the reported tsvLine is 3, not 2',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tGreen\n' + '20\t6\tTrain,Vehicle/Train\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Train]', string: 'Train,Vehicle/Train' }),
            { path: 'verify-tsv-line-number-on-row-three.tsv' },
            { tsvLine: '3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Train]', string: 'Train,Vehicle/Train' }),
            { path: 'verify-tsv-line-number-on-row-three.tsv' },
            { tsvLine: '3' },
          ),
        ],
      },
      {
        testname: 'verify-sidecar-key-name-in-error',
        explanation:
          'Sidecar has two HED keys; only one has a duplicate - verifies the correct key name is reported in the error',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          category_a: {
            HED: {
              x: 'Blue',
              y: 'Green',
            },
          },
          category_b: {
            HED: {
              x: 'Train,Vehicle/Train',
            },
          },
        },
        eventsString: 'onset\tduration\tcategory_a\tcategory_b\n' + '19\t6\tx\tx\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Train]', string: 'Train,Vehicle/Train' }),
            { path: 'verify-sidecar-key-name-in-error.json' },
            { sidecarKey: 'category_b', filePath: 'verify-sidecar-key-name-in-error.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Train]', string: 'Train,Vehicle/Train' }),
            { path: 'verify-sidecar-key-name-in-error.tsv' },
            { sidecarKey: 'category_b', filePath: 'verify-sidecar-key-name-in-error.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-extension-case',
        explanation: 'Tag extensions that differ only in case are the same tag expression',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tRed/Blech, Red/blech\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red/blech]', string: 'Red/Blech, Red/blech' }),
            { path: 'invalid-duplicate-extension-case.tsv' },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red/blech]', string: 'Red/Blech, Red/blech' }),
            { path: 'invalid-duplicate-extension-case.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-def-name-case',
        explanation: 'Definition names that differ only in case are the same tag expression',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tDef/MyColor, Def/mycolor\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Def/mycolor]', string: 'Def/MyColor, Def/mycolor' }),
            { path: 'invalid-duplicate-def-name-case.tsv' },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Def/mycolor]', string: 'Def/MyColor, Def/mycolor' }),
            { path: 'invalid-duplicate-def-name-case.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-duplicate-def-name-case-with-value',
        explanation: 'The name part of a Def is compared without case and its value exactly',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tDef/Acc/4.5, def/acc/4.5\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Def/acc/4.5]', string: 'Def/Acc/4.5, def/acc/4.5' }),
            { path: 'invalid-duplicate-def-name-case-with-value.tsv' },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Def/acc/4.5]', string: 'Def/Acc/4.5, def/acc/4.5' }),
            { path: 'invalid-duplicate-def-name-case-with-value.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'valid-values-differ-in-case',
        explanation:
          'Values are compared as written: Label/abc and Label/ABC differ, so do Def/Acc/4.5 and Def/Acc/4.6',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tLabel/abc, Label/ABC, Def/Acc/4.5, Def/Acc/4.6\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
    ],
  },
  {
    name: 'curly-brace-tests',
    description: 'Curly braces tested in various places',
    tests: [
      {
        testname: 'valid-curly-brace-in-sidecar-with-value-splice',
        explanation: 'Valid curly brace in sidecar and valid value is spliced in',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tbig-one\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'splice-of-top-level-tag',
        explanation: 'A top-level tag group tag is part of a splice',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: 'Duration/#',
          },
          event_code: {
            HED: {
              face: '({duration}, ((Red, Blue), {ball_type}))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tbig-one\n25\t5\tface\tother-one\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'bad-splice-of-top-level-tag',
        explanation: 'A top-level tag group tag is part of a splice but gives invalid combo',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: '(Duration/#, (Red, Blue))',
          },
          event_code: {
            HED: {
              face: '({duration}, ((Red, Blue), {ball_type}))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tbig-one\n25\t5\tface\tother-one\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              tag: 'Duration/5',
              string: '((Duration/5, (Red, Blue)), ((Red, Blue), Label/other-one))',
            }),
            { path: 'bad-splice-of-top-level-tag.tsv' },
            { tsvLine: 3 },
          ),
        ],
      },
      {
        testname: 'bad-group-for-top-level-tag-no-splice',
        explanation: 'A top-level tag group tag has no group and no splice should give sidecar error',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: 'Duration/#, (Red, Blue)',
          },
          event_code: {
            HED: {
              face: '(Red, Blue)',
              ball: 'Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tbig-one\n25\t5\tface\tother-one\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              tag: 'Duration/#',
              string: 'Duration/#, (Red, Blue)',
              sidecarKey: 'duration',
              filePath: 'bad-group-for-top-level-tag-no-splice.json',
            }),
            {
              path: 'bad-group-for-top-level-tag-no-splice.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              tag: 'Duration/#',
              string: 'Duration/#, (Red, Blue)',
              sidecarKey: 'duration',
              filePath: 'bad-group-for-top-level-tag-no-splice.tsv',
            }),
            {
              path: 'bad-group-for-top-level-tag-no-splice.tsv',
            },
          ),
        ],
      },
      {
        testname: 'bad-group-for-top-level-tag-other-splice',
        explanation: 'A non-spliced top-level tag group tag has no group should give sidecar error',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: 'Duration/#, (Red, Blue)',
          },
          event_code: {
            HED: {
              face: '(Red, Blue)',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tbig-one\n25\t5\tface\tother-one\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              tag: 'Duration/#',
              string: 'Duration/#, (Red, Blue)',
              filePath: 'bad-group-for-top-level-tag-other-splice.json',
              sidecarKey: 'duration',
            }),
            {
              path: 'bad-group-for-top-level-tag-other-splice.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              tag: 'Duration/#',
              string: 'Duration/#, (Red, Blue)',
              filePath: 'bad-group-for-top-level-tag-other-splice.tsv',
              sidecarKey: 'duration',
            }),
            {
              path: 'bad-group-for-top-level-tag-other-splice.tsv',
            },
          ),
        ],
      },
      {
        testname: 'splice-of-non-top-level-tag',
        explanation: 'A top-level tag group tag is part of a splice',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: 'Parameter-value/#',
          },
          event_code: {
            HED: {
              face: '({duration}, ((Red, Blue), {ball_type}))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tbig-one\n25\t5\tface\tother-one\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'splice-of-non-existent-column',
        explanation:
          '(Warning) A splice corresponds to a non-existent column in the tsv, but should not result in empty tag.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: 'Parameter-value/#',
          },
          event_code: {
            HED: {
              face: '({duration}, ((Red, Blue), {ball_type}))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\n' + '19\t6\tball\n25\t5\tface\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('sidecarSpliceColumnMissing', {
              column: 'ball_type',
              filePath: 'splice-of-non-existent-column.tsv',
            }),
            {
              path: 'splice-of-non-existent-column.tsv',
            },
          ),
        ],
      },
      {
        testname: 'valid-curly-brace-in-sidecar-with-tsv-n/a',
        explanation: 'Valid curly brace in sidecar and valid tsv with n/a',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow)), ({HED})',
              ball: '{response_time}, (Def/Acc/3.5)',
            },
          },
          response_time: {
            Description: 'Has description with HED',
            HED: 'Parameter-value/#',
          },
        },
        eventsString:
          'onset\tduration\tresponse_time\tevent_code\tHED\n4.5\t 0\t3.4\tface\tBlue\n5.0\t0\t6.8\tball\tGreen, Def/MyColor\n5.2\t0\tn/a\tface\t\n5.5\t0\t7.3\tface\tn/a\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-curly-brace-in-sidecar-with-category-splice',
        explanation: 'Valid curly brace in sidecar and valid value is spliced in',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            HED: {
              beginner: 'Small',
              advanced: 'Large',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tadvanced\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-curly-brace-in-sidecar-with-n/a-splice',
        explanation: 'Valid curly brace in sidecar and but tsv splice entry is n/a',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tn/a\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-HED-column-splice',
        explanation: 'Valid curly brace in sidecar with valid HED column splice',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: 'Black, {HED}',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\tHED\n' + '19\t6\tball\tn/a\tPurple\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-HED-column-splice-with-n/a',
        explanation: 'Valid curly brace in sidecar with HED column entry n/a',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: '{HED}',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\tHED\n' + '19\t6\tball\tn/a\tn/a\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-HED-curly-brace-but-tsv-has-no-HED-column',
        explanation: 'A {HED} column splice is used in a sidecar but the tsv has no HED column',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: '{HED}, Black',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\n' + '19\t6\tball\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('hedUsedAsSpliceButNoTsvHed', {
              filePath: 'valid-HED-curly-brace-but-tsv-has-no-HED-column.tsv',
            }),
            {
              path: 'valid-HED-curly-brace-but-tsv-has-no-HED-column.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-curly-brace-column-slice-has-no hed',
        explanation: 'A column name is used in a splice but does not have a HED key',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: '{ball_type}, Black',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n' + '19\t6\tball\tn/a\tPurple\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(generateIssue('undefinedCurlyBraces', { sidecarKey: 'ball_type' }), {
            path: 'invalid-curly-brace-column-slice-has-no hed.json',
          }),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(generateIssue('undefinedCurlyBraces', { sidecarKey: 'ball_type' }), {
            path: 'invalid-curly-brace-column-slice-has-no hed.tsv',
          }),
        ],
      },
      {
        testname: 'curly-brace-splice-column-missing-from-tsv',
        explanation: '(Warning) Curly braces but one of them for a splice that has no tsv column.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          duration: {
            HED: 'Duration/#',
          },
          event_code: {
            HED: {
              face: '({duration}, ((Red, Blue), {ball_type}))',
              ball: '{ball_type}, Black',
            },
          },
          ball_type: {
            Description: 'Has description with HED',
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tBlue\n5.0\t0\tball\tGreen, Def/MyColor\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('sidecarSpliceColumnMissing', {
              column: 'ball_type',
              filePath: 'curly-brace-splice-column-missing-from-tsv.tsv',
            }),
            {
              path: 'curly-brace-splice-column-missing-from-tsv.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-curly-brace-in-HED-tsv-column',
        explanation: 'Curly braces are used in the HED column of a tsv.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: 'Black',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '19\t6\t{event_code}\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(generateIssue('curlyBracesInHedColumn', { string: '{event_code}', tsvLine: '2' }), {
            path: 'invalid-curly-brace-in-HED-tsv-column.tsv',
          }),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('curlyBracesInHedColumn', { string: '{event_code}' }),
            {
              path: 'invalid-curly-brace-in-HED-tsv-column.tsv',
            },
            { tsvLine: 2 },
          ),
        ],
      },
      {
        testname: 'invalid-recursive-curly-braces',
        explanation: 'Mutually recursive curly braces in sidecar.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: 'Black, {type}',
            },
          },
          type: {
            HED: {
              familiar: '{event_code}',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\n' + '19\t6\tball\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'type', referrer: 'event_code' }),
            {
              path: 'invalid-recursive-curly-braces.json',
            },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'event_code', referrer: 'type' }),
            {
              path: 'invalid-recursive-curly-braces.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'type', referrer: 'event_code' }),
            {
              path: 'invalid-recursive-curly-braces.tsv',
            },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'event_code', referrer: 'type' }),
            {
              path: 'invalid-recursive-curly-braces.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-self-recursive-curly-braces',
        explanation: 'Mutually recursive curly braces in sidecar.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Red, Blue), (Green, (Yellow))',
              ball: 'Black, {event_code}',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\n' + '19\t6\tball\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'event_code', referrer: 'event_code' }),
            {
              path: 'invalid-self-recursive-curly-braces.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'event_code', referrer: 'event_code' }),
            {
              path: 'invalid-self-recursive-curly-braces.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-recursive-curly-brace-chain',
        explanation: 'Curly braces column A -> column B -> Column C.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              ball: 'Black, {ball_type}',
            },
          },
          ball_type: {
            HED: {
              advanced: 'Large, {ball_size}',
            },
          },
          ball_size: {
            HED: 'Radius/# cm',
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\tball_size\n' + '19\t6\tball\tadvanced\t10\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'ball_type', referrer: 'event_code' }),
            {
              path: 'invalid-recursive-curly-brace-chain.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('recursiveCurlyBracesWithKey', { sidecarKey: 'ball_type', referrer: 'event_code' }),
            {
              path: 'invalid-recursive-curly-brace-chain.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-hed-reference-removed-repeat',
        explanation: 'Removing the {HED} reference leaves (Red), (Red)',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { event_code: { HED: { face: '(Red, {HED}), (Red)' } } },
        eventsString: 'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tn/a\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[(Red)]',
              annotation: '(Red, {HED}), (Red)',
              sidecarKey: 'event_code',
              substitution: 'every curly-brace reference is removed',
              string: '(Red), (Red)',
              filePath: 'invalid-hed-reference-removed-repeat.json',
            }),
            { path: 'invalid-hed-reference-removed-repeat.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[(Red)]',
              annotation: '(Red, {HED}), (Red)',
              sidecarKey: 'event_code',
              substitution: 'every curly-brace reference is removed',
              string: '(Red), (Red)',
              filePath: 'invalid-hed-reference-removed-repeat.tsv',
            }),
            { path: 'invalid-hed-reference-removed-repeat.tsv' },
          ),
        ],
      },
      {
        testname: 'valid-hed-reference-removed-no-repeat',
        explanation: 'Removing the {HED} reference leaves (Red), (Blue)',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { event_code: { HED: { face: '(Red, {HED}), (Blue)' } } },
        eventsString: 'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tBlue\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-categorical-reference-removed-repeat',
        explanation: 'Removing {color} leaves (Red), (Red), though no annotation of color is Red',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: { HED: { face: '(Red, {color}), (Red)' } },
          color: { HED: { warm: 'Blue', cool: 'Green' } },
        },
        eventsString: 'onset\tduration\tevent_code\tcolor\n4.5\t0\tface\tn/a\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[(Red)]',
              annotation: '(Red, {color}), (Red)',
              sidecarKey: 'event_code',
              substitution: 'every curly-brace reference is removed',
              string: '(Red), (Red)',
              filePath: 'invalid-categorical-reference-removed-repeat.json',
            }),
            { path: 'invalid-categorical-reference-removed-repeat.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[(Red)]',
              annotation: '(Red, {color}), (Red)',
              sidecarKey: 'event_code',
              substitution: 'every curly-brace reference is removed',
              string: '(Red), (Red)',
              filePath: 'invalid-categorical-reference-removed-repeat.tsv',
            }),
            { path: 'invalid-categorical-reference-removed-repeat.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-value-reference-removed-repeat',
        explanation: 'Removing the value column reference {rt} leaves (Red), (Red)',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { event_code: { HED: { face: '(Red, {rt}), (Red)' } }, rt: { HED: 'Label/#' } },
        eventsString: 'onset\tduration\tevent_code\trt\n4.5\t0\tface\tn/a\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[(Red)]',
              annotation: '(Red, {rt}), (Red)',
              sidecarKey: 'event_code',
              substitution: 'every curly-brace reference is removed',
              string: '(Red), (Red)',
              filePath: 'invalid-value-reference-removed-repeat.json',
            }),
            { path: 'invalid-value-reference-removed-repeat.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[(Red)]',
              annotation: '(Red, {rt}), (Red)',
              sidecarKey: 'event_code',
              substitution: 'every curly-brace reference is removed',
              string: '(Red), (Red)',
              filePath: 'invalid-value-reference-removed-repeat.tsv',
            }),
            { path: 'invalid-value-reference-removed-repeat.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-categorical-substitution-repeat',
        explanation: 'Substituting the annotation Red of color gives (Red, Red), whether or not a row uses it',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { event_code: { HED: { face: '(Red, {color})' } }, color: { HED: { warm: 'Red', cool: 'Blue' } } },
        eventsString: 'onset\tduration\tevent_code\tcolor\n4.5\t0\tface\tcool\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: '(Red, {color})',
              sidecarKey: 'event_code',
              substitution: '"{color}" is replaced by the annotation of "warm"',
              string: '(Red, Red)',
              filePath: 'invalid-categorical-substitution-repeat.json',
            }),
            { path: 'invalid-categorical-substitution-repeat.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: '(Red, {color})',
              sidecarKey: 'event_code',
              substitution: '"{color}" is replaced by the annotation of "warm"',
              string: '(Red, Red)',
              filePath: 'invalid-categorical-substitution-repeat.tsv',
            }),
            { path: 'invalid-categorical-substitution-repeat.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-substitution-repeat-other-reference-removed',
        explanation: 'Substituting Red for {color} with {shade} removed gives (Red, Red), (Blue)',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: { HED: { face: '(Red, {color}), (Blue, {shade})' } },
          color: { HED: { warm: 'Red', cool: 'Blue' } },
          shade: { HED: { x: 'Yellow' } },
        },
        eventsString: 'onset\tduration\tevent_code\tcolor\tshade\n4.5\t0\tface\tcool\tx\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: '(Red, {color}), (Blue, {shade})',
              sidecarKey: 'event_code',
              substitution: '"{color}" is replaced by the annotation of "warm"',
              string: '(Red, Red), (Blue)',
              filePath: 'invalid-substitution-repeat-other-reference-removed.json',
            }),
            { path: 'invalid-substitution-repeat-other-reference-removed.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: '(Red, {color}), (Blue, {shade})',
              sidecarKey: 'event_code',
              substitution: '"{color}" is replaced by the annotation of "warm"',
              string: '(Red, Red), (Blue)',
              filePath: 'invalid-substitution-repeat-other-reference-removed.tsv',
            }),
            { path: 'invalid-substitution-repeat-other-reference-removed.tsv' },
          ),
        ],
      },
      {
        testname: 'valid-substitutions-no-repeat',
        explanation: 'No substitution of color or shade, and no removal, gives a repeat',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: { HED: { face: '(Red, {color}), (Blue, {shade})' } },
          color: { HED: { warm: 'Green', cool: 'Blue' } },
          shade: { HED: { x: 'Yellow' } },
        },
        eventsString: 'onset\tduration\tevent_code\tcolor\tshade\n4.5\t0\tface\twarm\tx\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-repeat-only-when-two-columns-filled',
        explanation: 'A repeat that needs color and shade filled at once is found only in the assembled row',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: { HED: { face: '({color}, {shade})' } },
          color: { HED: { warm: 'Red', cool: 'Blue' } },
          shade: { HED: { x: 'Red', y: 'Green' } },
        },
        eventsString: 'onset\tduration\tevent_code\tcolor\tshade\n4.5\t0\tface\twarm\tx\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red]', string: '(Red, Red)' }),
            { path: 'invalid-repeat-only-when-two-columns-filled.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'valid-placeholder-substitution-not-a-repeat',
        explanation: 'Label/#, Label/# is not a repeat: each placeholder can stand for any value',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { note: { HED: 'Label/#, {rt}' }, rt: { HED: 'Label/#' } },
        eventsString: 'onset\tduration\tnote\trt\n4.5\t0\tabc\tdef\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-placeholder-values-repeat-in-row',
        explanation: 'Two placeholders filled with the same value repeat in the assembled row',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { note: { HED: 'Label/#, {rt}' }, rt: { HED: 'Label/#' } },
        eventsString: 'onset\tduration\tnote\trt\n4.5\t0\tabc\tabc\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Label/abc]', string: 'Label/abc, Label/abc' }),
            { path: 'invalid-placeholder-values-repeat-in-row.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'invalid-placeholder-substitution-with-repeat',
        explanation: 'The placeholders are not a repeat, but Red is',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { note: { HED: 'Red, Label/#, {rt}' }, rt: { HED: 'Red, Label/#' } },
        eventsString: 'onset\tduration\tnote\trt\n4.5\t0\tabc\tdef\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: 'Red, Label/#, {rt}',
              sidecarKey: 'note',
              substitution: '"{rt}" is replaced by its template',
              string: 'Red, Label/#, Red, Label/#',
              filePath: 'invalid-placeholder-substitution-with-repeat.json',
            }),
            { path: 'invalid-placeholder-substitution-with-repeat.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: 'Red, Label/#, {rt}',
              sidecarKey: 'note',
              substitution: '"{rt}" is replaced by its template',
              string: 'Red, Label/#, Red, Label/#',
              filePath: 'invalid-placeholder-substitution-with-repeat.tsv',
            }),
            { path: 'invalid-placeholder-substitution-with-repeat.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-substitution-repeat-blanks-in-braces',
        explanation: 'Blanks inside the braces do not change the column referred to: { color } is color',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: { event_code: { HED: { face: '(Red, { color })' } }, color: { HED: { warm: 'Red', cool: 'Blue' } } },
        eventsString: 'onset\tduration\tevent_code\tcolor\n4.5\t0\tface\tcool\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: '(Red, { color })',
              sidecarKey: 'event_code',
              substitution: '"{color}" is replaced by the annotation of "warm"',
              string: '(Red, Red)',
              filePath: 'invalid-substitution-repeat-blanks-in-braces.json',
            }),
            { path: 'invalid-substitution-repeat-blanks-in-braces.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTagInSubstitution', {
              tags: '[Red]',
              annotation: '(Red, { color })',
              sidecarKey: 'event_code',
              substitution: '"{color}" is replaced by the annotation of "warm"',
              string: '(Red, Red)',
              filePath: 'invalid-substitution-repeat-blanks-in-braces.tsv',
            }),
            { path: 'invalid-substitution-repeat-blanks-in-braces.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-row-repeat-blanks-in-braces',
        explanation: 'A reference with blanks inside the braces is substituted when the row is assembled',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: { HED: { face: '({ color }, {shade })' } },
          color: { HED: { warm: 'Red', cool: 'Blue' } },
          shade: { HED: { x: 'Red', y: 'Green' } },
        },
        eventsString: 'onset\tduration\tevent_code\tcolor\tshade\n4.5\t0\tface\twarm\tx\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('duplicateTag', { tags: '[Red]', string: '(Red, Red)' }),
            { path: 'invalid-row-repeat-blanks-in-braces.tsv' },
            { tsvLine: '2' },
          ),
        ],
      },
    ],
  },
  {
    name: 'placeholder-tests',
    description: 'Various placeholder tests',
    tests: [
      {
        testname: 'valid-placeholder-used-in-tsv',
        explanation: 'The sidecar has a placeholder that is used in the tsv',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          vehicle: {
            HED: {
              car: 'Car',
              train: 'Train',
            },
          },
          speed: {
            HED: 'Speed/# mph',
          },
        },
        eventsString: 'onset\tduration\tvehicle\tspeed\n' + '19\t6\tcar\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-placeholder-not-used',
        explanation: 'The sidecar has a placeholder that is not used in the tsv',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          vehicle: {
            HED: {
              car: 'Car',
              train: 'Train',
            },
          },
          speed: {
            HED: 'Speed/# mph',
          },
        },
        eventsString: 'onset\tduration\tvehicle\n' + '19\t6\tcar\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-no-placeholder-value-column',
        explanation: 'The sidecar has a value column with no placeholder tag',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          vehicle: {
            HED: {
              car: 'Car',
              train: 'Train',
            },
          },
          speed: {
            HED: 'Blue,Speed',
          },
        },
        eventsString: 'onset\tduration\tvehicle\tspeed\n' + '19\t6\ttrain\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: 'Blue,Speed',
              sidecarKey: 'speed',
              filePath: 'invalid-no-placeholder-value-column.json',
            }),
            {
              path: 'invalid-no-placeholder-value-column.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: 'Blue,Speed',
              sidecarKey: 'speed',
              filePath: 'invalid-no-placeholder-value-column.tsv',
            }),
            {
              path: 'invalid-no-placeholder-value-column.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-multiple-placeholders-in-value-column',
        explanation: 'The sidecar has a value column with no placeholder tag',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Label/#, Speed/# mph',
          },
        },
        eventsString: 'onset\tduration\tvehicle\tspeed\n' + '19\t6\ttrain\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidSidecarPlaceholder', {
              sidecarKey: 'speed',
              string: 'Label/#, Speed/# mph',
              filePath: 'invalid-multiple-placeholders-in-value-column.json',
            }),
            {
              path: 'invalid-multiple-placeholders-in-value-column.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidSidecarPlaceholder', {
              sidecarKey: 'speed',
              string: 'Label/#, Speed/# mph',
              filePath: 'invalid-multiple-placeholders-in-value-column.tsv',
            }),
            {
              path: 'invalid-multiple-placeholders-in-value-column.tsv',
            },
          ),
        ],
      },
    ],
  },
  {
    name: 'unit-tests',
    description: 'Various unit tests (limited for now)',
    tests: [
      {
        testname: 'valid-units-on-a-placeholder',
        explanation: 'The sidecar has invalid units on a placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'wrong-units-on-a-placeholder',
        explanation: 'The sidecar has wrong units on a placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# Hz',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('unitClassInvalidUnit', {
              tag: 'Speed/# Hz',
              filePath: 'wrong-units-on-a-placeholder.json',
              sidecarKey: 'speed',
            }),
            {
              path: 'wrong-units-on-a-placeholder.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('unitClassInvalidUnit', {
              tag: 'Speed/# Hz',
              filePath: 'wrong-units-on-a-placeholder.tsv',
              sidecarKey: 'speed',
            }),
            {
              path: 'wrong-units-on-a-placeholder.tsv',
            },
          ),
        ],
      },
    ],
  },
  {
    name: 'definition-tests',
    description: 'Various definition tests (limited for now)',
    tests: [
      {
        testname: 'valid-definition-no-placeholder',
        explanation: 'Simple definition in sidecar',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/TrainDef',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/TrainDef, (Train))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-definition-with-placeholder',
        explanation: 'Definition in sidecar has a placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/GreenDef/0.5',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/GreenDef/#, (RGB-green/#, Triangle))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-def-with-placeholder',
        explanation: 'Def in sidecar has a placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/Acc/#',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-def-value-in-value-column',
        explanation: 'A value column value substituted into Def/Acc/# is invalid for the definition',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/Acc/#',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\tabc\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidValue', {
              tag: 'Acceleration/abc m-per-s^2',
              msg: 'Tag "Acceleration" has value classes [numericClass] but its value "abc" is not in any of them.',
              tsvLine: '2',
            }),
            { path: 'invalid-def-value-in-value-column.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-def-value-in-unspliced-row',
        explanation:
          'A Def/Acc/# value invalid for the definition is reported once, at its first row, when not spliced',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/Acc/#',
          },
          event_code: {
            HED: {
              ball: '{speed}, Blue',
              face: 'Green',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tspeed\n' + '19\t6\tball\t3.5\n' + '20\t6\tface\tabc\n' + '21\t6\tface\tabc\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidValue', {
              tag: 'Acceleration/abc m-per-s^2',
              msg: 'Tag "Acceleration" has value classes [numericClass] but its value "abc" is not in any of them.',
              tsvLine: '3',
            }),
            { path: 'invalid-def-value-in-unspliced-row.tsv' },
          ),
        ],
      },
      {
        testname: 'valid-definition-with-nested-placeholder',
        explanation: 'Definition in sidecar has nested placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/GreenDef/0.5',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/GreenDef/#, (Red,(RGB-green/#, Triangle)))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-definition-no-group',
        explanation: 'The sidecar with definition that has no internal group.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/BlueDef',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/BlueDef)',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-def-expand-no-group',
        explanation: 'The sidecar with definition that has no internal group.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, (Def-expand/Acc/4.5)',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('defExpandContentsInvalid', {
              contents: '',
              defContents: '(Acceleration/4.5 m-per-s^2,Red)',
              sidecarKey: 'speed',
              filePath: 'invalid-def-expand-no-group.json',
            }),
            {
              path: 'invalid-def-expand-no-group.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('defExpandContentsInvalid', {
              contents: '',
              defContents: '(Acceleration/4.5 m-per-s^2,Red)',
              sidecarKey: 'speed',
              filePath: 'invalid-def-expand-no-group.tsv',
            }),
            {
              path: 'invalid-def-expand-no-group.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-missing-definition-for-def',
        explanation: 'The sidecar uses a def with no definition',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/MissingDef',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingDefinitionForDef', {
              definition: 'missingdef',
              sidecarKey: 'speed',
              filePath: 'invalid-missing-definition-for-def.json',
            }),
            {
              path: 'invalid-missing-definition-for-def.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingDefinitionForDef', {
              definition: 'missingdef',
              sidecarKey: 'speed',
              filePath: 'invalid-missing-definition-for-def.tsv',
            }),
            {
              path: 'invalid-missing-definition-for-def.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-missing-definition-for-def-expand',
        explanation: 'The sidecar uses a def-expand with no definition',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, (Def-expand/MissingDefExpand, (Red))',
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingDefinitionForDefExpand', {
              definition: 'missingdefexpand',
              sidecarKey: 'speed',
              filePath: 'invalid-missing-definition-for-def-expand.json',
            }),
            {
              path: 'invalid-missing-definition-for-def-expand.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingDefinitionForDefExpand', {
              definition: 'missingdefexpand',
              sidecarKey: 'speed',
              filePath: 'invalid-missing-definition-for-def-expand.tsv',
            }),
            {
              path: 'invalid-missing-definition-for-def-expand.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-nested-definition',
        explanation: 'The sidecar has a definition inside a definition',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/NestedDef',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/NestedDef, (Definition/Junk, (Blue)))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionForbidden', {
              tag: 'Definition/NestedDef',
              tagGroup: '(Definition/NestedDef, (Definition/Junk, (Blue)))',
              filePath: 'invalid-nested-definition.json',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-nested-definition.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionForbidden', {
              tag: 'Definition/NestedDef',
              tagGroup: '(Definition/NestedDef, (Definition/Junk, (Blue)))',
              filePath: 'invalid-nested-definition.tsv',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-nested-definition.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-multiple-definition-tags',
        explanation: 'The sidecar has multiple definition tags in same definition',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/Apple',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/Apple, Definition/Banana, (Blue))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionGroupStructure', {
              tagGroup: '(Definition/Apple, Definition/Banana, (Blue))',
              tag: 'Definition/Apple',
              filePath: 'invalid-multiple-definition-tags.json',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-multiple-definition-tags.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionGroupStructure', {
              tagGroup: '(Definition/Apple, Definition/Banana, (Blue))',
              tag: 'Definition/Apple',
              filePath: 'invalid-multiple-definition-tags.tsv',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-multiple-definition-tags.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-definition-with-extra-groups',
        explanation: 'The sidecar has a definition with extra internal group',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/ExtraGroupDef',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/ExtraGroupDef, (Red), (Blue))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionGroupStructure', {
              tag: 'Definition/ExtraGroupDef',
              tagGroup: '(Definition/ExtraGroupDef, (Red), (Blue))',
              filePath: 'invalid-definition-with-extra-groups.json',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-definition-with-extra-groups.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionGroupStructure', {
              tag: 'Definition/ExtraGroupDef',
              tagGroup: '(Definition/ExtraGroupDef, (Red), (Blue))',
              filePath: 'invalid-definition-with-extra-groups.tsv',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-definition-with-extra-groups.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-definition-with-extra-sibling',
        explanation: 'The sidecar has a definition with an extra internal sibling',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph, Def/ExtraSiblingDef',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/ExtraSiblingDef, Red, (Blue))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionGroupStructure', {
              tagGroup: '(Definition/ExtraSiblingDef, Red, (Blue))',
              tag: 'Definition/ExtraSiblingDef',
              filePath: 'invalid-definition-with-extra-sibling.json',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-definition-with-extra-sibling.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinitionGroupStructure', {
              tagGroup: '(Definition/ExtraSiblingDef, Red, (Blue))',
              tag: 'Definition/ExtraSiblingDef',
              filePath: 'invalid-definition-with-extra-sibling.tsv',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-definition-with-extra-sibling.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-definition-in-HED-column',
        explanation: 'The tsv has a definition in HED column',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Speed/# mph',
          },
        },
        eventsString: 'onset\tduration\tspeed\tHED\n' + '19\t6\t5\t(Definition/TsvDef)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('illegalDefinitionContext', {
              definition: 'Definition/TsvDef',
              string: '(Definition/TsvDef)',
              tsvLine: '2',
            }),
            { path: 'invalid-definition-in-HED-column.tsv' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('illegalDefinitionContext', {
              definition: 'Definition/TsvDef',
              string: '(Definition/TsvDef)',
              tsvLine: '2',
            }),
            { path: 'invalid-definition-in-HED-column.tsv' },
          ),
        ],
      },
      {
        testname: 'valid-definitions-in-single-string-dummy-entry',
        explanation: 'A dummy entry may be a single HED string that holds only definitions',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          trial: { HED: { go: 'Sensory-event, Def/StringDef' } },
          my_defs: { HED: '(Definition/StringDef, (Red))' },
        },
        eventsString: 'onset\tduration\ttrial\n' + '4.5\t0\tgo\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-definition-entry-of-a-column-the-table-lacks',
        explanation: 'An entry with definitions is a dummy entry when the table has no column with its key',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          trial: { HED: { go: '(Definition/ColumnDef, (Red))' } },
        },
        eventsString: 'onset\tduration\tresponse\n' + '4.5\t0\tgo\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-definition-in-entry-of-table-column-not-used',
        explanation: 'A definition in the entry of a column the table has is an error even when no row uses it',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          trial: { HED: { go: '(Definition/ColumnDef, (Red))' } },
        },
        eventsString: 'onset\tduration\ttrial\n' + '4.5\t0\tn/a\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('definitionInColumnEntry', { definition: 'Definition/ColumnDef', sidecarKey: 'trial' }),
            { path: 'invalid-definition-in-entry-of-table-column-not-used.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-definition-in-string-entry-of-table-column',
        explanation: 'A single-string entry with a definition is not a dummy entry when the table has its column',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          trial: { HED: '(Definition/ColumnDef/#, (Label/#))' },
        },
        eventsString: 'onset\tduration\ttrial\n' + '4.5\t0\t5\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('definitionInColumnEntry', { definition: 'Definition/ColumnDef/#', sidecarKey: 'trial' }),
            { path: 'invalid-definition-in-string-entry-of-table-column.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-definition-with-missing-placeholder',
        explanation: 'Definition in sidecar has missing placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/MySpeed/#',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/MySpeed/#, (Speed, Red))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidPlaceholderInDefinition', {
              definition: '(Definition/MySpeed/#, (Speed, Red))',
              filePath: 'invalid-definition-with-missing-placeholder.json',
              sidecarKey: 'mydefs',
              msg: 'The definition should have 1 placeholder but has 0 #s.',
            }),
            {
              path: 'invalid-definition-with-missing-placeholder.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidPlaceholderInDefinition', {
              definition: '(Definition/MySpeed/#, (Speed, Red))',
              filePath: 'invalid-definition-with-missing-placeholder.tsv',
              sidecarKey: 'mydefs',
              msg: 'The definition should have 1 placeholder but has 0 #s.',
            }),
            {
              path: 'invalid-definition-with-missing-placeholder.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-definition-with-fixed-placeholder',
        explanation: 'Definition in sidecar has a fixed value instead of placeholder',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/GreenDef/Test',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/GreenDef/Test, (Red, Triangle))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinition', {
              definition: 'Definition/GreenDef/Test',
              filePath: 'invalid-definition-with-fixed-placeholder.json',
              sidecarKey: 'mydefs',
              msg: 'Only "#" may follow the definition name, not "Test".',
            }),
            {
              path: 'invalid-definition-with-fixed-placeholder.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidDefinition', {
              definition: 'Definition/GreenDef/Test',
              filePath: 'invalid-definition-with-fixed-placeholder.tsv',
              sidecarKey: 'mydefs',
              msg: 'Only "#" may follow the definition name, not "Test".',
            }),
            {
              path: 'invalid-definition-with-fixed-placeholder.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-definition-has-multiple-placeholders',
        explanation: 'Definition in sidecar has multiple placeholders',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/SpeedDef/#',
          },
          mydefs: {
            HED: {
              deflist: '(Definition/SpeedDef/#, (Speed/# mph, (Label/#, Red, Triangle)))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidPlaceholderInDefinition', {
              definition: '(Definition/SpeedDef/#, (Speed/# mph, (Label/#, Red, Triangle)))',
              filePath: 'invalid-definition-has-multiple-placeholders.json',
              sidecarKey: 'mydefs',
              msg: 'The definition should have 1 placeholder but has 2 #s.',
            }),
            {
              path: 'invalid-definition-has-multiple-placeholders.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidPlaceholderInDefinition', {
              definition: '(Definition/SpeedDef/#, (Speed/# mph, (Label/#, Red, Triangle)))',
              filePath: 'invalid-definition-has-multiple-placeholders.tsv',
              sidecarKey: 'mydefs',
              msg: 'The definition should have 1 placeholder but has 2 #s.',
            }),
            {
              path: 'invalid-definition-has-multiple-placeholders.tsv',
            },
          ),
        ],
      },
      {
        testname: 'invalid-definition-not-isolated',
        explanation: 'Definition in sidecar appears with other tags',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          speed: {
            HED: 'Def/SpeedDef/#',
          },
          mydefs: {
            HED: {
              deflist: 'Red, (Definition/SpeedDef/#, (Speed/# mph))',
            },
          },
        },
        eventsString: 'onset\tduration\tspeed\n' + '19\t6\t5\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('illegalInExclusiveContext', {
              tag: 'Definition/SpeedDef/#',
              string: 'Red, (Definition/SpeedDef/#, (Speed/# mph))',
              filePath: 'invalid-definition-not-isolated.json',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-definition-not-isolated.json',
            },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('illegalInExclusiveContext', {
              tag: 'Definition/SpeedDef/#',
              string: 'Red, (Definition/SpeedDef/#, (Speed/# mph))',
              filePath: 'invalid-definition-not-isolated.tsv',
              sidecarKey: 'mydefs',
            }),
            {
              path: 'invalid-definition-not-isolated.tsv',
            },
          ),
        ],
      },
      {
        testname: 'valid-identical-definitions-in-one-string',
        explanation: 'Identical Definition groups in one string are one definition, not a repeat',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          mydefs: {
            HED: {
              deflist: '(Definition/X, (Red)), (Definition/X, (Red))',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tBlue\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-definition-names-differ-in-case',
        explanation: 'Definitions of X and x with the same contents are one definition',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          defs1: {
            HED: {
              deflist: '(Definition/X, (Red))',
            },
          },
          defs2: {
            HED: {
              deflist: '(Definition/x, (Red))',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tBlue\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-definition-names-differ-in-case',
        explanation: 'Definitions of X and x with different contents conflict (DEFINITION_INVALID)',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          defs1: {
            HED: {
              deflist: '(Definition/X, (Red))',
            },
          },
          defs2: {
            HED: {
              deflist: '(Definition/x, (Blue))',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tBlue\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('conflictingDefinitions', {
              definition1: 'Definition/x',
              definition2: '(Definition/X, (Red))',
              filePath: 'invalid-definition-names-differ-in-case.json',
              sidecarKey: 'defs2',
            }),
            { path: 'invalid-definition-names-differ-in-case.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('conflictingDefinitions', {
              definition1: 'Definition/x',
              definition2: '(Definition/X, (Red))',
              filePath: 'invalid-definition-names-differ-in-case.tsv',
              sidecarKey: 'defs2',
            }),
            { path: 'invalid-definition-names-differ-in-case.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-different-definitions-in-one-string',
        explanation: 'Two definitions of X with different contents in one string conflict (DEFINITION_INVALID)',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          mydefs: {
            HED: {
              deflist: '(Definition/X, (Red)), (Definition/X, (Blue))',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n' + '19\t6\tBlue\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('conflictingDefinitions', {
              definition1: 'Definition/X',
              definition2: '(Definition/X, (Red))',
              filePath: 'invalid-different-definitions-in-one-string.json',
              sidecarKey: 'mydefs',
            }),
            { path: 'invalid-different-definitions-in-one-string.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('conflictingDefinitions', {
              definition1: 'Definition/X',
              definition2: '(Definition/X, (Red))',
              filePath: 'invalid-different-definitions-in-one-string.tsv',
              sidecarKey: 'mydefs',
            }),
            { path: 'invalid-different-definitions-in-one-string.tsv' },
          ),
        ],
      },
    ],
  },
  {
    name: 'delay-tests',
    description: 'Tests with delay',
    tests: [
      {
        testname: 'nested-delay',
        explanation: 'A delay tag with nesting',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n4.5\t0\t((Delay/5.0 s, Onset, Def/MyColor), Red)\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Delay/5.0 s',
              filePath: 'nested-delay.json',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.json',
            },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Onset',
              filePath: 'nested-delay.json',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.json',
            },
          ),
        ],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Delay/5.0 s',
            }),
            {
              path: 'nested-delay.tsv',
            },
            { tsvLine: '2' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Onset',
            }),
            {
              path: 'nested-delay.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Delay/5.0 s',
              filePath: 'nested-delay.tsv',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.tsv',
            },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Onset',
              filePath: 'nested-delay.tsv',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.tsv',
            },
          ),
        ],
      },
      {
        testname: 'delay-non-timeline-file',
        explanation: 'A delay tag in not allowed in a file without a timeline',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Delay/5.0 s, (Red))',
            },
          },
        },
        eventsString: 'event_code\tHED\nn/a\t(Delay/5.0 s, (Blue))\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('temporalTagInNonTemporalContext', {
              string: '(Delay/5.0 s, (Blue))',
            }),
            {
              path: 'delay-non-timeline-file.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('temporalTagInNonTemporalContext', {
              string: '(Delay/5.0 s, (Blue))',
            }),
            {
              path: 'delay-non-timeline-file.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'duration-non-timeline-file',
        explanation: 'A duration tag is allowed a file without a timeline',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Duration/5.0 s, (Red))',
            },
          },
        },
        eventsString: 'event_code\tHED\nn/a\t(Duration/5.0 s, (Blue))\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
    ],
  },
  {
    name: 'Special-group-tests',
    description: 'Tests with different group requirements',
    tests: [
      {
        testname: 'nested-delay',
        explanation: 'A delay tag with nesting',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
            },
          },
        },
        eventsString: 'onset\tduration\tHED\n4.5\t0\t((Delay/5.0 s, Onset, Def/MyColor), Red)\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Delay/5.0 s',
              filePath: 'nested-delay.json',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.json',
            },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Onset',
              filePath: 'nested-delay.json',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.json',
            },
          ),
        ],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Delay/5.0 s',
            }),
            {
              path: 'nested-delay.tsv',
            },
            { tsvLine: '2' },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Onset',
            }),
            {
              path: 'nested-delay.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Delay/5.0 s',
              filePath: 'nested-delay.tsv',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.tsv',
            },
          ),
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTopLevelTagGroupTag', {
              string: '((Delay/5.0 s, Onset, Def/MyColor), Red)',
              tag: 'Onset',
              filePath: 'nested-delay.tsv',
              sidecarKey: 'event_code',
            }),
            {
              path: 'nested-delay.tsv',
            },
          ),
        ],
      },
      {
        testname: 'event-context-with-other-special-tags',
        explanation: 'Event context with other special tags.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5.0 m-per-s^2',
              ball: '(Def/Acc/3.0, Onset, Event-context)',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tRed, (Def/MyColor, Event-context)\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidGroupTopTags', {
              string: '(Def/Acc/3.0, Onset, Event-context)',
              tags: 'Def/Acc/3.0, Onset, Event-context',
              filePath: 'event-context-with-other-special-tags.json',
              sidecarKey: 'event_code',
            }),
            {
              path: 'event-context-with-other-special-tags.json',
            },
          ),
        ],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('tooManyGroupTopTags', {
              string: '(Def/MyColor, Event-context)',
              tsvLine: '2',
            }),
            {
              path: 'event-context-with-other-special-tags.tsv',
            },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidGroupTopTags', {
              string: '(Def/Acc/3.0, Onset, Event-context)',
              tags: 'Def/Acc/3.0, Onset, Event-context',
              filePath: 'event-context-with-other-special-tags.tsv',
              sidecarKey: 'event_code',
            }),
            {
              path: 'event-context-with-other-special-tags.tsv',
            },
          ),
        ],
      },
      {
        testname: 'duration-non-timeline-file',
        explanation: 'A duration tag is allowed a file without a timeline',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Duration/5.0 s, (Red))',
            },
          },
        },
        eventsString: 'event_code\tHED\nn/a\t(Duration/5.0 s, (Blue))\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
    ],
  },
  {
    name: 'temporal-tests',
    description: 'Dataset level tests with temporal groups.',
    tests: [
      {
        testname: 'valid-offset-after-onset',
        explanation: 'An offset after an inset at an earlier time',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n4.5\t0\t(Onset, Def/MyColor)\n6.0\t0\t(Offset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-offset-after-onset-with-def-expand',
        explanation: 'An offset after an inset at an earlier time but one is a Def and the other is a Def-expand',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n4.5\t0\t(Onset, Def/MyColor)\n6.0\t0\t(Offset, (Def-expand/MyColor, (Label/Pie)))\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-offset-after-onset-with-def-expand-with-value',
        explanation: 'An offset after an inset, the defs have a value and one is a Def and the other is a Def-expand',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n4.5\t0\t(Onset, Def/Acc/5.4)\n6.0\t0\t(Offset, (Def-expand/Acc/5.4, (Acceleration/5.4 m-per-s^2, Red)))\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'simultaneous-temporal-onset',
        explanation: 'temporal onsets at same time',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n4.5\t0\t(Onset, Def/MyColor, (Red)),(Onset, Def/MyColor, (Blue))\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('simultaneousDuplicateEvents', {
              onset1: '4.5',
              onset2: '4.5',
              tagGroup1: '(Onset, Def/MyColor, (Blue))',
              tagGroup2: '(Onset, Def/MyColor, (Red))',
              tsvLine1: '2',
              tsvLine2: '2',
            }),
            {
              path: 'simultaneous-temporal-onset.tsv',
            },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('simultaneousDuplicateEvents', {
              onset1: '4.5',
              onset2: '4.5',
              tagGroup1: '(Onset, Def/MyColor, (Blue))',
              tagGroup2: '(Onset, Def/MyColor, (Red))',
              tsvLine1: '2',
              tsvLine2: '2',
            }),
            {
              path: 'simultaneous-temporal-onset.tsv',
            },
          ),
        ],
      },
      {
        testname: 'missing-temporal-onset',
        explanation: 'offset appears before an onset',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString: 'onset\tduration\tHED\n4.5\t0\t(Offset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'missing-temporal-onset.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'missing-temporal-onset.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'inset-after-offset',
        explanation: 'an Inset after the Offset of its event has no ongoing Onset',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n1.0\t0\t(Onset, Def/MyColor)\n2.0\t0\t(Offset, Def/MyColor)\n3.0\t0\t(Inset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Inset', definition: 'mycolor' }),
            {
              path: 'inset-after-offset.tsv',
            },
            { tsvLine: '4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Inset', definition: 'mycolor' }),
            {
              path: 'inset-after-offset.tsv',
            },
            { tsvLine: '4' },
          ),
        ],
      },
      {
        testname: 'offset-after-offset',
        explanation: 'an Offset after an Offset with no Onset between them',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n1.0\t0\t(Onset, Def/MyColor)\n2.0\t0\t(Offset, Def/MyColor)\n3.0\t0\t(Offset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'offset-after-offset.tsv',
            },
            { tsvLine: '4' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'offset-after-offset.tsv',
            },
            { tsvLine: '4' },
          ),
        ],
      },
      {
        testname: 'inset-before-offset-okay',
        explanation: 'an Inset between its Onset and Offset',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n1.0\t0\t(Onset, Def/MyColor)\n2.0\t0\t(Inset, Def/MyColor)\n3.0\t0\t(Offset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'inset-after-new-onset-okay',
        explanation: 'an Inset after a new Onset that follows an Offset',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n1.0\t0\t(Onset, Def/MyColor)\n2.0\t0\t(Offset, Def/MyColor)\n3.0\t0\t(Onset, Def/MyColor)\n4.0\t0\t(Inset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'delayed-onset-with-offset-okay',
        explanation: 'onset has delay, but offset appears after anyway',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n4.5\t0\t(Onset, Delay/1.0 s, Def/MyColor)\n7.0\t\0\t(Offset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'delayed-onset-with-offset-before',
        explanation: 'offset appears before an onset in delay scenario',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {},
        eventsString:
          'onset\tduration\tHED\n4.5\t0\t(Onset, Delay/5.0 s, Def/MyColor)\n6.0\t\0\t(Offset, Def/MyColor)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'delayed-onset-with-offset-before.tsv',
            },
            { tsvLine: '3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'delayed-onset-with-offset-before.tsv',
            },
            { tsvLine: '3' },
          ),
        ],
      },
      {
        testname: 'delayed-onset-with-offset-before-with-sidecar',
        explanation: 'offset appears before an onset with a sidecar in complex delayed scenario',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '(Delay/5.0 s, Onset, Def/MyColor)',
              ball: '(Delay/5.0 s, (Def-expand/MyColor, (Label/Pie)), Onset)',
              square: '(Delay/5.0 s, Offset, Def/MyColor)',
              circle: '(Delay/5.0 s, (Def-expand/MyColor, (Label/Pie)), Offset)',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tn/a\n4.8\t\0\tsquare\tn/a\n4.9\t\0\tball\tGreen\n10.0\t\0\tn/a\t(Delay/5.0 s, (Def-expand/MyColor, (Label/Pie)), Offset)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('inactiveOnset', { tag: 'Offset', definition: 'mycolor' }),
            {
              path: 'delayed-onset-with-offset-before-with-sidecar.tsv',
            },
            { tsvLine: '5' },
          ),
        ],
        comboErrors: [],
      },
      {
        testname: 'na-in-onset column-but-valid-hed',
        explanation: 'n/a in some onset columns but valid HED',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5',
              ball: 'Black, White',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\nn/a\t0\tball\tRed,Blue\n5.0\t\0\tface\t((Green), Duration/4)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'na-in-onset column-but-invalid-hed',
        explanation: 'n/a in some onset columns but invalid HED',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5',
              ball: 'Black, white',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\nn/a\t0\tball\tRed,Baloney\n5.0\t\0\tface\t((Green), Duration/4)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              msg: 'Tag extensions must have a parent in the HED schema.',
            }),
            {
              path: 'na-in-onset column-but-invalid-hed.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('invalidTag', {
              tag: 'Baloney',
              msg: 'Tag extensions must have a parent in the HED schema.',
            }),
            {
              path: 'na-in-onset column-but-invalid-hed.tsv',
            },
            { tsvLine: '2' },
          ),
        ],
      },
      {
        testname: 'all-na-in-onset column-with-duration',
        explanation: 'all n/a in onset column but one has allowed Duration tag',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5',
              ball: 'Black, white',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\nn/a\t0\tball\tRed\n5n/a\t\0\tface\t((Green), Duration/4)\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'all-na-in-onset-column-invalid-onset',
        explanation: 'all n/a in onset column with an invalid onset',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5',
              ball: 'Black, white',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\nn/a\t0\tball\tRed\n5n/a\t\0\tface\t(Def/MyColor, Onset)\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('temporalTagInNonTemporalContext', { string: '(Def/MyColor, Onset)' }),
            {
              path: 'all-na-in-onset-column-invalid-onset.tsv',
            },
            { tsvLine: '3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('temporalTagInNonTemporalContext', { string: 'Acceleration/5,(Def/MyColor, Onset)' }),
            {
              path: 'all-na-in-onset-column-invalid-onset.tsv',
            },
            { tsvLine: '3' },
          ),
        ],
      },
      {
        testname: 'all-na-in-onset-column-invalid-delay',
        explanation: 'all n/a in onset column with an invalid delay',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5',
              ball: 'Black, white',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\nn/a\t0\tball\tRed\nn/a\t\0\tface\t(Delay/4.0, (Green))\n',
        sidecarErrors: [],
        tsvErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('temporalTagInNonTemporalContext', { string: '(Delay/4.0, (Green))' }),
            {
              path: 'all-na-in-onset-column-invalid-delay.tsv',
            },
            { tsvLine: '3' },
          ),
        ],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('temporalTagInNonTemporalContext', { string: 'Acceleration/5,(Delay/4.0, (Green))' }),
            {
              path: 'all-na-in-onset-column-invalid-delay.tsv',
            },
            { tsvLine: '3' },
          ),
        ],
      },
    ],
  },
  {
    name: 'sidecar-key-missing-tests',
    description: 'Dataset level tests of warnings for missing sidecar keys.',
    tests: [
      {
        testname: 'tsv-has-categorical-value-missing-from-sidecar',
        explanation: '(Warning) A categorical value in the tsv is missing from the sidecar.',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Acceleration/5',
              square: 'Black, Blue',
            },
          },
        },
        eventsString:
          'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tBlue\n5.0\t0\tball\tGreen, Def/MyColor\n5.5\t0\tbat\tRed\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('sidecarKeyMissing', {
              sidecarKey: 'event_code',
              values: '[ball, bat]',
              filePath: 'tsv-has-categorical-value-missing-from-sidecar.tsv',
            }),
            {
              path: 'tsv-has-categorical-value-missing-from-sidecar.tsv',
            },
          ),
        ],
      },
      {
        testname: 'hed-used-as-splice-but-no-tsv-hed',
        explanation: '(Warning) {HED} appears in sidecar but no HED column in tsv,',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '{HED}',
              ball: 'Red',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\n4.5\t0\tface\tBlue\n5.0\t0\tball\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('hedUsedAsSpliceButNoTsvHed', { filePath: 'hed-used-as-splice-but-no-tsv-hed.tsv' }),
            {
              path: 'hed-used-as-splice-but-no-tsv-hed.tsv',
            },
          ),
        ],
      },
      {
        testname: 'column-used-as-splice-but-no-tsv-column',
        explanation: '(Warning) {response_time} appears in sidecar but no response_time column in tsv',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red, {response_time}',
              ball: 'Blue',
            },
          },
          response_time: {
            HED: 'Label/#',
          },
        },
        eventsString: 'onset\tduration\tevent_code\n4.5\t0\tface\n5.0\t0\tball\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('sidecarSpliceColumnMissing', {
              column: 'response_time',
              filePath: 'column-used-as-splice-but-no-tsv-column.tsv',
            }),
            {
              path: 'column-used-as-splice-but-no-tsv-column.tsv',
            },
          ),
        ],
      },
      {
        testname: 'hed-used-as-splice-and-tsv-has-hed',
        explanation: '{HED} appears in sidecar and the tsv has a HED column,',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: '{HED}',
              ball: 'Red',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tBlue\n5.0\t0\tball\tGreen, Def/MyColor\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
    ],
  },
  {
    name: 'sidecar-annotation-tests',
    description: 'Empty, blank and n/a annotations in sidecar entries.',
    tests: [
      {
        testname: 'valid-categorical-annotation-n/a',
        explanation: 'A categorical value annotated n/a has an entry and contributes nothing to its row',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red',
              ball: 'n/a',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tHED\n4.5\t0\tface\tBlue\n5.0\t0\tball\tGreen\n5.5\t0\tball\tn/a\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'valid-categorical-annotation-n/a-spliced',
        explanation: 'A categorical value annotated n/a contributes nothing where its column is spliced',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red, ({ball_type})',
            },
          },
          ball_type: {
            HED: {
              small: 'Small',
              none: 'n/a',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\tball_type\n4.5\t0\tface\tsmall\n5.0\t0\tface\tnone\n',
        sidecarErrors: [],
        tsvErrors: [],
        comboErrors: [],
      },
      {
        testname: 'invalid-categorical-annotation-empty',
        explanation: 'A categorical annotation must not be empty',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red',
              ball: '',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\n4.5\t0\tface\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('emptySidecarCategoricalAnnotation', {
              categoricalKey: '"ball"',
              sidecarKey: 'event_code',
              filePath: 'invalid-categorical-annotation-empty.json',
            }),
            { path: 'invalid-categorical-annotation-empty.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('emptySidecarCategoricalAnnotation', {
              categoricalKey: '"ball"',
              sidecarKey: 'event_code',
              filePath: 'invalid-categorical-annotation-empty.tsv',
            }),
            { path: 'invalid-categorical-annotation-empty.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-categorical-annotation-blank',
        explanation: 'A categorical annotation must not consist only of blanks',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red',
              ball: '   ',
            },
          },
        },
        eventsString: 'onset\tduration\tevent_code\n4.5\t0\tface\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('emptySidecarCategoricalAnnotation', {
              categoricalKey: '"ball"',
              sidecarKey: 'event_code',
              filePath: 'invalid-categorical-annotation-blank.json',
            }),
            { path: 'invalid-categorical-annotation-blank.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('emptySidecarCategoricalAnnotation', {
              categoricalKey: '"ball"',
              sidecarKey: 'event_code',
              filePath: 'invalid-categorical-annotation-blank.tsv',
            }),
            { path: 'invalid-categorical-annotation-blank.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-value-annotation-empty',
        explanation: 'The annotation of a value entry must contain exactly one #',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red',
            },
          },
          rt: {
            HED: '',
          },
        },
        eventsString: 'onset\tduration\tevent_code\trt\n4.5\t0\tface\t3\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: '',
              sidecarKey: 'rt',
              filePath: 'invalid-value-annotation-empty.json',
            }),
            { path: 'invalid-value-annotation-empty.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: '',
              sidecarKey: 'rt',
              filePath: 'invalid-value-annotation-empty.tsv',
            }),
            { path: 'invalid-value-annotation-empty.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-value-annotation-blank',
        explanation: 'The annotation of a value entry must contain exactly one #',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red',
            },
          },
          rt: {
            HED: ' ',
          },
        },
        eventsString: 'onset\tduration\tevent_code\trt\n4.5\t0\tface\t3\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: ' ',
              sidecarKey: 'rt',
              filePath: 'invalid-value-annotation-blank.json',
            }),
            { path: 'invalid-value-annotation-blank.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: ' ',
              sidecarKey: 'rt',
              filePath: 'invalid-value-annotation-blank.tsv',
            }),
            { path: 'invalid-value-annotation-blank.tsv' },
          ),
        ],
      },
      {
        testname: 'invalid-value-annotation-n/a',
        explanation: 'The annotation of a value entry must contain exactly one #',
        schemaVersion: '8.4.0',
        definitions: ['(Definition/Acc/#, (Acceleration/# m-per-s^2, Red))', '(Definition/MyColor, (Label/Pie))'],
        sidecar: {
          event_code: {
            HED: {
              face: 'Red',
            },
          },
          rt: {
            HED: 'n/a',
          },
        },
        eventsString: 'onset\tduration\tevent_code\trt\n4.5\t0\tface\t3\n',
        sidecarErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: 'n/a',
              sidecarKey: 'rt',
              filePath: 'invalid-value-annotation-n/a.json',
            }),
            { path: 'invalid-value-annotation-n/a.json' },
          ),
        ],
        tsvErrors: [],
        comboErrors: [
          BidsHedIssue.fromHedIssue(
            generateIssue('missingPlaceholder', {
              string: 'n/a',
              sidecarKey: 'rt',
              filePath: 'invalid-value-annotation-n/a.tsv',
            }),
            { path: 'invalid-value-annotation-n/a.tsv' },
          ),
        ],
      },
    ],
  },
]
