import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyDriveMimeType,
  extractProjectDriveFileIds,
  filterDriveFiles,
  formatFileSize,
  mapCategoryToDriveSubfolder,
} from './driveLogic';
import { DriveFileItem } from '../types';

test('mapCategoryToDriveSubfolder maps all portfolio categories to exact Drive folders', () => {
  assert.equal(mapCategoryToDriveSubfolder('Logo Design'), 'Logo Design');
  assert.equal(mapCategoryToDriveSubfolder('Poster Design'), 'Posters');
  assert.equal(mapCategoryToDriveSubfolder('Social Media Creatives'), 'Social Media');
  assert.equal(mapCategoryToDriveSubfolder('YouTube Thumbnails'), 'YouTube Thumbnails');
  assert.equal(mapCategoryToDriveSubfolder('Instagram Reels'), 'Instagram Reels');
  assert.equal(mapCategoryToDriveSubfolder('YouTube Shorts'), 'YouTube Shorts');
  assert.equal(mapCategoryToDriveSubfolder('Video Editing'), 'Video Editing');
  assert.equal(mapCategoryToDriveSubfolder('Promotional Videos'), 'Video Editing');
  assert.equal(mapCategoryToDriveSubfolder('Brand Identity'), 'Graphic Design');
});

test('classifyDriveMimeType distinguishes videos from images', () => {
  assert.equal(classifyDriveMimeType('video/mp4'), 'video');
  assert.equal(classifyDriveMimeType('video/quicktime'), 'video');
  assert.equal(classifyDriveMimeType('image/png'), 'image');
  assert.equal(classifyDriveMimeType('image/webp'), 'image');
});

test('formatFileSize formats bytes cleanly', () => {
  assert.equal(formatFileSize(undefined), '—');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(5 * 1024 * 1024), '5.0 MB');
});

test('filterDriveFiles filters by media type and filename search', () => {
  const items: DriveFileItem[] = [
    { id: '1', name: 'hero-poster.png', mimeType: 'image/png' },
    { id: '2', name: 'brand-reel.mp4', mimeType: 'video/mp4' },
    { id: '3', name: 'youtube-thumb.jpg', mimeType: 'image/jpeg' },
  ];

  assert.equal(filterDriveFiles(items, { mediaType: 'video' }).length, 1);
  assert.equal(filterDriveFiles(items, { mediaType: 'image' }).length, 2);
  assert.equal(filterDriveFiles(items, { search: 'thumb' })[0].id, '3');
});

test('extractProjectDriveFileIds deduplicates cover, main, and gallery Drive file IDs', () => {
  const ids = extractProjectDriveFileIds({
    coverDriveFileId: 'file_a',
    mediaDriveFileId: 'file_a',
    gallery: [
      { driveFileId: 'file_b' },
      { driveFileId: '' },
      { driveFileId: 'file_c' },
    ],
  });
  assert.deepEqual(ids.sort(), ['file_a', 'file_b', 'file_c']);
});
