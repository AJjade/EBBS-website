import { Post } from '../types';
import { GENESIS_POSTS } from './genesisNotes';
import { EXODUS_POSTS } from './exodusNotes';
import { LEVITICUS_POSTS } from './leviticusNotes';
import { NUMBERS_POSTS } from './numbersNotes';
import { DEUTERONOMY_POSTS } from './deuteronomyNotes';
import { ISAIAH_POSTS } from './isaiahNotes';

export const INITIAL_POSTS: Post[] = [
  ...GENESIS_POSTS,
  ...EXODUS_POSTS,
  ...LEVITICUS_POSTS,
  ...NUMBERS_POSTS,
  ...DEUTERONOMY_POSTS,
  ...ISAIAH_POSTS,
];

export const TORAH_SEED_POSTS = INITIAL_POSTS;

export const AUTHOR = {
  id: 'simulated-admin-1',
  name: 'Admin System',
  avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Admin&backgroundColor=f8fafc',
  role: 'Administrator'
};
