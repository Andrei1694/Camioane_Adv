import * as z from 'zod';
import { allowedKeysSchema, objectSchema, parse, uuidSchema } from './validation.ts';

const time = /^([01]\d|2[0-3]):[0-5]\d$/;
const schema = z.object({
  fileId: uuidSchema('Invalid file ID'), product: z.enum(['Start', 'Plus']), route: z.number().int().min(0).max(1),
  budgetMinor: z.number().int().min(5000).max(1000000),
  start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  targeting: z.enum(['segment', 'time']).optional(), timeFrom: z.string().regex(time).optional(),
  timeTo: z.string().regex(time).optional(), days: z.number().int().min(1).max(365).optional(),
});
const keys = ['fileId', 'product', 'route', 'budgetMinor', 'start', 'targeting', 'timeFrom', 'timeTo', 'days'];
export function parseSubmissionQuote(body: unknown) {
  const data = parse(objectSchema('A JSON body is required'), body);
  parse(allowedKeysSchema(keys, 'Unsupported quote fields'), data);
  return parse(schema, data);
}
export function parseSubmission(body: unknown) {
  const data = parse(objectSchema('A JSON body is required'), body);
  parse(allowedKeysSchema([...keys, 'name', 'billingProfileId', 'billingVersion', 'requestKey', 'expectedCreditMinor', 'expectedDueMinor'], 'Unsupported campaign fields'), data);
  const fields = Object.fromEntries(keys.filter((key) => key in data).map((key) => [key, data[key]]));
  return {
    expectedCreditMinor: parse(z.number().int().min(0).max(5000), data.expectedCreditMinor),
    expectedDueMinor: parse(z.number().int().min(0).max(1000000), data.expectedDueMinor),
    ...parse(schema, fields), name: parse(z.string().trim().min(1).max(200).refine((value) => !value.includes('\0')), data.name),
    billingProfileId: parse(uuidSchema('Invalid billing profile ID'), data.billingProfileId),
    billingVersion: parse(z.number().int().min(1), data.billingVersion),
    requestKey: parse(uuidSchema('Invalid request key'), data.requestKey),
  };
}
export type SubmissionQuoteInput = ReturnType<typeof parseSubmissionQuote>;
export type SubmissionInput = ReturnType<typeof parseSubmission>;

export function parseSubmissionStatus(body: unknown) {
  const data = parse(objectSchema('A JSON body is required'), body);
  parse(allowedKeysSchema(['status', 'version'], 'Unsupported status fields'), data);
  return parse(z.object({ status: z.enum(['APPROVED', 'REJECTED', 'DELETED']), version: z.number().int().min(1).max(2147483646) }), data);
}
export type SubmissionStatusInput = ReturnType<typeof parseSubmissionStatus>;
