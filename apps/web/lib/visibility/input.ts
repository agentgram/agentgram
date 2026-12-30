import { z } from 'zod';
import { locales } from './messages';

const compactText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .transform((value) => value.normalize('NFKC').replace(/\s+/gu, ' '));

const address = (includePath: boolean) =>
  z
    .string()
    .trim()
    .min(1)
    .max(250)
    .transform((value, context) => {
      try {
        const url = new URL(value.includes('://') ? value : `https://${value}`);
        if (
          !['http:', 'https:'].includes(url.protocol) ||
          url.username ||
          url.password ||
          url.port ||
          (includePath && (url.search || url.hash)) ||
          !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*$/i.test(
            url.hostname
          )
        ) {
          throw new Error('invalid site');
        }
        const host = url.hostname.toLowerCase().replace(/^www\./, '');
        return includePath ? host + url.pathname.replace(/\/+$/u, '') : host;
      } catch {
        context.addIssue({ code: 'custom', message: 'Invalid site' });
        return z.NEVER;
      }
    });

const site = address(false);
const list = (item: z.ZodType<string>) =>
  z.preprocess((value) => {
    const entries =
      typeof value === 'string'
        ? value
            .split(/[,\n]/u)
            .map((entry) => entry.trim())
            .filter(Boolean)
        : value;
    return Array.isArray(entries) && !entries.length ? undefined : entries;
  }, z.array(item).max(10).optional());

export const countries = ['KR', 'US', 'JP', 'GB', 'CA', 'AU'] as const;

export const diagnosticInput = z.object({
  brand: compactText(80),
  aliases: list(compactText(80)),
  extraSites: list(site),
  excludedPaths: list(address(true)),
  site,
  topic: compactText(320),
  secondTopic: z.union([z.literal(''), compactText(320)]).optional(),
  mode: z.enum(['category', 'question']),
  language: z.enum(locales),
  country: z.enum(countries),
});

export const confirmedDiagnostic = diagnosticInput.extend({
  questions: z
    .tuple([compactText(500), compactText(500)])
    .refine(([first, second]) => first !== second),
});

export const inquiryInput = z.object({
  requestId: z.string().uuid(),
  brand: compactText(100),
  name: compactText(100),
  email: z.string().trim().max(254).email(),
  site: z.union([z.literal(''), site]).optional(),
  phone: z
    .string()
    .trim()
    .max(32)
    .regex(/^[+0-9 ()-]*$/)
    .optional(),
  message: z.string().trim().max(1500).optional(),
  language: z.enum(locales),
  consent: z.literal(true),
});

export type Diagnostic = z.output<typeof diagnosticInput> & {
  competitors?: { name: string; aliases?: string[] }[];
};
