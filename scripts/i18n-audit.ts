import fs from 'node:fs';
import path from 'node:path';

/*
 * ============================================================
 * neoweb i18n audit
 *
 * Scans app/, components/, lib/ for next-intl t() calls and
 * cross-checks them against messages/en.json.
 *
 * Reports:
 *   - Missing translations: used in code, absent from en.json
 *   - Unresolved dynamic keys: t(`prefix.${expr}.suffix`) where
 *     the possible values of `expr` couldn't be determined
 *   - Unused translations: present in en.json, never referenced
 *
 * Namespace detection deliberately tolerates getTranslations()
 * calls written across multiple lines with a trailing comma —
 * e.g.
 *
 *   const t = await getTranslations(
 *     'admin.articles',
 *   );
 *
 * which is this codebase's normal formatting convention. An
 * earlier version of this script required the closing quote to
 * be immediately followed by `)`, which silently failed to
 * detect the namespace on every multi-line call — causing every
 * t() call in that file to be misreported as a bare, unnamespaced
 * key instead of being resolved under the real namespace. Same
 * tolerance is applied to the t() call regexes themselves, since
 * t(\n  'key',\n) is just as common as t('key').
 * ============================================================
 */

type TranslationValue =
  | string
  | TranslationObject;

type TranslationObject = {
  [key: string]: TranslationValue;
};

type Usage = {
  key: string;
  file: string;
  line: number;
};

type NamespaceInfo = {
  namespace: string | null;
};

type DynamicUsage = {
  prefix: string;
  expression: string;
  suffix: string;
  file: string;
  line: number;
};

const ROOT = process.cwd();

const MESSAGES_FILE = path.join(
  ROOT,
  'messages',
  'en.json',
);

const SCAN_DIRS = [
  path.join(ROOT, 'app'),
  path.join(ROOT, 'components'),
  path.join(ROOT, 'lib'),
];

const EXTENSIONS = new Set([
  '.ts',
  '.tsx',
]);

const EXCLUDED_DIRS = new Set([
  'node_modules',
  '.next',
  '.git',
]);

function collectFiles(
  directory: string,
): string[] {
  if (!fs.existsSync(directory)) {
    return [];
  }

  const files: string[] = [];

  for (const entry of fs.readdirSync(
    directory,
    { withFileTypes: true },
  )) {
    if (
      entry.isDirectory() &&
      EXCLUDED_DIRS.has(entry.name)
    ) {
      continue;
    }

    const fullPath = path.join(
      directory,
      entry.name,
    );

    if (entry.isDirectory()) {
      files.push(
        ...collectFiles(fullPath),
      );
      continue;
    }

    if (
      EXTENSIONS.has(
        path.extname(entry.name),
      )
    ) {
      files.push(fullPath);
    }
  }

  return files;
}

function flattenTranslations(
  object: TranslationObject,
  prefix = '',
): Map<string, string> {
  const result = new Map<string, string>();

  for (const [
    key,
    value,
  ] of Object.entries(object)) {
    const fullKey = prefix
      ? `${prefix}.${key}`
      : key;

    if (typeof value === 'string') {
      result.set(fullKey, value);
      continue;
    }

    for (const [
      nestedKey,
      nestedValue,
    ] of flattenTranslations(
      value,
      fullKey,
    )) {
      result.set(
        nestedKey,
        nestedValue,
      );
    }
  }

  return result;
}

function getLineNumber(
  content: string,
  index: number,
): number {
  return (
    content.slice(0, index).split('\n')
      .length
  );
}

/*
 * Matches getTranslations('admin.articles') as well as
 *
 *   getTranslations(
 *     'admin.articles',
 *   )
 *
 * The `[\s\S]*?` between the opening paren and the quote, and
 * the `,?\s*\)` after the closing quote, are what tolerate
 * arbitrary whitespace/newlines and an optional trailing comma.
 * Kept non-greedy so it still resolves the FIRST getTranslations
 * call in a file, matching the previous behavior for files that
 * only call it once (the normal case).
 */
function getTranslationNamespace(
  content: string,
): NamespaceInfo {
  const regex =
    /getTranslations\s*\(\s*(['"`])([^'"`]+)\1\s*,?\s*\)/g;

  const namespaces: string[] = [];

  let match: RegExpExecArray | null;

  while (
    (match = regex.exec(content)) !== null
  ) {
    namespaces.push(match[2]);
  }

  return {
    namespace:
      namespaces.length > 0
        ? namespaces[0]
        : null,
  };
}

function resolveStaticKey(
  key: string,
  namespace: string | null,
): string {
  if (
    key.startsWith('admin.') ||
    key.startsWith('public.')
  ) {
    return key;
  }

  if (!namespace) {
    return key;
  }

  return `${namespace}.${key}`;
}

function findArrayValues(
  content: string,
  name: string,
): string[] {
  const regex = new RegExp(
    `(?:const|let|var)\\s+${name}\\s*(?::[^=]+)?=\\s*\\[([\\s\\S]*?)\\]`,
  );

  const match = content.match(regex);

  if (!match) {
    return [];
  }

  const values: string[] = [];

  const valueRegex =
    /['"]([^'"]+)['"]/g;

  let valueMatch: RegExpExecArray | null;

  while (
    (valueMatch =
      valueRegex.exec(match[1])) !== null
  ) {
    values.push(valueMatch[1]);
  }

  return values;
}

function findObjectPropertyValues(
  content: string,
  objectName: string,
  propertyName: string,
): string[] {
  const arrayCandidates = [
    `${objectName}${propertyName
      .charAt(0)
      .toUpperCase()}${propertyName.slice(1)}`,
    `${objectName}Statuses`,
    `${objectName}Status`,
  ];

  for (const candidate of arrayCandidates) {
    const values = findArrayValues(
      content,
      candidate,
    );

    if (values.length > 0) {
      return values;
    }
  }

  return [];
}

function getKnownValuesForExpression(
  content: string,
  expression: string,
): string[] {
  const trimmed = expression.trim();

  /*
   * Examples:
   *
   * article.status
   * project.status
   * note.status
   * category.status
   * tag.status
   */

  const propertyMatch =
    trimmed.match(
      /^([A-Za-z_$][\w$]*)\.([A-Za-z_$][\w$]*)$/,
    );

  if (propertyMatch) {
    const objectName =
      propertyMatch[1];

    const propertyName =
      propertyMatch[2];

    if (propertyName === 'status') {
      const candidates = [
        `${objectName}Statuses`,
        `${objectName}StatusValues`,
      ];

      for (const candidate of candidates) {
        const values = findArrayValues(
          content,
          candidate,
        );

        if (values.length > 0) {
          return values;
        }
      }

      /*
       * Common project source code uses:
       *
       * const projectStatuses: ProjectStatus[] = [...]
       */

      return findArrayValues(
        content,
        `${objectName}Statuses`,
      );
    }

    return findObjectPropertyValues(
      content,
      objectName,
      propertyName,
    );
  }

  /*
   * Handle simple expressions such as:
   *
   * t(`status.${status}`)
   *
   * If the file contains an obvious
   * <name>Statuses array, use it.
   */

  if (
    /^[A-Za-z_$][\w$]*$/.test(
      trimmed,
    )
  ) {
    const candidates = [
      `${trimmed}Values`,
      `${trimmed}s`,
      `${trimmed}Statuses`,
    ];

    for (const candidate of candidates) {
      const values = findArrayValues(
        content,
        candidate,
      );

      if (values.length > 0) {
        return values;
      }
    }
  }

  return [];
}

/*
 * Matches t(`prefix${expr}suffix`) allowing arbitrary whitespace
 * (including newlines) around the backtick-quoted template, so a
 * call like
 *
 *   t(
 *     `status.${status}`,
 *   )
 *
 * is still recognized as a dynamic usage rather than silently
 * skipped.
 */
function extractDynamicUsages(
  content: string,
  file: string,
  namespace: string | null,
): {
  resolved: Usage[];
  unresolved: DynamicUsage[];
} {
  const resolved: Usage[] = [];
  const unresolved: DynamicUsage[] = [];

  const regex =
    /\bt\(\s*`([^`]*?)\$\{([^}]+)\}([^`]*)`\s*,?\s*\)/g;

  let match: RegExpExecArray | null;

  while (
    (match = regex.exec(content)) !== null
  ) {
    const prefix = match[1];
    const expression = match[2];
    const suffix = match[3];

    const line = getLineNumber(
      content,
      match.index,
    );

    const values =
      getKnownValuesForExpression(
        content,
        expression,
      );

    if (values.length === 0) {
      unresolved.push({
        prefix,
        expression,
        suffix,
        file,
        line,
      });

      continue;
    }

    for (const value of values) {
      resolved.push({
        key: resolveStaticKey(
          `${prefix}${value}${suffix}`,
          namespace,
        ),
        file,
        line,
      });
    }
  }

  return {
    resolved,
    unresolved,
  };
}

/*
 * Matches t('key'), t("key"), t(`key`) — and, critically, the
 * same forms spread across multiple lines with a trailing comma:
 *
 *   emptyMessage={t(
 *     'form.noProjects',
 *   )}
 *
 * The previous version required the closing quote to be
 * immediately followed by `)`, so any multi-line call like the
 * one above was invisible to the audit entirely — not just
 * mis-namespaced, but never counted as a usage at all. That's
 * why some genuinely-used keys (form.noProjects, form.noNotes,
 * status.${status}, form.markdown.*) never appeared in either
 * the "missing" or "unused" lists in earlier runs: the script
 * simply never saw the call.
 */
function collectUsages(
  file: string,
): {
  usages: Usage[];
  unresolved: DynamicUsage[];
} {
  const content = fs.readFileSync(
    file,
    'utf8',
  );

  const relativeFile = path.relative(
    ROOT,
    file,
  );

  const {
    namespace,
  } =
    getTranslationNamespace(
      content,
    );

  const usages: Usage[] = [];

  const staticRegex =
    /\bt\(\s*(['"`])([^'"`]+)\1\s*,?\s*\)/g;

  let match: RegExpExecArray | null;

  while (
    (match = staticRegex.exec(content)) !== null
  ) {
    usages.push({
      key: resolveStaticKey(
        match[2],
        namespace,
      ),
      file: relativeFile,
      line: getLineNumber(
        content,
        match.index,
      ),
    });
  }

  const dynamic =
    extractDynamicUsages(
      content,
      relativeFile,
      namespace,
    );

  usages.push(...dynamic.resolved);

  return {
    usages,
    unresolved: dynamic.unresolved,
  };
}

function printHeader(
  title: string,
): void {
  console.log(`\n${title}`);
  console.log(
    '─'.repeat(title.length),
  );
}

function main(): void {
  if (!fs.existsSync(MESSAGES_FILE)) {
    console.error(
      `Missing translation file: ${MESSAGES_FILE}`,
    );

    process.exit(1);
  }

  const translations =
    JSON.parse(
      fs.readFileSync(
        MESSAGES_FILE,
        'utf8',
      ),
    ) as TranslationObject;

  const translationKeys =
    flattenTranslations(
      translations,
    );

  const files = SCAN_DIRS.flatMap(
    collectFiles,
  );

  const usages: Usage[] = [];
  const unresolved: DynamicUsage[] = [];

  for (const file of files) {
    const result =
      collectUsages(file);

    usages.push(...result.usages);
    unresolved.push(
      ...result.unresolved,
    );
  }

  const usageMap = new Map<
    string,
    Usage[]
  >();

  for (const usage of usages) {
    const existing =
      usageMap.get(usage.key) ?? [];

    existing.push(usage);

    usageMap.set(
      usage.key,
      existing,
    );
  }

  const missing = [
    ...usageMap.entries(),
  ]
    .filter(
      ([key]) =>
        !translationKeys.has(key),
    )
    .sort(([a], [b]) =>
      a.localeCompare(b),
    );

  const unused = [
    ...translationKeys.keys(),
  ]
    .filter(
      (key) =>
        !usageMap.has(key),
    )
    .sort((a, b) =>
      a.localeCompare(b),
    );

  console.log(
    '\nNEOWEB translation audit',
  );

  console.log(
    '────────────────────────────────────────',
  );

  printHeader(
    `Missing translations (${missing.length})`,
  );

  if (missing.length === 0) {
    console.log('✓ None');
  } else {
    for (const [
      key,
      keyUsages,
    ] of missing) {
      console.log(`\n⚠ ${key}`);

      for (const usage of keyUsages) {
        console.log(
          `  → ${usage.file}:${usage.line}`,
        );
      }
    }
  }

  printHeader(
    `Unresolved dynamic keys (${unresolved.length})`,
  );

  if (unresolved.length === 0) {
    console.log('✓ None');
  } else {
    for (const usage of unresolved) {
      const expression =
        `\${${usage.expression}}`;

      const key =
        `${usage.prefix}${expression}${usage.suffix}`;

      console.log(`\n? ${key}`);
      console.log(
        `  → ${usage.file}:${usage.line}`,
      );
    }
  }

  printHeader(
    `Unused translations (${unused.length})`,
  );

  if (unused.length === 0) {
    console.log('✓ None');
  } else {
    for (const key of unused) {
      console.log(
        `⚠ ${key} "${translationKeys.get(key)}"`,
      );
    }
  }

  console.log(
    '\n────────────────────────────────────────',
  );

  console.log(
    `Used keys:          ${usageMap.size}`,
  );

  console.log(
    `Translation keys:   ${translationKeys.size}`,
  );

  console.log(
    `Missing:            ${missing.length}`,
  );

  console.log(
    `Unresolved dynamic: ${unresolved.length}`,
  );

  console.log(
    `Unused:             ${unused.length}`,
  );

  console.log();
}

main();