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
} from '@/lib/relations/search-action';

import type {
  MediaPickerItem,
} from '@/lib/db/types';

type AdminMediaPickerProps = {
  name: string;
  mode: 'single' | 'multi';
  label: string;
  initialSelected: MediaPickerItem[];
  emptyMessage: string;
};

export default function AdminMediaPicker({
  name,
  mode,
  label,
  initialSelected,
  emptyMessage,
}: AdminMediaPickerProps) {
  const t = useTranslations(
    'admin.common.relationPicker',
  );

  const [expanded, setExpanded] =
    useState(false);

  const [selected, setSelected] = useState<
    Map<string, MediaPickerItem>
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
    useState<MediaPickerItem[]>([]);

  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] =
    useState(false);

  const [isPending, startTransition] =
    useTransition();

  const [draggedId, setDraggedId] =
    useState<string | null>(null);

  const debounceRef = useRef<
    ReturnType<typeof setTimeout> | undefined
  >(undefined);

  function runSearch(
    nextOffset: number,
    append: boolean,
  ) {
    startTransition(async () => {
      try {
        const result =
          await searchRelationItems({
            type: 'media',
            query,
            excludeIds:
              mode === 'single'
                ? []
                : [
                    ...selected.keys(),
                  ],
            offset: nextOffset,
          });

        setResults((prev) =>
          append
            ? [
                ...prev,
                ...result.items,
              ]
            : result.items,
        );

        setHasMore(result.hasMore);
        setOffset(nextOffset);
      } catch (error) {
        console.error(
          'AdminMediaPicker search failed:',
          error,
        );
      }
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

  function toggle(
    item: MediaPickerItem,
  ) {
    if (mode === 'single') {
      setSelected((prev) =>
        prev.has(item.id)
          ? new Map()
          : new Map([
              [item.id, item],
            ]),
      );

      return;
    }

    setSelected((prev) => {
      const next = new Map(prev);

      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, item);
      }

      return next;
    });
  }

  function moveItem(
    id: string,
    direction: -1 | 1,
  ) {
    if (mode !== 'multi') {
      return;
    }

    setSelected((prev) => {
      const entries = [
        ...prev.entries(),
      ];

      const index =
        entries.findIndex(
          ([itemId]) =>
            itemId === id,
        );

      if (index === -1) {
        return prev;
      }

      const targetIndex =
        index + direction;

      if (
        targetIndex < 0 ||
        targetIndex >= entries.length
      ) {
        return prev;
      }

      const [moved] =
        entries.splice(index, 1);

      entries.splice(
        targetIndex,
        0,
        moved,
      );

      return new Map(entries);
    });
  }

  function moveItemTo(
    id: string,
    targetId: string,
  ) {
    if (mode !== 'multi') {
      return;
    }

    setSelected((prev) => {
      const entries = [
        ...prev.entries(),
      ];

      const fromIndex =
        entries.findIndex(
          ([itemId]) =>
            itemId === id,
        );

      const toIndex =
        entries.findIndex(
          ([itemId]) =>
            itemId === targetId,
        );

      if (
        fromIndex === -1 ||
        toIndex === -1 ||
        fromIndex === toIndex
      ) {
        return prev;
      }

      const [moved] =
        entries.splice(
          fromIndex,
          1,
        );

      entries.splice(
        toIndex,
        0,
        moved,
      );

      return new Map(entries);
    });
  }

  function handleDragStart(
    event: React.DragEvent,
    id: string,
  ) {
    if (mode !== 'multi') {
      return;
    }

    setDraggedId(id);

    event.dataTransfer.effectAllowed =
      'move';

    event.dataTransfer.setData(
      'text/plain',
      id,
    );
  }

  function handleDragEnd() {
    setDraggedId(null);
  }

  function handleDrop(
    event: React.DragEvent,
    targetId: string,
  ) {
    if (mode !== 'multi') {
      return;
    }

    event.preventDefault();

    const draggedItemId =
      event.dataTransfer.getData(
        'text/plain',
      );

    if (!draggedItemId) {
      return;
    }

    moveItemTo(
      draggedItemId,
      targetId,
    );

    setDraggedId(null);
  }

  const selectedItems = [
    ...selected.values(),
  ];

  return (
    <section className="admin-media-picker">
      <h2>{label}</h2>

      {selectedItems.length === 0 ? (
        <p className="admin-media-picker__empty">
          {emptyMessage}
        </p>
      ) : (
        <div className="admin-media-picker__selected">
          {selectedItems.map(
            (
              item,
              index,
            ) => {
              const isFirst =
                index === 0;

              const isLast =
                index ===
                selectedItems.length -
                  1;

              return (
                <div
                  key={item.id}
                  className={
                    draggedId ===
                    item.id
                      ? 'admin-media-picker__thumb is-dragging'
                      : 'admin-media-picker__thumb'
                  }
                  draggable={
                    mode === 'multi'
                  }
                  onDragStart={(
                    event,
                  ) =>
                    handleDragStart(
                      event,
                      item.id,
                    )
                  }
                  onDragEnd={
                    handleDragEnd
                  }
                  onDragOver={(
                    event,
                  ) => {
                    if (
                      mode ===
                      'multi'
                    ) {
                      event.preventDefault();
                    }
                  }}
                  onDrop={(
                    event,
                  ) =>
                    handleDrop(
                      event,
                      item.id,
                    )
                  }
                >
                  {item.thumbPath ? (
                    <img
                      src={`/media/${item.thumbPath}`}
                      alt=""
                    />
                  ) : (
                    <div className="admin-media-picker__placeholder" />
                  )}

                  {mode ===
                    'multi' && (
                    <span
                      className="admin-media-picker__drag-handle"
                      aria-hidden="true"
                    >
                      ⋮⋮
                    </span>
                  )}

                  {mode ===
                    'multi' && (
                    <div className="admin-media-picker__reorder">
                      <button
                        type="button"
                        onClick={() =>
                          moveItem(
                            item.id,
                            -1,
                          )
                        }
                        disabled={
                          isFirst
                        }
                        aria-label={t('moveUp', { label: item.label })}
                      >
                        ↑
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          moveItem(
                            item.id,
                            1,
                          )
                        }
                        disabled={
                          isLast
                        }
                        aria-label={t('moveDown', { label: item.label })}
                      >
                        ↓
                      </button>
                    </div>
                  )}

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
                </div>
              );
            },
          )}
        </div>
      )}

      {mode === 'single' ? (
        <input
          type="hidden"
          name={name}
          value={
            selectedItems[0]
              ?.id ?? ''
          }
        />
      ) : (
        selectedItems.map((item) => (
          <input
            key={item.id}
            type="hidden"
            name={name}
            value={item.id}
          />
        ))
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
        <div className="admin-media-picker__panel">
          <input
            type="text"
            placeholder={t(
              'searchPlaceholder',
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

          <div className="admin-media-picker__grid">
            {results.map(
              (item) => {
                const isSelected =
                  selected.has(
                    item.id,
                  );

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={
                      isSelected
                        ? 'admin-media-picker__grid-item is-selected'
                        : 'admin-media-picker__grid-item'
                    }
                    onClick={() =>
                      toggle(item)
                    }
                  >
                    {item.thumbPath ? (
                      <img
                        src={`/media/${item.thumbPath}`}
                        alt=""
                      />
                    ) : (
                      <div className="admin-media-picker__placeholder" />
                    )}

                    <span>
                      {item.label}
                    </span>
                  </button>
                );
              },
            )}
          </div>

          {hasMore && (
            <button
              type="button"
              onClick={() =>
                runSearch(
                  offset + 24,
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