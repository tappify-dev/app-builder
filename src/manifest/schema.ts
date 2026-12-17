import { z } from 'zod';
import {
  ADS_CHANGES,
  ADS_LEVELS,
  ADS_LEVEL_CHANGES,
  ADS_SHARED_METRICS,
  BOT_KINDS,
  CATEGORIES,
  CHARTS,
  CHAT_DESTINATION_MODES,
  CODE_STORAGE_EVENT_KINDS,
  CODE_STORAGE_OPERATIONS,
  CODE_STORAGE_REQUIRED_OPERATIONS,
  CODE_STORAGE_WRITE_OPERATIONS,
  CRASHES_OPERATIONS,
  EVENTS,
  GENERATION_LIMITS,
  KEYWORD_DATA_OPERATIONS,
  KEYWORD_DATA_PLATFORMS,
  PAGE_KEYS,
  SCOPE_KEYS,
  SERVED_SDK_MAJORS,
  SLOTS,
  TABLE_KEYS,
  findScope,
  slotsForPage,
} from './constants';
import { generationSchemaIssues } from './generation-schema';
import {
  STANDARD_METRICS,
  STANDARD_METRIC_KEYS,
  isStandardMetricKey,
} from './standard-metrics';
import type {
  ExtensionManifest,
  ManifestIssue,
  ManifestValidation,
  WorkDirection,
} from './types';

const SLUG = /^[a-z][a-z0-9-]{2,39}$/;
const CONTRIBUTION_ID = /^[a-z][a-z0-9-]{1,39}$/;
const SNAKE_CASE = /^[a-z][a-z0-9_]*$/;
const PROCEDURE_NAME = /^[a-zA-Z][a-zA-Z0-9_-]{1,59}$/;
const DOMAIN_EVENT = /^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$/;

const jsonSchema = z
  .record(z.string(), z.unknown())
  .describe(
    'A JSON Schema object used to validate and type the declared values.',
  );

/** The serialised size Tappify accepts for a tool or action input schema. */
export const AI_INPUT_SCHEMA_MAX_BYTES = 16_384;

/** The length Tappify accepts for one `title` or `description` inside it. */
export const AI_SCHEMA_TEXT_MAX = 500;

const AI_SCHEMA_TEXT_KEYS = new Set(['title', 'description']);
const AI_SCHEMA_MAX_DEPTH = 12;

function overlongSchemaText(value: unknown, depth = 0): string | null {
  if (depth > AI_SCHEMA_MAX_DEPTH) return null;

  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = overlongSchemaText(entry, depth + 1);
      if (found !== null) return found;
    }
    return null;
  }

  if (typeof value !== 'object' || value === null) return null;

  for (const [key, entry] of Object.entries(value)) {
    if (
      AI_SCHEMA_TEXT_KEYS.has(key) &&
      typeof entry === 'string' &&
      entry.length > AI_SCHEMA_TEXT_MAX
    ) {
      return key;
    }
    const found = overlongSchemaText(entry, depth + 1);
    if (found !== null) return found;
  }

  return null;
}

/**
 * The assistant reads the `title` and `description` strings inside a tool or
 * action input schema the same way it reads the tool description, so Tappify
 * bounds them the same way. A schema past either bound is refused at publish,
 * and the CLI refuses it here rather than letting you find out on upload.
 */
const aiInputSchema = jsonSchema.superRefine((value, ctx) => {
  const size = new TextEncoder().encode(JSON.stringify(value)).length;
  if (size > AI_INPUT_SCHEMA_MAX_BYTES) {
    ctx.addIssue({
      code: 'custom',
      message: `This input schema serialises to ${size} bytes; Tappify accepts at most ${AI_INPUT_SCHEMA_MAX_BYTES}. Describe the arguments in fewer words, or take fewer of them.`,
    });
  }

  const overlong = overlongSchemaText(value);
  if (overlong !== null) {
    ctx.addIssue({
      code: 'custom',
      message: `A "${overlong}" inside this input schema is longer than ${AI_SCHEMA_TEXT_MAX} characters. The assistant reads it like the tool description, which is bounded the same way.`,
    });
  }
});

const httpsUrl = z.url().startsWith('https://');
const entryPath = z
  .string()
  .min(1)
  .max(200)
  .describe(
    'The source file that renders this contribution, as a path relative to the manifest. It has to be present as an expose in the built bundle.',
  );
const contributionId = z
  .string()
  .regex(CONTRIBUTION_ID)
  .describe(
    'The id for this contribution, and the handle the host and your generated types refer to it by.',
  );
const title = z
  .string()
  .min(1)
  .max(60)
  .describe('The label owners read on this contribution.');

const scopeEntry = z
  .object({
    key: z
      .enum(SCOPE_KEYS, {
        error: 'Unknown scope key; see the Scopes reference.',
      })
      .describe('The scope key, from the scopes reference.'),
    justification: z
      .string()
      .min(20)
      .max(500)
      .describe(
        'Why this extension asks for the scope, in your own words. Shown on the consent screen, and required for the scopes that ask for one.',
      )
      .optional(),
  })
  .strict();

const mobile = z
  .boolean()
  .describe(
    'Whether this surface is drawn on phone layouts. Defaults to true; set false to hide it there.',
  )
  .optional();

const hostPage = (what: string) => z.enum(PAGE_KEYS).describe(what);

const pageContribution = z
  .object({
    id: contributionId,
    title,
    entry: entryPath,
    nav: z
      .boolean()
      .describe(
        'Whether this page also gets an entry in the project navigation. The route `/projects/:projectId/ext/:extensionId/:pageId` exists either way.',
      )
      .optional(),
    mobile,
  })
  .strict();

const tabContribution = z
  .object({
    id: contributionId,
    title,
    entry: entryPath,
    page: hostPage('The host page this tab sits on.'),
    mobile,
  })
  .strict();

const widgetContribution = z
  .object({
    id: contributionId,
    title,
    entry: entryPath,
    page: hostPage('The host page this widget renders on.'),
    slot: z
      .enum(SLOTS)
      .describe(
        'The named anchor on that page. A slot that is not on the page fails validation.',
      ),
    size: z
      .enum(['1x1', '2x1', '2x2'])
      .describe(
        "The widget's footprint in the slot grid, as columns by rows. Every slot takes all three.",
      ),
    expandable: z
      .boolean()
      .describe(
        'Whether owners can open the same component in the expand panel.',
      )
      .optional(),
  })
  .strict();

const seriesContribution = z
  .object({
    id: contributionId,
    label: title,
    chart: z.enum(CHARTS).describe('The host chart this line is drawn on.'),
    metric: z
      .string()
      .min(1)
      .max(60)
      .describe(
        'The connector metric this line plots. It has to be one the connector declares.',
      ),
  })
  .strict();

const bannerContribution = z
  .object({
    id: contributionId,
    page: hostPage('The host page this banner appears on.'),
    event: z
      .string()
      .regex(DOMAIN_EVENT)
      .describe(
        'The event that raises it. Declare the same name under `contributes.webhooks` with `as: "banner"`.',
      ),
  })
  .strict();

const rowActionContribution = z
  .object({
    id: contributionId,
    title,
    table: z
      .enum(TABLE_KEYS)
      .describe('The host table whose row menu gains this entry.'),
    entry: entryPath,
  })
  .strict();

const markerContribution = z
  .object({
    id: contributionId,
    label: title,
    chart: z
      .union([z.enum(CHARTS), z.literal('*')])
      .describe(
        'The host chart this marker is drawn on, or `*` for every chart.',
      ),
    event: z
      .string()
      .regex(DOMAIN_EVENT)
      .describe(
        'The event that places it on the time axis. Declare the same name under `contributes.webhooks` with `as: "event"`.',
      ),
    glyph: z
      .string()
      .min(1)
      .max(2)
      .describe('The one or two characters drawn at the marker.'),
  })
  .strict();

const settingsContribution = z
  .object({
    entry: entryPath,
    schema: jsonSchema.describe(
      'The JSON Schema for the values owners fill in. It becomes `TapSettingsProps["values"]` and the reserved `settings` singleton.',
    ),
  })
  .strict();

const storageCollection = z
  .object({
    scope: z
      .enum(['user', 'install', 'organization', 'project'])
      .describe(
        'Who the documents belong to: one `user`, the whole `install`, the `organization`, or one `project`. On an organization install, `project` keeps a separate set of documents for each project.',
      ),
    singleton: z
      .boolean()
      .describe(
        'Whether the collection holds exactly one document rather than many.',
      )
      .optional(),
    schema: jsonSchema.describe(
      'The JSON Schema for one document in this collection.',
    ),
  })
  .strict();

const credentialField = z
  .object({
    name: z
      .string()
      .regex(SNAKE_CASE)
      .describe('The key your server reads this value back as.'),
    label: z
      .string()
      .min(1)
      .max(60)
      .describe('The label owners read above the input.'),
    type: z
      .enum(['text', 'password', 'textarea', 'file', 'select'])
      .describe('How the input is drawn to the owner.'),
    required: z
      .boolean()
      .describe('Whether owners have to fill it in before the install works.'),
    options: z
      .array(z.string())
      .describe('The choices offered, for a `select` field.')
      .optional(),
    source: z
      .literal('server')
      .describe(
        'Set on a `select` field whose choices your server lists, at `POST /tappify/fields/options`. Tappify asks the owner after the install is connected, so your server gets the credentials it needs to list them.',
      )
      .optional(),
    dependsOn: z
      .array(z.string().regex(SNAKE_CASE))
      .min(1)
      .max(5)
      .describe(
        'The fields declared before this one that the owner answers first, for a `source: "server"` field. Their values reach your server as `values`.',
      )
      .optional(),
    help: z
      .string()
      .max(200)
      .describe('The hint drawn under the input.')
      .optional(),
    advanced: z
      .boolean()
      .describe(
        'Puts the field under Advanced, which owners open only when they need it. Only an optional field can be advanced.',
      )
      .optional(),
  })
  .strict();

const credentialGuide = httpsUrl.describe(
  'A page that walks owners through finding each value, step by step. The install dialog links to it as "Read the guide".',
);

const credentialFields = z
  .array(credentialField)
  .max(20)
  .superRefine((fields, context) => {
    fields.forEach((field, index) => {
      if (field.advanced === true && field.required) {
        context.addIssue({
          code: 'custom',
          path: [index, 'advanced'],
          message:
            'A required field cannot sit under Advanced, where owners may never open it. Remove advanced or set required to false.',
        });
      }
      if (field.source === undefined) {
        if (field.dependsOn !== undefined) {
          context.addIssue({
            code: 'custom',
            path: [index, 'dependsOn'],
            message:
              'Only a field with source "server" can depend on other fields. Remove dependsOn or set source to "server".',
          });
        }
        return;
      }
      if (field.type !== 'select' || field.options !== undefined) {
        context.addIssue({
          code: 'custom',
          path: [index, 'source'],
          message:
            'A field with source "server" is a select with no options of its own. Set type to "select" and remove options.',
        });
      }
      const earlier = fields.slice(0, index).map(other => other.name);
      for (const name of field.dependsOn ?? []) {
        if (earlier.includes(name)) continue;
        context.addIssue({
          code: 'custom',
          path: [index, 'dependsOn'],
          message: `"${name}" is not a field declared before "${field.name}". List only fields that come earlier.`,
        });
      }
    });
  });

const connectorContribution = z
  .object({
    auth: z
      .object({
        method: z
          .enum(['none', 'api_key', 'oauth'])
          .describe('The credential flow owners go through at install.'),
        provider: z
          .string()
          .min(1)
          .describe('The OAuth provider configured in the vendor portal.')
          .optional(),
        scopes: z
          .array(z.string())
          .describe(
            'The scopes requested with vendor-held OAuth. Use an empty list when the provider needs no scope parameter.',
          )
          .optional(),
        fields: credentialFields
          .describe(
            'The values owners enter or choose. They reach your server as `credentials` on every call. With vendor-held OAuth they sit beside the sign-in, for what the sign-in does not tell you, such as which project to read.',
          )
          .optional(),
        guide: credentialGuide.optional(),
        oauth: z
          .object({
            authorizationUrl: httpsUrl.describe(
              'Where owners are sent to approve access.',
            ),
            tokenUrl: httpsUrl.describe(
              'Where the authorization code is exchanged for a token.',
            ),
            scopes: z
              .array(z.string())
              .describe(
                "The scopes asked of the outside service. These are that service's scopes, not Tappify's.",
              ),
            tokenRequestEncoding: z
              .enum(['form', 'json'])
              .describe(
                'The request body encoding for authorization-code and refresh token exchanges. When omitted, uses form encoding (application/x-www-form-urlencoded); json uses application/json.',
              )
              .optional(),
          })
          .strict()
          .describe('The endpoints, for `method: "oauth"`.')
          .optional(),
      })
      .strict()
      .refine(
        auth =>
          (auth.provider === undefined && auth.scopes === undefined) ||
          (auth.method === 'oauth' &&
            auth.provider !== undefined &&
            auth.scopes !== undefined &&
            auth.oauth === undefined),
        'Vendor-held OAuth requires method "oauth", provider and scopes, and cannot include an oauth block.',
      )
      .describe('How owners authenticate this connector.')
      .optional(),
    sync: z
      .enum(['5m', '15m', '1h', '6h', '24h'])
      .describe('How often Tappify asks your server to sync.')
      .optional(),
    metrics: z
      .array(
        z
          .object({
            key: z
              .string()
              .regex(SNAKE_CASE)
              .describe('The metric key. A series names it to draw its line.'),
            label: z
              .string()
              .min(1)
              .max(60)
              .describe('The label owners read on the metric.'),
            unit: z
              .enum(['count', 'ratio', 'currency', 'seconds', 'bytes'])
              .describe('How the value is formatted.'),
            kind: z
              .enum(['gauge', 'counter'])
              .describe(
                'Whether the value is a level at a point in time (`gauge`) or accumulates (`counter`).',
              ),
            dimensions: z
              .array(
                z
                  .object({
                    key: z
                      .string()
                      .regex(SNAKE_CASE)
                      .describe('The dimension key.'),
                    label: z
                      .string()
                      .min(1)
                      .max(60)
                      .describe('The label owners read on the dimension.'),
                  })
                  .strict(),
              )
              .max(10)
              .describe('The breakdowns this metric can be split by.')
              .optional(),
            backfillDays: z
              .number()
              .int()
              .min(1)
              .max(90)
              .describe('How many days of history to fetch on the first sync.')
              .optional(),
            standard: z
              .enum(STANDARD_METRIC_KEYS)
              .describe(
                'The standard metric this one reports. Tappify features read standard metrics without knowing which extension supplied them.',
              )
              .optional(),
            private: z
              .boolean()
              .describe(
                "Keeps this metric out of other extensions' `connected-metrics` reads.",
              )
              .optional(),
            restateDays: z
              .number()
              .int()
              .min(0)
              .max(90)
              .describe(
                'How many days before the newest stored value Tappify asks for again on each sync, for numbers that settle late.',
              )
              .optional(),
          })
          .strict(),
      )
      .max(50)
      .describe(
        'The metrics this connector writes into the metrics store. Needs the `metrics:write` scope.',
      )
      .optional(),
  })
  .strict();

const webhookContribution = z
  .object({
    event: z
      .string()
      .regex(DOMAIN_EVENT)
      .describe('The event name your server posts, as `domain.thing`.'),
    as: z
      .enum(['alert', 'banner', 'event'])
      .describe(
        'What Tappify turns it into: an inbox `alert`, a page `banner`, or an `event` a chart marker and `tap.data.subscribe` can read.',
      ),
    payload: jsonSchema.describe(
      'The JSON Schema for the body your server posts. An alert or a banner has to carry `why`.',
    ),
  })
  .strict();

const generationSchema = z
  .record(z.string(), z.unknown(), {
    error: 'A generation schema is an object at the root.',
  })
  .superRefine((schema, ctx) => {
    for (const message of generationSchemaIssues(schema)) {
      ctx.addIssue({ code: 'custom', message });
    }
  })
  .describe('An object at the root, using the generation JSON Schema subset.');

const aiContribution = z
  .object({
    generations: z
      .array(
        z
          .object({
            id: z.string().regex(/^[a-z][a-z0-9_]{1,39}$/),
            description: z.string().min(10).max(200),
            instructions: z
              .string()
              .min(1)
              .max(200)
              .regex(/\.(?:md|markdown)$/i)
              .describe(
                'The markdown file in the bundle, as a path relative to the manifest. At most 4,000 words.',
              ),
            input: generationSchema,
            output: generationSchema,
          })
          .strict(),
      )
      .max(
        GENERATION_LIMITS.perExtension,
        'An extension declares at most 5 generations.',
      )
      .describe('Host-run AI generations. Needs the `ai:generate` scope.')
      .optional(),
    tools: z
      .array(
        z
          .object({
            id: contributionId,
            description: z
              .string()
              .min(10)
              .max(500)
              .describe(
                'What this tool does, in the words the assistant reads when it decides whether to call it.',
              ),
            input: aiInputSchema.describe(
              'The JSON Schema for the arguments the assistant passes. The assistant reads the `title` and `description` strings inside it, so they are scanned at publish and the whole schema is bounded at 16 KB.',
            ),
            returns: z
              .enum(['comparison', 'table', 'series', 'list', 'value'])
              .describe('The card the host draws from the result.'),
            cost: z
              .enum(['low', 'medium', 'high'])
              .describe(
                'Roughly what one call costs to serve, so the assistant can prefer a cheaper tool.',
              ),
            cache: z
              .enum(['1m', '5m', '1h'])
              .describe(
                'How long an identical call may be served from cache instead of reaching your server.',
              )
              .optional(),
          })
          .strict(),
      )
      .max(15, 'An extension declares at most 15 assistant tools.')
      .describe(
        'The tools the assistant may call on your server. Needs the `ai:tools` scope.',
      )
      .optional(),
    mentions: z
      .array(
        z
          .object({
            id: contributionId,
            label: title,
            list: z
              .string()
              .min(1)
              .max(200)
              .describe(
                'The path that answers the picker with `{ items: [{ id, label }] }`. The host always calls `/tappify/mentions/<id>` under `server.baseUrl`, which is the route `createTappifyHandler` serves. Write that path here; it records the route, it does not choose it.',
              ),
          })
          .strict(),
      )
      .max(10)
      .describe(
        'The things owners can name with @ in chat, and where to list them. Needs the `ai:tools` scope.',
      )
      .optional(),
    actions: z
      .array(
        z
          .object({
            id: contributionId,
            description: z
              .string()
              .min(10)
              .max(500)
              .describe(
                'What this action does, in the words the owner will read on the approval card.',
              ),
            input: aiInputSchema.describe(
              'The JSON Schema for the arguments the assistant passes. The assistant reads the `title` and `description` strings inside it, so they are scanned at publish and the whole schema is bounded at 16 KB.',
            ),
            approval: z
              .literal(true)
              .describe(
                'Always true. An action goes through an owner approval; there is no way to opt out.',
              ),
            reversible: z
              .boolean()
              .describe('Whether the owner can undo it after it runs.'),
            scope: z
              .enum(SCOPE_KEYS)
              .describe(
                'The scope this action needs. Declare it under `scopes` as well.',
              ),
            estimatesCost: z
              .boolean()
              .describe(
                'Whether the approval card will show what the action costs.',
              )
              .optional(),
          })
          .strict(),
      )
      .max(10, 'An extension declares at most 10 assistant actions.')
      .describe(
        "The actions the assistant may run, each behind an owner approval. Needs the `ai:actions` scope, and each action's own scope. `tap.actions.run` creates the run and resolves with it; the host draws the approval card and calls your server only once the owner approves.",
      )
      .optional(),
    knowledge: z
      .array(
        z
          .object({
            id: contributionId,
            category: z
              .enum(['metric_definitions', 'gotchas', 'setup'])
              .describe('What kind of knowledge the file carries.'),
            file: z
              .string()
              .min(1)
              .max(200)
              .describe(
                'The markdown file in the bundle, as a path relative to the manifest.',
              ),
          })
          .strict(),
      )
      .max(20)
      .describe(
        'Markdown the assistant indexes and cites when it answers about this extension.',
      )
      .optional(),
    skills: z
      .array(
        z
          .object({
            id: contributionId,
            name: z
              .string()
              .min(1)
              .max(60)
              .describe('The skill name the assistant matches on.'),
            description: z
              .string()
              .min(10)
              .max(300)
              .describe('When the assistant should reach for this skill.'),
            file: z
              .string()
              .min(1)
              .max(200)
              .describe(
                'The markdown file in the bundle, as a path relative to the manifest.',
              ),
            tools: z
              .array(z.string())
              .max(15)
              .describe('The tool ids this skill is allowed to use.')
              .optional(),
          })
          .strict(),
      )
      .max(5, 'An extension declares at most 5 skills.')
      .describe(
        'Markdown procedures that shape how the assistant works. Needs the `ai:skills` scope.',
      )
      .optional(),
    prompts: z
      .array(
        z
          .object({
            id: contributionId,
            title,
            template: z
              .string()
              .min(1)
              .max(2000)
              .describe(
                'The prompt text, with `{{project.*}}`, `{{context.*}}` and `{{input.*}}` placeholders. The owner sees it resolved before it is sent.',
              ),
            surfaces: z
              .array(
                z.enum(['chat_suggestion', 'widget', 'page', 'result_card']),
              )
              .min(1)
              .describe('Where the host draws this prompt as a chip.'),
            after: z
              .array(z.string())
              .max(15)
              .describe(
                "The tool ids whose results this prompt follows up on. They have to be this extension's own.",
              )
              .optional(),
            input: jsonSchema
              .describe(
                'The JSON Schema for a short form the owner fills in before the prompt is sent.',
              )
              .optional(),
          })
          .strict(),
      )
      .max(20, 'An extension declares at most 20 prompt templates.')
      .describe(
        'Prompt templates the host offers owners as chips. Needs the `ai:skills` scope.',
      )
      .optional(),
    context: z
      .array(
        z
          .object({
            id: contributionId,
            description: z
              .string()
              .min(10)
              .max(300)
              .describe('What context this provider adds to the turn.'),
            when: z
              .array(z.enum(['turn_start', 'mention']))
              .min(1)
              .describe('When the host calls your server for it.'),
            cache: z
              .enum(['1m', '5m', '1h'])
              .describe('How long the context may be reused before refetching.')
              .optional(),
          })
          .strict(),
      )
      .max(3, 'An extension declares at most 3 context providers.')
      .describe(
        'Providers the host calls to put your data in front of the assistant. Needs the `ai:skills` scope.',
      )
      .optional(),
  })
  .strict();

const statusNames = (stage: string) =>
  z.array(z.string()).describe(`Your own status names that mean ${stage}.`);

const legacyWorkContribution = z
  .object({
    kind: z
      .enum(['tracker', 'docs', 'chat'])
      .describe('What kind of destination this is.'),
    container: z
      .object({
        label: z
          .string()
          .min(1)
          .max(60)
          .describe(
            'What you call a container, such as "Project", "Space" or "Channel". Owners read it when they pick one.',
          ),
        list: z
          .string()
          .min(1)
          .describe(
            'The path under `server.baseUrl` that lists the containers an owner can choose from.',
          ),
      })
      .strict()
      .describe('Where items land, and how owners pick one.'),
    creates: z
      .array(z.enum(['issue', 'page', 'message']))
      .min(1)
      .describe('What this destination can create.'),
    fields: z
      .object({
        priority: z
          .array(z.string())
          .describe('Your own priority names, highest first.')
          .optional(),
        labels: z.boolean().describe('Whether items carry labels.').optional(),
        assignee: z
          .boolean()
          .describe('Whether items carry an assignee.')
          .optional(),
        required: z
          .array(z.string())
          .describe(
            'The fields an owner has to fill in before you can create.',
          ),
      })
      .strict()
      .describe('What a created item carries.'),
    attachments: z
      .array(z.enum(['image', 'link']))
      .describe('What can be attached to a created item.'),
    comments: z
      .enum(['two-way', 'none'])
      .describe('Whether comments sync back and forth or not at all.'),
    status: z
      .object({
        webhook: z
          .string()
          .regex(DOMAIN_EVENT)
          .describe('The event your server posts when an item changes status.'),
        map: z
          .object({
            open: statusNames('not started'),
            in_progress: statusNames('under way'),
            done: statusNames('finished'),
          })
          .strict()
          .describe(
            'Your status names, grouped into the three stages Tappify draws.',
          ),
      })
      .strict()
      .describe('How status travels back from your system.')
      .optional(),
    identity: z
      .enum(['user', 'install'])
      .describe(
        'Whether items are created as the owner who asked (`user`) or as the install itself.',
      ),
  })
  .strict();

const workDirection = z.enum([
  'none',
  'to_provider',
  'from_provider',
  'two-way',
]);

const workAuth = z.discriminatedUnion('method', [
  z
    .object({
      method: z.literal('oauth'),
      provider: z.string().min(1).describe('The OAuth provider identifier.'),
      scopes: z
        .array(z.string())
        .describe('The scopes requested from the provider.'),
    })
    .strict(),
  z
    .object({
      method: z.literal('api_key'),
      fields: credentialFields,
      guide: credentialGuide.optional(),
    })
    .strict(),
]);

const currentWorkContribution = legacyWorkContribution.extend({
  container: legacyWorkContribution.shape.container
    .describe(
      'Deprecated. Resolve containers dynamically with describe_container.',
    )
    .optional(),
  fields: legacyWorkContribution.shape.fields
    .describe('Deprecated. Resolve fields dynamically with describe_container.')
    .optional(),
  comments: z.union([
    z
      .enum(['two-way', 'none'])
      .describe('Deprecated. Declare a comments capability object.'),
    z
      .object({
        direction: workDirection,
        supportsEdits: z.literal(false),
        supportsDeletes: z.literal(false),
      })
      .strict(),
  ]),
  status: z
    .object({
      direction: workDirection,
      webhook: z.string().regex(DOMAIN_EVENT).optional(),
      map: z
        .object({
          open: statusNames('not started'),
          in_progress: statusNames('under way'),
          done: statusNames('finished'),
        })
        .strict()
        .describe(
          'Deprecated. Resolve statuses dynamically with describe_container.',
        )
        .optional(),
    })
    .strict()
    .optional(),
  auth: workAuth.describe('How owners authenticate the work destination.'),
});

const workContribution = z.union([
  currentWorkContribution,
  legacyWorkContribution.describe(
    'Deprecated SDK v2 work declaration. Migrate to work capabilities and auth.',
  ),
]);

const adsRoleNotAvailable = (role: string) =>
  z
    .never({
      error: `The ${role} role is not available yet. Declare acquisition only.`,
    })
    .describe('Not available yet.')
    .optional();

const adsAcquisition = z
  .object({
    levels: z
      .array(
        z
          .object({
            level: z.enum(ADS_LEVELS).describe('The level this entry is for.'),
            label: z
              .string()
              .min(1)
              .max(40)
              .describe(
                'What your network calls this level, such as "Ad set". Owners read it in the Ads section.',
              ),
            changes: z
              .array(z.enum(ADS_CHANGES))
              .describe(
                'What Tappify may change on this level. Leave it out for a level owners can only read. Needs the `ads:manage` scope.',
              )
              .optional(),
          })
          .strict(),
      )
      .min(1)
      .max(ADS_LEVELS.length)
      .describe(
        'The levels of your network this extension reports. A campaign level is required.',
      ),
    metrics: z
      .array(
        z
          .object({
            key: z.enum(ADS_SHARED_METRICS).describe('The shared number.'),
            definition: z
              .string()
              .min(10)
              .max(300)
              .describe(
                'What this number counts on your network, in one sentence. Owners and the assistant read it beside the number.',
              ),
          })
          .strict(),
      )
      .min(1)
      .max(ADS_SHARED_METRICS.length)
      .describe('The shared numbers this extension reports.'),
    extraMetrics: z
      .array(
        z
          .object({
            key: z
              .string()
              .regex(SNAKE_CASE)
              .describe('The key rows carry this number under.'),
            label: z
              .string()
              .min(1)
              .max(60)
              .describe('The label owners read on the number.'),
            unit: z
              .enum(['count', 'ratio', 'currency', 'seconds', 'bytes'])
              .describe('How the value is formatted.'),
            definition: z
              .string()
              .min(10)
              .max(300)
              .describe('What this number counts, in one sentence.'),
          })
          .strict(),
      )
      .max(20)
      .describe('Numbers your network reports beyond the shared ones.')
      .optional(),
    detailPanels: z
      .array(
        z
          .object({
            id: contributionId,
            level: z
              .enum(['campaign', 'ad_group'])
              .describe('The level whose view this panel is drawn in.'),
            entry: entryPath,
          })
          .strict(),
      )
      .max(2)
      .describe(
        'Panels the host draws inside a campaign or ad group view for settings only your network has. Needs the `ui:render` scope.',
      )
      .optional(),
    createPanel: z
      .object({ id: contributionId, entry: entryPath })
      .strict()
      .describe(
        'The panel the host opens when an owner creates a campaign on your network. Needs the `ui:render` scope.',
      )
      .optional(),
  })
  .strict();

const adsContribution = z
  .object({
    auth: workAuth.describe('How owners sign in to the ad network.'),
    sync: z
      .enum(['15m', '1h', '6h', '24h'])
      .describe('How often Tappify asks your server for ads data.'),
    backfillDays: z
      .number()
      .int()
      .min(1)
      .max(90)
      .describe(
        'How many days of history to fetch on the first sync. 30 when omitted.',
      )
      .optional(),
    acquisition: adsAcquisition.describe(
      'The campaigns, ad groups, ads and keywords this network runs, and their numbers.',
    ),
    attribution: adsRoleNotAvailable('attribution'),
    monetization: adsRoleNotAvailable('monetization'),
  })
  .strict()
  .superRefine((ads, ctx) => {
    const seen = new Set<string>();
    for (const [index, entry] of ads.acquisition.levels.entries()) {
      if (seen.has(entry.level)) {
        ctx.addIssue({
          code: 'custom',
          path: ['acquisition', 'levels', index, 'level'],
          message: `acquisition.levels lists ${entry.level} twice. Declare each level once.`,
        });
      }
      seen.add(entry.level);
    }
    if (!seen.has('campaign')) {
      ctx.addIssue({
        code: 'custom',
        path: ['acquisition', 'levels'],
        message:
          'An ad network declares a campaign level. Add { "level": "campaign" } to acquisition.levels.',
      });
    }
    const shared = new Set<string>(ADS_SHARED_METRICS);
    for (const [index, metric] of (
      ads.acquisition.extraMetrics ?? []
    ).entries()) {
      if (shared.has(metric.key)) {
        ctx.addIssue({
          code: 'custom',
          path: ['acquisition', 'extraMetrics', index, 'key'],
          message: `"${metric.key}" is a shared number. Declare it under acquisition.metrics instead.`,
        });
      }
    }
    const panels = new Set<string>();
    for (const [index, panel] of (
      ads.acquisition.detailPanels ?? []
    ).entries()) {
      if (panels.has(panel.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['acquisition', 'detailPanels', index, 'id'],
          message: `Two panels are named "${panel.id}". Give each panel its own id.`,
        });
      }
      panels.add(panel.id);
    }
    const create = ads.acquisition.createPanel;
    if (create && panels.has(create.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['acquisition', 'createPanel', 'id'],
        message: `Two panels are named "${create.id}". Give each panel its own id.`,
      });
    }
  });

const keywordDataContribution = z
  .object({
    supports: z
      .array(z.enum(KEYWORD_DATA_OPERATIONS))
      .min(1)
      .max(KEYWORD_DATA_OPERATIONS.length)
      .describe(
        'What your server answers: `metrics` for the volume and difficulty of given keywords, `suggestions` for keywords related to given seeds.',
      ),
    platforms: z
      .array(z.enum(KEYWORD_DATA_PLATFORMS))
      .min(1)
      .max(KEYWORD_DATA_PLATFORMS.length)
      .describe('The stores your keyword data covers.'),
  })
  .strict()
  .superRefine((keywordData, ctx) => {
    const operations = new Set<string>();
    for (const [index, operation] of keywordData.supports.entries()) {
      if (operations.has(operation)) {
        ctx.addIssue({
          code: 'custom',
          path: ['supports', index],
          message: `supports lists ${operation} twice. Declare each operation once.`,
        });
      }
      operations.add(operation);
    }
    const platforms = new Set<string>();
    for (const [index, platform] of keywordData.platforms.entries()) {
      if (platforms.has(platform)) {
        ctx.addIssue({
          code: 'custom',
          path: ['platforms', index],
          message: `platforms lists ${platform} twice. Declare each platform once.`,
        });
      }
      platforms.add(platform);
    }
  });

const crashesContribution = z
  .object({
    supports: z
      .array(z.enum(CRASHES_OPERATIONS))
      .min(1)
      .max(CRASHES_OPERATIONS.length)
      .describe(
        'What your server answers: `groups` for the crash groups your crash reporter holds, `details` for the stack trace and breadcrumbs of one group. `groups` is required.',
      ),
  })
  .strict()
  .superRefine((crashes, ctx) => {
    const operations = new Set<string>();
    for (const [index, operation] of crashes.supports.entries()) {
      if (operations.has(operation)) {
        ctx.addIssue({
          code: 'custom',
          path: ['supports', index],
          message: `supports lists ${operation} twice. Declare each operation once.`,
        });
      }
      operations.add(operation);
    }
    if (crashes.supports.length > 0 && !operations.has('groups')) {
      ctx.addIssue({
        code: 'custom',
        path: ['supports'],
        message: 'A crash reporter supports groups. Add "groups" to supports.',
      });
    }
  });

const HOST_NAME =
  /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:\d{1,5})?$/;

const codeStorageContribution = z
  .object({
    host: z
      .string()
      .regex(
        HOST_NAME,
        'Give the host name alone, such as "github.com": no scheme, path or trailing slash.',
      )
      .max(253)
      .describe(
        'The web host your repositories live on, such as "github.com". Tappify matches repository and clone URLs against it.',
      ),
    supports: z
      .array(z.enum(CODE_STORAGE_OPERATIONS))
      .min(1)
      .max(CODE_STORAGE_OPERATIONS.length)
      .describe(
        'What your server answers, one `POST /tappify/code-storage/<operation>` route each. Every read builds need is required; writes, pull requests, checks, code search, archives, repository creation and extra credentials are optional. An operation that changes a repository needs the `code:write` scope.',
      ),
    events: z
      .array(z.enum(CODE_STORAGE_EVENT_KINDS))
      .max(CODE_STORAGE_EVENT_KINDS.length)
      .describe(
        'The repository events your server posts to Tappify with `sendCodeStorageEvent`. Any event needs the `code:events` scope.',
      ),
  })
  .strict()
  .superRefine((codeStorage, ctx) => {
    const operations = new Set<string>();
    for (const [index, operation] of codeStorage.supports.entries()) {
      if (operations.has(operation)) {
        ctx.addIssue({
          code: 'custom',
          path: ['supports', index],
          message: `supports lists ${operation} twice. Declare each operation once.`,
        });
      }
      operations.add(operation);
    }
    const missing = CODE_STORAGE_REQUIRED_OPERATIONS.filter(
      operation => !operations.has(operation),
    );
    if (missing.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['supports'],
        message: `Code storage answers every required operation. Add ${missing.map(operation => `"${operation}"`).join(', ')} to supports.`,
      });
    }
    const events = new Set<string>();
    for (const [index, event] of codeStorage.events.entries()) {
      if (events.has(event)) {
        ctx.addIssue({
          code: 'custom',
          path: ['events', index],
          message: `events lists ${event} twice. Declare each event once.`,
        });
      }
      events.add(event);
    }
  });

const botContribution = z
  .object({
    name: z
      .string()
      .max(40)
      .regex(
        /^[^\s[\]()](?:[^\r\n[\]()]*[^\s[\]()])?$/,
        'Give the name on one line, without brackets or spaces around it.',
      )
      .describe('The name people tag and see on its replies.'),
    kind: z
      .enum(BOT_KINDS)
      .describe(
        "What a tag starts. `code_fix` changes the code in the customer's own code host workflow and opens a pull request.",
      ),
    codeFix: z
      .object({
        agent: z
          .string()
          .regex(/^[a-z][a-z0-9-]{0,39}$/)
          .describe('The agent the workflow runs, such as "claude".'),
        secretName: z
          .string()
          .regex(
            /^[A-Z][A-Z0-9_]{0,99}$/,
            'A secret name is capital letters, digits and underscores, starting with a letter.',
          )
          .describe(
            "The code host secret that holds the customer's own credential. Tappify never reads it.",
          ),
        tokenCommand: z
          .string()
          .regex(/^[^\r\n]{1,200}$/, 'Give the command on one line.')
          .describe('The command a customer runs to get that credential.'),
      })
      .strict()
      .describe('How the workflow runs the coding agent.'),
  })
  .strict();

const chatContribution = z
  .object({
    auth: z
      .object({
        method: z.literal('oauth', {
          error:
            'A chat extension signs in with OAuth. Set auth.method to "oauth"; Tappify takes no API keys or pasted webhook URLs for chat.',
        }),
        provider: z.string().min(1).describe('The OAuth provider identifier.'),
        scopes: z
          .array(z.string().min(1))
          .min(
            1,
            'Ask the chat tool for at least one scope, such as "incoming-webhook".',
          )
          .describe(
            "The scopes asked of the chat tool. These are that tool's scopes, not Tappify's.",
          ),
      })
      .strict()
      .describe(
        'How owners sign in to the chat tool. Tappify runs the OAuth flow with the client set in the vendor portal and hands your server the token response.',
      ),
    destination: z
      .enum(CHAT_DESTINATION_MODES)
      .describe(
        "Where the owner chooses the channel: `from_oauth` when the chat tool's own consent screen asks for it, `picked` when Tappify shows the options your server answers on `/tappify/chat/destinations`.",
      ),
  })
  .strict();

// Every field is optional so a vendor can fill the listing one value at a time;
// the public-visibility refinement below requires all five before publishing.
const listing = z
  .object({
    longDescription: z
      .string()
      .min(1)
      .max(5000)
      .describe('The body of your listing page, in markdown.')
      .optional(),
    screenshots: z
      .array(z.string().min(1))
      .min(1, 'A listing shows 1 to 6 screenshots.')
      .max(6, 'A listing shows 1 to 6 screenshots.')
      .describe(
        'Screenshot files carried in the bundle, as paths relative to the manifest. png at 1600 by 1000.',
      )
      .optional(),
    website: httpsUrl
      .describe('Where owners go to learn more about this extension.')
      .optional(),
    supportUrl: httpsUrl
      .describe('Where owners go when something breaks.')
      .optional(),
    privacyUrl: httpsUrl
      .describe(
        'Your privacy policy, linked from the consent screen before anyone installs.',
      )
      .optional(),
  })
  .strict();

const LISTING_FIELDS = [
  'longDescription',
  'screenshots',
  'website',
  'supportUrl',
  'privacyUrl',
] as const;

const procedureDeclaration = z
  .object({
    input: jsonSchema.describe(
      'The JSON Schema for the argument your handler receives. The host validates against it before calling.',
    ),
    output: jsonSchema.describe(
      'The JSON Schema for what your handler returns.',
    ),
    cache: z
      .enum(['1m', '5m', '1h'])
      .describe(
        'How long an identical call may be served from cache instead of reaching your server.',
      )
      .optional(),
    kind: z
      .enum(['read', 'write'])
      .describe('Whether this procedure only reads or also changes something.')
      .optional(),
  })
  .strict();

const manifestObject = z
  .object({
    $schema: z
      .string()
      .describe(
        'The URL of this JSON Schema. Editors read it for completion and inline validation.',
      )
      .optional(),
    id: z
      .string()
      .regex(SLUG)
      .describe(
        'The identifier for this extension, unique across the Tap Store and fixed after the first publish.',
      ),
    name: z
      .string()
      .min(2)
      .max(40)
      .describe(
        'The name owners see in the Tap Store and on every surface this extension renders.',
      ),
    description: z
      .string()
      .min(10)
      .max(200)
      .describe(
        'The one line owners read on the Tap Store card and on the install screen.',
      ),
    icon: z
      .string()
      .min(1)
      .max(200)
      .describe(
        'The icon file carried in the bundle, as a path relative to the manifest. Square png or svg, at most 512 KB.',
      ),
    category: z
      .enum(CATEGORIES, {
        error:
          'Choose a category from the Tap Store list (see the Categories reference).',
      })
      .describe('The Tap Store section owners browse and filter by.'),
    sdk: z
      .string()
      .min(1)
      .max(60)
      .describe(
        'The SDK range this build targets, such as "^2.0.0". The host serves one major at a time and rejects a range that excludes it.',
      ),
    visibility: z
      .enum(['public', 'unlisted', 'private'])
      .describe(
        'Who can find and install this extension. "public" lists it in the Tap Store and needs all five listing fields; "unlisted" installs by link; "private" installs only in your own workspace.',
      ),
    installScope: z
      .enum(['project', 'organization'])
      .describe(
        'Whether one install belongs to a single project or to a whole organization. An organization install may contribute pages and tabs, which open in whichever project the person is in; it cannot contribute widgets or series.',
      ),
    scopes: z
      .array(scopeEntry)
      .min(1)
      .max(SCOPE_KEYS.length)
      .describe(
        'The permissions an owner grants at install. Declare only what your contributions use. `purchases:read` and `purchases:link` require a project install. `purchases:link` requires a justification.',
      ),
    contributes: z
      .object({
        pages: z
          .array(pageContribution)
          .max(20)
          .describe(
            "Pages of this extension's own, each on its own route under the project. `nav: true` also puts one in the project navigation.",
          )
          .optional(),
        tabs: z
          .array(tabContribution)
          .max(20)
          .describe("Tabs beside the host's own on a named host page.")
          .optional(),
        widgets: z
          .array(widgetContribution)
          .max(20)
          .describe('Cards drawn into a named slot on a host page.')
          .optional(),
        series: z
          .array(seriesContribution)
          .max(20)
          .describe(
            'Lines drawn onto a host chart from a metric the connector writes. The host draws the line on the chart this names and puts the vendor in the chart legend; a stale metric is drawn dashed with the time of its last sync.',
          )
          .optional(),
        banners: z
          .array(bannerContribution)
          .max(20)
          .describe(
            'Banners raised on a host page by a webhook declared with as: "banner". The host draws one at the top of that page, carrying the `why` sentence from the delivery, until the owner dismisses it.',
          )
          .optional(),
        rowActions: z
          .array(rowActionContribution)
          .max(20)
          .describe('Actions offered on a row of a host table.')
          .optional(),
        markers: z
          .array(markerContribution)
          .max(20)
          .describe(
            'Markers drawn on a host chart by a webhook declared with as: "event". Needs the `ui:render` and `alerts:write` scopes. The host draws the glyph on the chart time axis at the moment the delivery arrived, with the vendor named on hover.',
          )
          .optional(),
        settings: settingsContribution
          .describe('The settings panel owners open for this install.')
          .optional(),
        storage: z
          .record(z.string().regex(SNAKE_CASE), storageCollection)
          .describe(
            'The hosted storage collections this extension reads and writes. At most 10, and the name "settings" is reserved. Needs the `storage:write` scope.',
          )
          .optional(),
        connector: connectorContribution
          .describe(
            'How this extension authenticates against an outside service, how often it syncs, and the metrics it writes.',
          )
          .optional(),
        webhooks: z
          .array(webhookContribution)
          .max(20)
          .describe(
            "The events this extension's server posts to Tappify, and what each one becomes. An `alert` or a `banner` needs the `alerts:write` scope.",
          )
          .optional(),
        ai: aiContribution
          .describe(
            'What this extension offers the assistant: tools, mentions, actions, knowledge, skills, prompts and context providers.',
          )
          .optional(),
        work: workContribution
          .describe(
            'The work destination this extension creates issues, pages or messages in. Needs `review.threads:read` and `work:create`; active comment or status sync also needs `work:sync`.',
          )
          .optional(),
        ads: adsContribution
          .describe(
            'The ad network this extension brings into the Ads section: sign-in, sync and what it reports. Needs the `ads:sync` scope; declared changes also need `ads:manage`.',
          )
          .optional(),
        keywordData: keywordDataContribution
          .describe(
            'The keyword data this extension supplies to Keywords, shown with this extension named as the source. Needs the `keywords:write` scope.',
          )
          .optional(),
        crashes: crashesContribution
          .describe(
            'The crash reporter this extension reads crash groups from, written into the project. Needs the `crashes:write` scope.',
          )
          .optional(),
        chat: chatContribution
          .describe(
            'The chat tool this extension posts project notifications to: how owners sign in and where they choose the channel. Needs the `notifications:deliver` scope.',
          )
          .optional(),
        codeStorage: codeStorageContribution
          .describe(
            'The code storage provider this extension connects: where repositories live, which operations your server answers and which repository events it posts. Needs the `code:read` scope, `code:write` for writes and `code:events` for events.',
          )
          .optional(),
        bot: botContribution
          .describe(
            "Someone people can tag in feedback. Only Tappify's own extensions can add one. Needs the `review.threads:read` scope.",
          )
          .optional(),
      })
      .strict()
      .describe(
        'What this extension adds to the host. At most 20 UI contributions in total, and a page, tab, widget, row action, marker or settings panel needs the `ui:render` scope.',
      ),
    server: z
      .object({
        baseUrl: httpsUrl.describe(
          'Where the host calls your server. `<baseUrl>/tappify/health` answers 200 within three seconds at publish.',
        ),
        sandboxBaseUrl: httpsUrl
          .describe(
            'Where dev installs and sandbox projects call instead. Defaults to `baseUrl`.',
          )
          .optional(),
        procedures: z
          .record(
            z
              .string()
              .regex(
                PROCEDURE_NAME,
                'Procedure names are identifiers such as "getSummary" or "get-summary": letters, digits, _ and -, starting with a letter, at most 60 characters. They become URL segments and generated type names.',
              ),
            procedureDeclaration,
          )
          .describe(
            'The procedures the host may call on your server, by name, each with its input and output schema. At most 30.',
          )
          .optional(),
        events: z
          .array(
            z.enum(EVENTS, {
              error: issue =>
                `"${String(issue.input)}" is not a Tappify event. Subscribe to a name from the event catalogue.`,
            }),
          )
          .describe(
            'The Tappify events your server subscribes to. Each is delivered to `POST /tappify/events` as it happens, with the same body every host-to-vendor call carries.',
          )
          .optional(),
        connect: z
          .object({
            method: z
              .literal('redirect')
              .describe(
                'Tappify sends the owner to your server, which runs the provider’s own sign-in or app install and returns the owner to Tappify.',
              ),
            installPath: z
              .string()
              .regex(
                /^\/\S*$/,
                'installPath is a path on your server starting with "/", such as "/connect".',
              )
              .max(200)
              .describe(
                'The path under `server.baseUrl` where Tappify sends an owner to connect an account.',
              ),
          })
          .strict()
          .describe(
            'The account an owner connects on your server, for a provider whose credentials your server keeps. Install sends the owner to `installPath` with `?token=`, and the extension is installed only once `POST /tappify/connection` names the connected account.',
          )
          .optional(),
      })
      .strict()
      .describe(
        'Your own server: where the host calls it, and what it answers. Required once you declare a connector, a webhook, an assistant contribution, a work destination, an ad network, keyword data, a crash reporter, code storage, a chat tool or a procedure.',
      )
      .optional(),
    telemetry: z
      .array(
        z
          .string()
          .regex(
            SNAKE_CASE,
            'Telemetry names are snake_case, such as "funnel_viewed".',
          )
          .max(60),
      )
      .max(20)
      .describe(
        'The telemetry names this extension may report. `tap.telemetry.event` rejects a name that is not declared here.',
      )
      .optional(),
    listing: listing
      .describe(
        'What owners read on your Tap Store listing page. A public extension needs all five fields.',
      )
      .optional(),
    pricing: z
      .never()
      .describe(
        'Reserved. Tappify sets pricing outside the manifest, so a manifest that carries this field fails validation.',
      )
      .optional(),
    score: z
      .never()
      .describe(
        'Reserved. Tappify computes the quality score, so a manifest that carries this field fails validation.',
      )
      .optional(),
  })
  .strict();

export function sdkMajors(range: string): number[] {
  const majors = new Set<number>();
  for (const alternative of range.split('||')) {
    for (const token of alternative.trim().split(/\s+/)) {
      if (token.startsWith('<')) continue;
      const match = /^(?:\^|~|>=|>|=)?\s*(\d+)/.exec(token);
      if (match) majors.add(Number(match[1]));
    }
  }
  return [...majors].sort((left, right) => left - right);
}

function uiCount(contributes: ExtensionManifest['contributes']): number {
  return (
    (contributes.pages?.length ?? 0) +
    (contributes.tabs?.length ?? 0) +
    (contributes.widgets?.length ?? 0) +
    (contributes.series?.length ?? 0) +
    (contributes.banners?.length ?? 0) +
    (contributes.rowActions?.length ?? 0) +
    (contributes.markers?.length ?? 0) +
    (contributes.settings ? 1 : 0)
  );
}

function hasRenderedSurface(
  contributes: ExtensionManifest['contributes'],
): boolean {
  return (
    (contributes.pages?.length ?? 0) > 0 ||
    (contributes.tabs?.length ?? 0) > 0 ||
    (contributes.widgets?.length ?? 0) > 0 ||
    (contributes.rowActions?.length ?? 0) > 0 ||
    (contributes.markers?.length ?? 0) > 0 ||
    contributes.settings !== undefined ||
    (contributes.ads?.acquisition.detailPanels?.length ?? 0) > 0 ||
    contributes.ads?.acquisition.createPanel !== undefined
  );
}

export const manifestSchema = manifestObject.superRefine((manifest, ctx) => {
  const granted = new Set<string>(manifest.scopes.map(scope => scope.key));
  const contributes = manifest.contributes;

  const requireScope = (
    key: string,
    path: (string | number)[],
    because: string,
  ): void => {
    if (granted.has(key)) return;
    ctx.addIssue({
      code: 'custom',
      path,
      message: `Add the ${key} scope: ${because}`,
    });
  };

  for (const [index, widget] of (contributes.widgets ?? []).entries()) {
    const slots = slotsForPage(widget.page);
    if (!slots.includes(widget.slot)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'widgets', index, 'slot'],
        message: `Slot "${widget.slot}" is not on the ${widget.page} page. Pick one of: ${slots.join(', ')}.`,
      });
    }
  }

  if (hasRenderedSurface(contributes)) {
    requireScope(
      'ui:render',
      ['scopes'],
      'this extension renders UI in the host.',
    );
  }

  if (uiCount(contributes) > 20) {
    ctx.addIssue({
      code: 'custom',
      path: ['contributes'],
      message:
        'An extension declares at most 20 UI contributions. Remove some, or split the extension in two.',
    });
  }

  if (contributes.storage) {
    requireScope(
      'storage:write',
      ['scopes'],
      'this extension declares hosted storage collections.',
    );
    if (Object.keys(contributes.storage).length > 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'storage'],
        message: 'An extension declares at most 10 storage collections.',
      });
    }
    if ('settings' in contributes.storage) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'storage', 'settings'],
        message:
          'The collection name "settings" is reserved for the settings contribution. Rename this collection.',
      });
    }
  }

  if (contributes.connector?.metrics?.length) {
    requireScope(
      'metrics:write',
      ['scopes'],
      'the connector writes metrics into the metrics store.',
    );
  }

  const standardOwners = new Map<string, string>();
  for (const [index, metric] of (
    contributes.connector?.metrics ?? []
  ).entries()) {
    const path = ['contributes', 'connector', 'metrics', index];
    if (isStandardMetricKey(metric.standard)) {
      if (metric.private) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'private'],
          message:
            'A metric that reports a standard key is read by Tappify features and cannot be private.',
        });
      }
      const expected = STANDARD_METRICS[metric.standard];
      if (metric.unit !== expected.unit) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'unit'],
          message: `Metric "${metric.key}" reports ${metric.standard} as "${metric.unit}", but that standard metric is "${expected.unit}". Change the unit or remove "standard".`,
        });
      }
      if (metric.kind !== expected.kind) {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'kind'],
          message: `Metric "${metric.key}" reports ${metric.standard} as a ${metric.kind}, but that standard metric is a ${expected.kind}. Change the kind or remove "standard".`,
        });
      }
      const first = standardOwners.get(metric.standard);
      if (first === undefined) {
        standardOwners.set(metric.standard, metric.key);
      } else {
        ctx.addIssue({
          code: 'custom',
          path: [...path, 'standard'],
          message: `Metrics "${first}" and "${metric.key}" both report ${metric.standard}. Only one metric in an extension can report a standard metric.`,
        });
      }
    }
    const backfill = metric.backfillDays ?? 30;
    if (metric.restateDays !== undefined && metric.restateDays > backfill) {
      ctx.addIssue({
        code: 'custom',
        path: [...path, 'restateDays'],
        message: `Metric "${metric.key}" restates ${metric.restateDays} days but only backfills ${backfill}. Lower restateDays or raise backfillDays.`,
      });
    }
  }

  const webhookEventsAs = (as: 'alert' | 'banner' | 'event'): Set<string> =>
    new Set(
      (contributes.webhooks ?? [])
        .filter(webhook => webhook.as === as)
        .map(webhook => webhook.event),
    );

  const bannerEvents = webhookEventsAs('banner');
  const markerEvents = webhookEventsAs('event');

  if (
    (contributes.webhooks ?? []).some(
      webhook => webhook.as === 'alert' || webhook.as === 'banner',
    )
  ) {
    requireScope(
      'alerts:write',
      ['scopes'],
      'a declared webhook becomes an alert or a banner.',
    );
  }

  for (const [index, banner] of (contributes.banners ?? []).entries()) {
    if (!bannerEvents.has(banner.event)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'banners', index, 'event'],
        message: `Event "${banner.event}" is not declared under webhooks. Declare it with as: "banner".`,
      });
    }
  }

  for (const [index, marker] of (contributes.markers ?? []).entries()) {
    if (!markerEvents.has(marker.event)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'markers', index, 'event'],
        message: `Event "${marker.event}" is not declared under webhooks. Declare it with as: "event".`,
      });
    }
  }

  if ((contributes.markers?.length ?? 0) > 0) {
    requireScope('ui:render', ['scopes'], 'markers draw on a host chart.');
    requireScope(
      'alerts:write',
      ['scopes'],
      'markers come from declared webhooks.',
    );
  }

  const metricKeys = new Set(
    (contributes.connector?.metrics ?? []).map(metric => metric.key),
  );

  for (const [index, series] of (contributes.series ?? []).entries()) {
    if (!metricKeys.has(series.metric)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'series', index, 'metric'],
        message: `Metric "${series.metric}" is not declared by the connector. Add it under contributes.connector.metrics.`,
      });
    }
  }

  const ai = contributes.ai;
  if (ai?.tools?.length || ai?.mentions?.length) {
    requireScope('ai:tools', ['scopes'], 'the assistant calls declared tools.');
  }
  if (ai?.actions?.length) {
    requireScope(
      'ai:actions',
      ['scopes'],
      'declared actions run behind approval.',
    );
    for (const [index, action] of ai.actions.entries()) {
      if (!granted.has(action.scope)) {
        ctx.addIssue({
          code: 'custom',
          path: ['contributes', 'ai', 'actions', index, 'scope'],
          message: `Add the ${action.scope} scope: the action "${action.id}" declares it.`,
        });
      }
    }
  }
  if (ai?.skills?.length || ai?.prompts?.length || ai?.context?.length) {
    requireScope(
      'ai:skills',
      ['scopes'],
      'skills, prompts and context providers shape the assistant.',
    );
  }

  if (ai?.generations?.length && !granted.has('ai:generate')) {
    ctx.addIssue({
      code: 'custom',
      path: ['scopes'],
      message:
        'Add the "ai:generate" scope: generations spend the project’s AI credits.',
    });
  }
  const generationIds = new Set<string>();
  for (const [index, generation] of (ai?.generations ?? []).entries()) {
    if (generationIds.has(generation.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'ai', 'generations', index, 'id'],
        message: `Generation ids are unique: "${generation.id}" appears twice.`,
      });
    }
    generationIds.add(generation.id);
  }

  const toolIds = new Set((ai?.tools ?? []).map(tool => tool.id));
  for (const [index, prompt] of (ai?.prompts ?? []).entries()) {
    for (const [afterIndex, toolId] of (prompt.after ?? []).entries()) {
      if (!toolIds.has(toolId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['contributes', 'ai', 'prompts', index, 'after', afterIndex],
          message: `Tool "${toolId}" is not declared by this extension. Use one of your own tool ids.`,
        });
      }
    }
  }

  if (contributes.work) {
    const work = contributes.work;
    const legacy = isLegacyWork(work);
    if (!legacy || !granted.has('reviews:read')) {
      requireScope(
        'review.threads:read',
        ['scopes'],
        'the work destination reads Review threads.',
      );
    }
    requireScope(
      'work:create',
      ['scopes'],
      'the work destination creates items.',
    );
    const comments: WorkDirection =
      typeof work.comments === 'string'
        ? work.comments
        : work.comments.direction;
    const status: WorkDirection = work.status
      ? 'direction' in work.status
        ? work.status.direction
        : 'from_provider'
      : 'none';
    if (comments !== 'none' || status !== 'none') {
      requireScope(
        'work:sync',
        ['scopes'],
        'the work destination syncs comments or status.',
      );
    }
    if (work.identity === 'user') {
      ctx.addIssue({
        code: 'custom',
        path: ['contributes', 'work', 'identity'],
        message:
          'Per-user work identity is not supported. Set identity to "install".',
      });
    }
  }

  if (contributes.ads) {
    requireScope(
      'ads:sync',
      ['scopes'],
      'this extension brings ads data into Tappify.',
    );
    const levels = contributes.ads.acquisition.levels;
    if (levels.some(entry => (entry.changes?.length ?? 0) > 0)) {
      requireScope(
        'ads:manage',
        ['scopes'],
        'a declared level can be changed from Tappify.',
      );
    }
    for (const [index, entry] of levels.entries()) {
      const allowed = ADS_LEVEL_CHANGES[entry.level];
      for (const change of entry.changes ?? []) {
        if (allowed.includes(change)) continue;
        const name = entry.level.replace('_', ' ');
        const article = name.startsWith('a') ? 'An' : 'A';
        ctx.addIssue({
          code: 'custom',
          path: [
            'contributes',
            'ads',
            'acquisition',
            'levels',
            index,
            'changes',
          ],
          message: `${article} ${name} cannot change ${change}. It can change: ${allowed.join(', ')}.`,
        });
      }
    }
  }

  if (contributes.keywordData) {
    requireScope(
      'keywords:write',
      ['scopes'],
      'this extension supplies keyword data to Tappify.',
    );
  }

  if (contributes.crashes) {
    requireScope(
      'crashes:write',
      ['scopes'],
      'the extension writes crash groups into the project.',
    );
  }

  if (contributes.codeStorage) {
    const codeStorage = contributes.codeStorage;
    requireScope(
      'code:read',
      ['scopes'],
      'the extension answers repository reads for Tappify.',
    );
    if (
      codeStorage.supports.some(operation =>
        CODE_STORAGE_WRITE_OPERATIONS.includes(operation),
      )
    ) {
      requireScope(
        'code:write',
        ['scopes'],
        'supports lists operations that change repositories.',
      );
    }
    if (codeStorage.events.length > 0) {
      requireScope(
        'code:events',
        ['scopes'],
        'the extension posts repository events to Tappify.',
      );
    }
    if (manifest.server?.baseUrl && !manifest.server.connect) {
      ctx.addIssue({
        code: 'custom',
        path: ['server', 'connect'],
        message:
          'Code storage needs an account to read. Set server.connect to the path where an owner connects one.',
      });
    }
  }

  if (contributes.bot) {
    requireScope(
      'review.threads:read',
      ['scopes'],
      'the bot reads the feedback thread it is tagged in.',
    );
  }

  if (contributes.chat) {
    requireScope(
      'notifications:deliver',
      ['scopes'],
      'the extension posts project notifications into a chat channel.',
    );
    if (manifest.installScope === 'organization') {
      ctx.addIssue({
        code: 'custom',
        path: ['installScope'],
        message:
          'A chat extension installs on a project, because a channel receives one project\'s notifications. Set installScope to "project".',
      });
    }
  }

  const needsServer =
    contributes.ads !== undefined ||
    contributes.keywordData !== undefined ||
    contributes.crashes !== undefined ||
    contributes.codeStorage !== undefined ||
    contributes.chat !== undefined ||
    contributes.connector !== undefined ||
    (contributes.webhooks?.length ?? 0) > 0 ||
    (ai !== undefined &&
      (ai.generations === undefined ||
        Object.entries(ai).some(
          ([key, value]) => key !== 'generations' && value !== undefined,
        ))) ||
    contributes.work !== undefined ||
    manifest.server?.procedures !== undefined;

  if (needsServer && !manifest.server?.baseUrl) {
    ctx.addIssue({
      code: 'custom',
      path: ['server', 'baseUrl'],
      message:
        'Set server.baseUrl: connectors, webhooks, assistant contributions, keyword data, crash reporters, code storage, chat tools, work destinations, ad networks and procedures all call your server.',
    });
  }

  const procedures = manifest.server?.procedures ?? {};
  if (Object.keys(procedures).length > 30) {
    ctx.addIssue({
      code: 'custom',
      path: ['server', 'procedures'],
      message: 'An extension declares at most 30 procedures.',
    });
  }

  for (const scope of manifest.scopes) {
    const definition = findScope(scope.key);
    if (definition?.requiresJustification && !scope.justification) {
      ctx.addIssue({
        code: 'custom',
        path: ['scopes'],
        message: `${scope.key} needs a justification of 20 to 500 characters that tells the owner why you ask for it.`,
      });
    }
  }

  if (manifest.visibility === 'public') {
    const missing = LISTING_FIELDS.filter(
      field => manifest.listing?.[field] === undefined,
    );
    if (missing.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['listing'],
        message: `A public extension needs a complete listing: add ${missing.join(', ')}. Set them with \`tappify extension set listing.<field> <value>\`, or keep visibility "unlisted" or "private" until the listing is ready.`,
      });
    }
  }

  if (manifest.installScope === 'organization') {
    if (granted.has('purchases:read') || granted.has('purchases:link')) {
      ctx.addIssue({
        code: 'custom',
        path: ['installScope'],
        message: 'Purchase scopes require a project install.',
      });
    }

    const forbidden = (['widgets', 'series'] as const).filter(
      key => (contributes[key]?.length ?? 0) > 0,
    );
    if (forbidden.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['installScope'],
        message: `Organization-scoped extensions cannot contribute widgets or series, because those are placed on one project. Remove ${forbidden.join(', ')}, or set installScope to "project".`,
      });
    }
  }

  if (
    !sdkMajors(manifest.sdk).some(major => SERVED_SDK_MAJORS.includes(major))
  ) {
    ctx.addIssue({
      code: 'custom',
      path: ['sdk'],
      message: `The host serves SDK major ${SERVED_SDK_MAJORS.join(', ')}. Set sdk to a range that includes it, such as "^2.0.0".`,
    });
  }
});

export function manifestJsonSchema(): Record<string, unknown> {
  const { $schema, ...generated } = z.toJSONSchema(manifestObject, {
    target: 'draft-2020-12',
  });
  return {
    $schema,
    $id: 'https://schema.tappify.ai/extension/v2.json',
    title: 'Tappify extension manifest',
    description:
      'The tappify.extension.json file at the root of an extension repository.',
    ...generated,
  };
}

/**
 * A record whose key schema rejects reports only "Invalid key in record", so the
 * key schema's own message is lifted out of the nested issue.
 */
function issueMessage(issue: z.core.$ZodIssue): string {
  if (issue.code !== 'invalid_key') return issue.message;
  return issue.issues[0]?.message ?? issue.message;
}

export function validateManifest(value: unknown): ManifestValidation {
  const result = manifestSchema.safeParse(value);
  if (result.success) {
    return { ok: true, manifest: result.data };
  }

  const issues: ManifestIssue[] = result.error.issues.map(issue => ({
    path: issue.path.length > 0 ? issue.path.join('.') : '(root)',
    message: issueMessage(issue),
  }));

  return { ok: false, issues };
}

function isLegacyWork(
  work: NonNullable<ExtensionManifest['contributes']['work']>,
): boolean {
  return !('auth' in work);
}

export function connectorVendorAuth(
  manifest: ExtensionManifest,
): { provider: string; scopes: string[] } | null {
  const auth = manifest.contributes.connector?.auth;

  return auth?.method === 'oauth' && auth.provider && auth.scopes && !auth.oauth
    ? { provider: auth.provider, scopes: auth.scopes }
    : null;
}

/** Migration warnings are separate from validation during SDK v2 compatibility. */
export function workManifestWarnings(
  manifest: ExtensionManifest,
): ManifestIssue[] {
  const work = manifest.contributes.work;
  if (!work) return [];

  const warnings: ManifestIssue[] = [];
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Migration diagnostics must inspect legacy fields.
  if (work.container) {
    warnings.push({
      path: 'contributes.work.container',
      message:
        'Static work containers are deprecated. Resolve containers dynamically with describe_container.',
    });
  }
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- Migration diagnostics must inspect legacy fields.
  if (work.fields) {
    warnings.push({
      path: 'contributes.work.fields',
      message:
        'Static work fields are deprecated. Resolve fields dynamically with describe_container.',
    });
  }
  if (typeof work.comments === 'string') {
    warnings.push({
      path: 'contributes.work.comments',
      message:
        'String work comments are deprecated. Declare direction, supportsEdits: false and supportsDeletes: false.',
    });
  }
  if (work.status?.map) {
    warnings.push({
      path: 'contributes.work.status.map',
      message:
        'Static work status maps are deprecated. Resolve statuses dynamically with describe_container.',
    });
  }
  if (
    isLegacyWork(work) &&
    manifest.scopes.some(scope => scope.key === 'reviews:read') &&
    !manifest.scopes.some(scope => scope.key === 'review.threads:read')
  ) {
    warnings.push({
      path: 'scopes',
      message:
        'Using reviews:read for work is deprecated. Add review.threads:read for Review threads; reviews:read grants store-review access.',
    });
  }
  return warnings;
}
