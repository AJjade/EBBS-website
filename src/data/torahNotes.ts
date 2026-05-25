import { Post } from '../types';
import { GENESIS_CONTENT } from './genesis';
import { EXODUS_CONTENT } from './exodus';
import { LEVITICUS_CONTENT } from './levitcus';
import { NUMBERS_CONTENT } from './numbers';
import { DEUTERONOMY_CONTENT } from './deuteronomy';

export const TORAH_SEED_POSTS: Post[] = [
  {
    id: 'genesis-exegesis',
    title: 'Book 1: Genesis — Cosmic Origins and Patriarchs',
    bibleBook: 'Genesis',
    bibleChapter: 1,
    content: GENESIS_CONTENT,
    tags: ['Genesis', 'Creation', 'Patriarchs', 'Bereshit'],
    authorId: 'admin-1',
    createdAt: new Date('2026-05-01T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-01T10:00:00Z').toISOString()
  },
  {
    id: 'exodus-exegesis',
    title: 'Book 2: Exodus — Covenant Deliverance and Law',
    bibleBook: 'Exodus',
    bibleChapter: 1,
    content: EXODUS_CONTENT,
    tags: ['Exodus', 'Passover', 'Tabernacle', 'Sinaitic Covenant'],
    authorId: 'admin-1',
    createdAt: new Date('2026-05-05T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-05T10:00:00Z').toISOString()
  },
  {
    id: 'levitcus-exegesis', // keeping the ID key exactly as used in initial app states to prevent state mismatches
    title: 'Book 3: Leviticus — Priestly Protocols and Calendars',
    bibleBook: 'Leviticus',
    bibleChapter: 1,
    content: LEVITICUS_CONTENT,
    tags: ['Leviticus', 'Offerings', 'Feasts', 'Holy Code'],
    authorId: 'admin-1',
    createdAt: new Date('2026-05-10T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-10T10:00:00Z').toISOString()
  },
  {
    id: 'numbers-exegesis',
    title: 'Book 4: Numbers — Wilderness Trials and Conquests',
    bibleBook: 'Numbers',
    bibleChapter: 1,
    content: NUMBERS_CONTENT,
    tags: ['Numbers', 'Wilderness', 'Wandering', 'Census'],
    authorId: 'admin-1',
    createdAt: new Date('2026-05-15T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-15T10:00:00Z').toISOString()
  },
  {
    id: 'deuteronomy-exegesis',
    title: 'Book 5: Deuteronomy — Covenants Rewritten and Moses\\\' Death',
    bibleBook: 'Deuteronomy',
    bibleChapter: 1,
    content: DEUTERONOMY_CONTENT,
    tags: ['Deuteronomy', 'Covenant', 'Shema', 'Moses'],
    authorId: 'admin-1',
    createdAt: new Date('2026-05-20T10:00:00Z').toISOString(),
    updatedAt: new Date('2026-05-20T10:00:00Z').toISOString()
  }
];
