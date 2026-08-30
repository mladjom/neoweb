'use client';

import {
  useEffect,
  useRef,
  useState,
  useTransition,
} from 'react';

import { useTranslations } from 'next-intl';

import {
  searchRelationItems,
  type NonMediaRelationEntityType,
} from '@/lib/relations/search-action';

import { createRelationItem } from '@/lib/relations/create-action';

import type { RelationItem } from '@/lib/db/types';

type AdminRelationPickerProps = {
  name: string;
  type: NonMediaRelationEntityType;
  label: string;
  initialSelected: RelationItem[];
  emptyMessage: string;
  // Only pass true for types createRelationItem actually supports
  // (category/tag) — the server action rejects anything else anyway,
  // but this keeps the "create new" affordance from appearing on
  // pickers where it can't work.
  creatable?: boolean;
};

export default function AdminRelationPicker({
  name,
  type,
  label,
  initialSelected,
  emptyMessage,
  creatable = false,
}: AdminRelationPickerProps) {
  const t = useTranslations(
    'admin.common.relationPicker',
  );

  const [expanded, setExpanded] =
    useState(false);

  const [selected, setSelected] = useState<
    Map<string, RelationItem>
  >(
    () =>
      new Map(
        initialSelected.map((item) => [
          item.id,
          item,
        ]),
      ),
  );

  const [query, setQuery] = useState('');
  const [results, setResults] =
    useState<RelationItem[]>([]);

  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] =
    useState(false);

  const [isPending, startTransition] =
    useTransition();

  const [isCreating, setIsCreating] =
    useState(false);

  const [createError, setCreateError] =
    useState<string | null>(null);

  const debounceRef = useRef<
    ReturnType<typeof setTimeout> | undefined
  >(undefined);

  function runSearch(
    nextOffset: number,
    append: boolean,
  ) {
    startTransition(async () => {
      const result =
        await searchRelationItems({
          type,
          query,
          excludeIds: [
            ...selected.keys(),
          ],
          offset: nextOffset,
        });

      setResults((prev) =>
        append
          ? [...prev, ...result.items]
          : result.items,
      );

      setHasMore(result.hasMore);
      setOffset(nextOffset);
    });
  }

  useEffect(() => {
    if (!expanded) {
      return;
    }

    clearTimeout(
      debounceRef.current,
    );

    debounceRef.current =
      setTimeout(
        () => runSearch(0, false),
        250,
      );

    return () =>
      clearTimeout(
        debounceRef.current,
      );

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, expanded]);

  function toggle(item: RelationItem) {
    setSelected((prev) => {
      const next = new Map(prev);

      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, item);
      }

      return next;
    });

    setResults((prev) =>
      prev.filter(
        (result) =>
          result.id !== item.id,
      ),
    );
  }

  async function handleCreate() {
    if (type !== 'category' && type !== 'tag') {
      return;
    }

    const name = query.trim();

    if (!name) {
      return;
    }

    setCreateError(null);
    setIsCreating(true);

    try {
      const result = await createRelationItem({
        type,
        name,
      });

      setSelected((prev) => {
        const next = new Map(prev);
        next.set(result.item.id, result.item);
        return next;
      });

      setResults((prev) =>
        prev.filter(
          (item) => item.id !== result.item.id,
        ),
      );

      setQuery('');
    } catch {
      setCreateError(t('createError'));
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <section className="admin-relation-picker">
      <h2>{label}</h2>

      {selected.size === 0 ? (
        <p className="admin-relation-picker__empty">
          {emptyMessage}
        </p>
      ) : (
        <div className="admin-relation-picker__chips">
          {[...selected.values()].map(
            (item) => (
              <span
                key={item.id}
                className="chip"
              >
                {item.label}

                <button
                  type="button"
                  onClick={() =>
                    toggle(item)
                  }
                  aria-label={t(
                    'remove',
                    {
                      label:
                        item.label,
                    },
                  )}
                >
                  ×
                </button>
              </span>
            ),
          )}
        </div>
      )}

      {[...selected.keys()].map(
        (id) => (
          <input
            key={id}
            type="hidden"
            name={name}
            value={id}
          />
        ),
      )}

      <button
        type="button"
        className="button button--secondary"
        onClick={() =>
          setExpanded(
            (value) => !value,
          )
        }
      >
        {expanded
          ? t('done')
          : t('manage')}
      </button>

      {expanded && (
        <div className="admin-relation-picker__panel">
          <input
            type="text"
            placeholder={t(
              creatable
                ? 'searchOrCreatePlaceholder'
                : 'searchPlaceholder',
            )}
            value={query}
            onChange={(event) =>
              setQuery(
                event.target.value,
              )
            }
          />

          {isPending && (
            <p>
              {t('searching')}
            </p>
          )}

          {!isPending &&
            results.length === 0 && (
              <p>
                {t('noResults', {
                  query,
                })}
              </p>
            )}

          {creatable &&
            !isPending &&
            query.trim() !== '' && (
              <div className="admin-relation-picker__create">
                <button
                  type="button"
                  className="button button--secondary"
                  disabled={isCreating}
                  onClick={handleCreate}
                >
                  {isCreating
                    ? t('creating')
                    : t('createNew', {
                        query: query.trim(),
                      })}
                </button>

                {createError && (
                  <p
                    className="field-error"
                    role="alert"
                  >
                    {createError}
                  </p>
                )}
              </div>
            )}

          <ul className="admin-relation-picker__results">
            {results.map(
              (item) => (
                <li key={item.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={selected.has(
                        item.id,
                      )}
                      onChange={() =>
                        toggle(item)
                      }
                    />

                    {item.label}

                    {item.sublabel && (
                      <span>
                        {' /'}
                        {item.sublabel}
                      </span>
                    )}
                  </label>
                </li>
              ),
            )}
          </ul>

          {hasMore && (
            <button
              type="button"
              onClick={() =>
                runSearch(
                  offset + 30,
                  true,
                )
              }
            >
              {t('loadMore')}
            </button>
          )}
        </div>
      )}
    </section>
  );
}