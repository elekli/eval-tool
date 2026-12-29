import { validArguments } from './schema-conformance';

const schema = {
  type: 'object',
  required: ['loc'],
  properties: { loc: { type: 'string' } },
};

test('valid args pass', () => {
  expect(validArguments(schema, { loc: 'TP' })).toBe(true);
});

test('missing required fails', () => {
  expect(validArguments(schema, {})).toBe(false);
});

test('unparsed args (undefined) fail closed', () => {
  expect(validArguments(schema, undefined)).toBe(false);
});

test('wrong type fails', () => {
  expect(validArguments(schema, { loc: 42 })).toBe(false);
});

test('extra properties still valid (schema does not use additionalProperties:false)', () => {
  expect(validArguments(schema, { loc: 'TP', extra: 'ok' })).toBe(true);
});

test('null args fail closed', () => {
  expect(validArguments(schema, null)).toBe(false);
});

describe('schemas generated from OpenAPI', () => {
  // MCP servers built from an OpenAPI spec keep keywords JSON Schema does not define.
  const openApiSchema = {
    type: 'object',
    properties: {
      ca_types: {
        type: 'array',
        items: { type: 'string', enum: ['Split', 'Dividend'], example: 'Dividend' },
      },
    },
    required: ['ca_types'],
  };

  test('accepts valid args when the schema has an "example" keyword', () => {
    expect(validArguments(openApiSchema, { ca_types: ['Split'] })).toBe(true);
  });

  test('still rejects invalid args when the schema has an "example" keyword', () => {
    expect(validArguments(openApiSchema, { ca_types: 'Split' })).toBe(false);
    expect(validArguments(openApiSchema, { ca_types: ['Other'] })).toBe(false);
    expect(validArguments(openApiSchema, {})).toBe(false);
  });
});

describe('schemas declaring JSON Schema 2020-12', () => {
  const schema2020 = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    type: 'object',
    properties: {
      // prefixItems only has meaning in 2020-12; draft-07 would ignore it.
      range: { type: 'array', prefixItems: [{ type: 'number' }, { type: 'number' }] },
      day: { type: 'string', format: 'date' },
    },
    required: ['range'],
  };

  test('accepts valid args', () => {
    expect(validArguments(schema2020, { range: [1, 2], day: '2026-12-29' })).toBe(true);
  });

  test('rejects args that break 2020-12 keywords, formats, or required', () => {
    expect(validArguments(schema2020, { range: ['a', 2] })).toBe(false);
    expect(validArguments(schema2020, { range: [1, 2], day: 'today' })).toBe(false);
    expect(validArguments(schema2020, {})).toBe(false);
  });
});
