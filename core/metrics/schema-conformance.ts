import Ajv from 'ajv';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';

// Shared Ajv instances, one per JSON Schema dialect — compile-and-cache validators by schema reference.
// strict: false because tool schemas come from outside: MCP servers generated from
// OpenAPI keep keywords such as `example`, and strict mode throws on unknown keywords.
const options = { allErrors: false, strict: false };
const ajv = new Ajv(options); // draft-07, also used when `$schema` is absent
const ajv2020 = new Ajv2020(options);
addFormats(ajv);
addFormats(ajv2020);

function ajvFor(schema: object): Ajv {
  const dialect = '$schema' in schema ? String(schema.$schema) : '';
  return dialect.includes('/draft/2020-12/') ? ajv2020 : ajv;
}

const cache = new WeakMap<object, ReturnType<typeof ajv.compile>>();

function getValidator(schema: object): ReturnType<typeof ajv.compile> {
  let validate = cache.get(schema);
  if (!validate) {
    validate = ajvFor(schema).compile(schema);
    cache.set(schema, validate);
  }
  return validate;
}

/**
 * Validate `args` against a JSON Schema object.
 * Fail-closed: `undefined` or `null` args always return false.
 */
export function validArguments(schema: object, args: unknown): boolean {
  if (args === undefined || args === null) return false;
  const validate = getValidator(schema);
  return validate(args) as boolean;
}
