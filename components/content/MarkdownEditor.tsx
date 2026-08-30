'use client';

import * as React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

import {
  searchRelationItems,
} from '@/lib/relations/search-action';

import type {
  MediaPickerItem,
} from '@/lib/db/types';

type MarkdownEditorProps = {
  id: string;
  name: string;
  value?: string;
  rows?: number;
  label?: string;
  sourceLabel?: string;
  previewLabel?: string;
  emptyMessage?: string;

  mediaInsert?: boolean;
  mediaInsertLabel?: string;
  mediaSearchPlaceholder?: string;
  mediaSearchingLabel?: string;
  mediaNoResultsMessage?: string;
};

type EditorTab = 'source' | 'preview';

export default function MarkdownEditor({
  id,
  name,
  value = '',
  rows = 20,
  label = 'Markdown',
  sourceLabel = 'Source',
  previewLabel = 'Preview',
  emptyMessage = 'Nothing to preview.',
  mediaInsert = false,
  mediaInsertLabel = 'Insert media',
  mediaSearchPlaceholder = 'Search media…',
  mediaSearchingLabel = 'Searching…',
  mediaNoResultsMessage = 'No media found.',
}: MarkdownEditorProps) {
  const [content, setContent] =
    React.useState(value);

  const [tab, setTab] =
    React.useState<EditorTab>('source');

  const [mediaPickerOpen, setMediaPickerOpen] =
    React.useState(false);

  const [mediaQuery, setMediaQuery] =
    React.useState('');

  const [mediaResults, setMediaResults] =
    React.useState<MediaPickerItem[]>([]);

  const [mediaSearching, setMediaSearching] =
    React.useState(false);

  const textareaRef =
    React.useRef<HTMLTextAreaElement>(null);

  const selectionRef =
    React.useRef({
      start: 0,
      end: 0,
    });

  function rememberSelection() {
    const textarea =
      textareaRef.current;

    if (!textarea) {
      return;
    }

    selectionRef.current = {
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    };
  }

  function openMediaPicker() {
    rememberSelection();
    setMediaPickerOpen(true);
    void searchMedia('');
  }

  function closeMediaPicker() {
    setMediaPickerOpen(false);
    setMediaQuery('');
    setMediaResults([]);
  }

  async function searchMedia(
    query: string,
  ) {
    setMediaSearching(true);

    try {
      const result =
        await searchRelationItems({
          type: 'media',
          query,
          excludeIds: [],
          offset: 0,
        });

      setMediaResults(result.items);
    } catch (error) {
      console.error(
        'MarkdownEditor media search failed:',
        error,
      );

      setMediaResults([]);
    } finally {
      setMediaSearching(false);
    }
  }

  function insertMedia(
    item: MediaPickerItem,
  ) {
    const textarea =
      textareaRef.current;

    if (!textarea) {
      return;
    }

    const {
      start,
      end,
    } = selectionRef.current;

    const markdown =
      `![${item.altText}](/media/${item.fullPath})`;

    const nextContent =
      content.slice(0, start) +
      markdown +
      content.slice(end);

    const nextCursor =
      start + markdown.length;

    setContent(nextContent);
    closeMediaPicker();

    requestAnimationFrame(() => {
      const nextTextarea =
        textareaRef.current;

      if (!nextTextarea) {
        return;
      }

      nextTextarea.focus();

      nextTextarea.setSelectionRange(
        nextCursor,
        nextCursor,
      );
    });
  }

  return (
    <div className="markdown-editor">
      <div className="markdown-editor__label">
        <label htmlFor={id}>
          {label}
        </label>
      </div>

      <div
        className="markdown-editor__tabs"
        role="tablist"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'source'}
          className={
            tab === 'source'
              ? 'markdown-editor__tab is-active'
              : 'markdown-editor__tab'
          }
          onClick={() => setTab('source')}
        >
          {sourceLabel}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === 'preview'}
          className={
            tab === 'preview'
              ? 'markdown-editor__tab is-active'
              : 'markdown-editor__tab'
          }
          onClick={() => setTab('preview')}
        >
          {previewLabel}
        </button>
      </div>

      <div
        className="markdown-editor__pane"
        hidden={tab !== 'source'}
      >
        {mediaInsert && (
          <div className="markdown-editor__toolbar">
            <button
              type="button"
              className="button button--secondary"
              onClick={openMediaPicker}
            >
              {mediaInsertLabel}
            </button>
          </div>
        )}

        {mediaInsert &&
          mediaPickerOpen && (
            <div className="markdown-editor__media-picker">
              <input
                type="text"
                value={mediaQuery}
                placeholder={
                  mediaSearchPlaceholder
                }
                onChange={(event) => {
                  const query =
                    event.target.value;

                  setMediaQuery(query);
                  void searchMedia(query);
                }}
              />

              {mediaSearching && (
                <p>
                  {mediaSearchingLabel}
                </p>
              )}

              {!mediaSearching &&
                mediaQuery.trim() &&
                mediaResults.length === 0 && (
                  <p>
                    {mediaNoResultsMessage}
                  </p>
                )}

              {mediaResults.length > 0 && (
                <div className="markdown-editor__media-results">
                  {mediaResults.map(
                    (item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="markdown-editor__media-item"
                        onClick={() =>
                          insertMedia(
                            item,
                          )
                        }
                      >
                        {item.thumbPath ? (
                          <img
                            src={`/media/${item.thumbPath}`}
                            alt=""
                          />
                        ) : (
                          <div className="markdown-editor__media-placeholder" />
                        )}

                        <span>
                          {item.label}
                        </span>
                      </button>
                    ),
                  )}
                </div>
              )}

              <button
                type="button"
                className="button button--secondary"
                onClick={
                  closeMediaPicker
                }
              >
                Done
              </button>
            </div>
          )}

        <textarea
          ref={textareaRef}
          id={id}
          name={name}
          rows={rows}
          value={content}
          onChange={(event) => {
            setContent(
              event.target.value,
            );

            selectionRef.current = {
              start:
                event.target
                  .selectionStart,
              end:
                event.target
                  .selectionEnd,
            };
          }}
          onSelect={
            rememberSelection
          }
          onClick={
            rememberSelection
          }
          onKeyUp={
            rememberSelection
          }
        />
      </div>

      <div
        className="markdown-editor__pane"
        hidden={tab !== 'preview'}
      >
        <div className="markdown-editor__preview-body">
          {content.trim() ? (
            <ReactMarkdown
              remarkPlugins={[
                remarkGfm,
              ]}
            >
              {content}
            </ReactMarkdown>
          ) : (
            <p className="markdown-editor__empty">
              {emptyMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
