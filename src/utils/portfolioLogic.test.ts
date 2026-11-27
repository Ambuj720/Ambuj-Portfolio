import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsappUrl,
  filterProjects,
  reorderProjects,
  resolveProjectDisplayUrl,
  sanitizeExternalUrl,
  slugifyTitle,
  validateInquiryForm,
  validateProjectDraft,
} from './portfolioLogic';
import { STARTER_PROJECTS } from '../data/defaults';
import { Project } from '../types';

test('slugifyTitle produces clean lowercase hyphenated slugs', () => {
  assert.equal(slugifyTitle('Monolith Brand Identity 2026!'), 'monolith-brand-identity-2026');
  assert.equal(slugifyTitle('   YouTube   Thumbnail #01  '), 'youtube-thumbnail-01');
});

test('filterProjects excludes unpublished drafts by default and includes them when requested', () => {
  const sample: Project[] = [
    { ...STARTER_PROJECTS[0], id: 'p1', published: true, order: 0 },
    { ...STARTER_PROJECTS[1], id: 'p2', published: false, order: 1 },
  ];

  const publicOnly = filterProjects(sample);
  assert.equal(publicOnly.length, 1);
  assert.equal(publicOnly[0].id, 'p1');

  const withDrafts = filterProjects(sample, { includeDrafts: true });
  assert.equal(withDrafts.length, 2);
});

test('filterProjects filters accurately by section, category, featured, and search query', () => {
  const yt = filterProjects(STARTER_PROJECTS, { section: 'youtube-thumbnails' });
  assert.equal(yt.length, 1);
  assert.equal(yt[0].category, 'YouTube Thumbnails');

  const reels = filterProjects(STARTER_PROJECTS, { section: 'reels-shorts' });
  assert.equal(reels.length, 1);
  assert.equal(reels[0].category, 'Instagram Reels');

  const searched = filterProjects(STARTER_PROJECTS, { search: 'davinci' });
  assert.equal(searched.length, 1);
  assert.equal(searched[0].id, 'starter-color-grade-reel');

  const featured = filterProjects(STARTER_PROJECTS, { featuredOnly: true });
  assert.equal(featured.every((p) => p.featured), true);
});

test('reorderProjects shifts order indices cleanly up and down', () => {
  const list = STARTER_PROJECTS.slice(0, 3).map((p, idx) => ({ ...p, order: idx }));
  const movedUp = reorderProjects(list, list[1].id, 'up');
  assert.equal(movedUp[0].id, list[1].id);
  assert.equal(movedUp[0].order, 0);
  assert.equal(movedUp[1].id, list[0].id);
  assert.equal(movedUp[1].order, 1);

  const movedDown = reorderProjects(movedUp, movedUp[0].id, 'down');
  assert.equal(movedDown[1].id, list[1].id);
});

test('sanitizeExternalUrl blocks javascript and data XSS URLs', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeExternalUrl('https://instagram.com/ambuj'), 'https://instagram.com/ambuj');
  assert.equal(sanitizeExternalUrl('/src/assets/images/test.jpg'), '/src/assets/images/test.jpg');
});

test('buildWhatsappUrl handles both phone numbers and direct wa.me links', () => {
  assert.equal(buildWhatsappUrl('+91 98765 43210'), 'https://wa.me/919876543210');
  assert.equal(buildWhatsappUrl('https://wa.me/919876543210'), 'https://wa.me/919876543210');
  assert.equal(buildWhatsappUrl('123'), '');
});

test('resolveProjectDisplayUrl resolves Google Drive image and video URLs safely', () => {
  const img = resolveProjectDisplayUrl('', '1AbCdEfGhIjKlMnOpQrSt', 'image');
  assert.equal(img.isDriveEmbed, false);
  assert.match(img.src, /lh3\.googleusercontent\.com\/d\/1AbCdEfGhIjKlMnOpQrSt/);

  const vid = resolveProjectDisplayUrl('', '1AbCdEfGhIjKlMnOpQrSt', 'video');
  assert.equal(vid.isDriveEmbed, true);
  assert.match(vid.src, /drive\.google\.com\/file\/d\/1AbCdEfGhIjKlMnOpQrSt\/preview/);
});

test('validateProjectDraft rejects incomplete drafts and accepts valid drafts', () => {
  const invalid = validateProjectDraft({ title: 'A', category: '' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.category);
  assert.ok(invalid.errors.media);

  const valid = validateProjectDraft({
    title: 'Creator Documentary Edit',
    category: 'Video Editing',
    coverImageUrl: '/src/assets/images/work_video_editing.jpg',
    description: 'Full color grade and rhythmic pacing edit.',
    tags: ['Editing'],
    toolsUsed: ['Premiere Pro'],
  });
  assert.equal(valid.valid, true);
});

test('validateInquiryForm enforces required fields and email format', () => {
  const bad = validateInquiryForm({
    senderName: 'A',
    senderEmail: 'not-an-email',
    projectType: '',
    budgetOrTimeline: '',
    message: 'Short',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.senderName);
  assert.ok(bad.errors.senderEmail);
  assert.ok(bad.errors.projectType);
  assert.ok(bad.errors.message);

  const ok = validateInquiryForm({
    senderName: 'Rohan Mehta',
    senderEmail: 'rohan@example.com',
    projectType: 'YouTube Thumbnails',
    budgetOrTimeline: 'Next 2 weeks',
    message: 'Looking for 8 recurring YouTube thumbnails for our tech channel.',
  });
  assert.equal(ok.valid, true);
});
