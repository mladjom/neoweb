export type UserRole = 'admin' | 'author';

export type ContentStatus = 'draft' | 'published' | 'archived';

export type ProjectStatus =
  | 'idea'
  | 'active'
  | 'paused'
  | 'completed'
  | 'abandoned';


export interface UserRow {
  id: string;
  username: string;
  display_name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}


export interface ArticleRow {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  status: ContentStatus;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}


export interface ProjectRow {
  id: string;
  author_id: string;
  name: string;
  slug: string;
  short_description: string | null;
  description: string;
  status: ProjectStatus;
  publish_status: ContentStatus;
  started_at: Date | null;
  completed_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}


export interface NoteRow {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  content: string;
  status: ContentStatus;
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}


export interface CategoryRow {
  id: string;
  parent_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}


export interface TagRow {
  id: string;
  name: string;
  slug: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}


export interface MediaRow {
  id: string;
  uploaded_by: string;
  filename: string;
  title: string | null;
  slug: string | null;
  alt_text: string;
  caption: string | null;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
}

export interface MediaVariantRow {
  id: string;
  media_id: string;
  variant: 'thumb' | 'full';
  width: number;
  height: number;
  storage_path: string;
  mime_type: string;
  size_bytes: string; // bigint → string at the pg boundary
  created_at: Date;
}


export type SessionRow = {
  id: string;
  user_id: string;
  expires_at: Date;
  created_at: Date;
  last_used_at: Date;
};

export type RelationItem = {
  id: string;
  label: string;
  sublabel?: string; // slug, status, whatever's useful context
};

export type MediaPickerItem = {
  id: string;
  label: string;
  thumbPath?: string;
  fullPath: string;
  altText: string;
  caption?: string;
};

export type SettingRow = {
  key: string;
  locale: string;
  value: string;
  updated_at: Date;
};