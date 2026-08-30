'use client';

import { useState } from 'react';

import { slugify } from '@/lib/utils/slugify';
import AdminFieldError from '@/components/admin/AdminFieldError';
import { useAdminFormState } from './AdminForm';

type SlugFieldProps = {
  sourceId?: string;
  sourceName?: string;
  sourceLabel?: string;
  sourceValue?: string;

  slugId?: string;
  slugName?: string;
  slugLabel?: string;
  slugValue?: string;

  autoGenerate?: boolean;
  autoFocus?: boolean;
  placeholder?: string;

  sourceErrorMessages?: Record<string, string>;
  slugErrorMessages?: Record<string, string>;
};

export default function SlugField({
  sourceId = 'title',
  sourceName = 'title',
  sourceLabel = 'Title',
  sourceValue = '',

  slugId = 'slug',
  slugName = 'slug',
  slugLabel = 'Slug',
  slugValue = '',

  autoGenerate = true,
  autoFocus = true,
  placeholder,

  sourceErrorMessages,
  slugErrorMessages,
}: SlugFieldProps) {
  const [source, setSource] = useState(sourceValue);
  const [slug, setSlug] = useState(slugValue);

  const [slugEdited, setSlugEdited] = useState(
    slugValue.length > 0,
  );

  const state = useAdminFormState();

  const nameHasError = Boolean(state.errors[sourceName]);
  const slugHasError = Boolean(state.errors[slugName]);

  function handleSourceChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const value = event.target.value;

    setSource(value);

    if (autoGenerate && !slugEdited) {
      setSlug(slugify(value));
    }
  }

  function handleSlugChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const value = slugify(event.target.value);

    setSlug(value);
    setSlugEdited(value.length > 0);
  }

  return (
    <div className="form-row">
      <div className="form-field">
        <label htmlFor={sourceId}>
          {sourceLabel}
        </label>

        <input
          id={sourceId}
          name={sourceName}
          type="text"
          required
          autoFocus={autoFocus}
          value={source}
          onChange={handleSourceChange}
          className={
            nameHasError ? 'input--error' : undefined
          }
        />

        {sourceErrorMessages && (
          <AdminFieldError
            field={sourceName}
            messages={sourceErrorMessages}
          />
        )}
      </div>

      <div className="form-field">
        <label htmlFor={slugId}>
          {slugLabel}
        </label>

        <input
          id={slugId}
          name={slugName}
          type="text"
          required
          placeholder={placeholder}
          value={slug}
          onChange={handleSlugChange}
          className={
            slugHasError ? 'input--error' : undefined
          }
        />

        {slugErrorMessages && (
          <AdminFieldError
            field={slugName}
            messages={slugErrorMessages}
          />
        )}
      </div>
    </div>
  );
}