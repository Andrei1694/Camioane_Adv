import * as z from 'zod';
import { emailSchema } from './user-validation.ts';
import { allowedKeysSchema, objectSchema, parse } from './validation.ts';

function textSchema(max: number) {
  return z.string().trim().refine((value) => value.length > 0 && value.length <= max && !value.includes('\0'), { error: `Provide 1–${max} characters and no null characters` });
}
const common = { name: textSchema(200), address: textSchema(500), email: emailSchema };
const inputSchema = z.discriminatedUnion('type', [
  z.object({ ...common, type: z.literal('company'), cui: z.string().transform((value) => value.replace(/\s/g, '').toUpperCase()).pipe(z.string().regex(/^(RO)?[1-9]\d{1,9}$/)), phone: z.union([z.literal(''), z.null()]).optional() }),
  z.object({ ...common, type: z.literal('individual'), phone: z.string().transform((value) => value.replace(/[\s()-]/g, '')).pipe(z.string().regex(/^\+?\d{7,15}$/)), cui: z.union([z.literal(''), z.null()]).optional() }),
]);
export function parseBillingProfile(body: unknown, update = false) {
  const data = parse(objectSchema('A JSON object is required'), body);
  parse(allowedKeysSchema(['type', 'name', 'address', 'email', 'cui', 'phone', ...(update ? ['version'] : [])], 'Unsupported billing profile fields'), data);
  const fields = parse(inputSchema, data);
  return {
    customerType: fields.type === 'company' ? 'COMPANY' as const : 'INDIVIDUAL' as const,
    name: fields.name, address: fields.address, email: fields.email,
    cui: fields.type === 'company' ? fields.cui : null,
    phone: fields.type === 'individual' ? fields.phone : null,
  };
}
export function parseBillingProfileVersion(body: unknown) {
  const data = parse(objectSchema('A JSON object is required'), body);
  return parse(z.number().int().min(1).max(2147483647), data.version);
}
export type BillingProfileInput = ReturnType<typeof parseBillingProfile>;
