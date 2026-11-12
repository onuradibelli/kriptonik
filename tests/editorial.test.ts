import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
const root = process.cwd();
const directory = path.join(root, 'content/guides');
const guides = readdirSync(directory).filter((file) => file.endsWith('.json')).map((file) => JSON.parse(readFileSync(path.join(directory, file), 'utf8'))).filter((guide) => guide.status !== 'draft');

test('published guides have traceable sources, consistent citations and valid images', () => {
  const slugs = new Set(guides.map((g) => g.slug));
  assert.equal(slugs.size, guides.length);
  assert.ok(guides.length > 0);
  for (const guide of guides) {
    assert.equal(guide.status, 'published', guide.slug);
    assert.ok(guide.sections.length >= 3, guide.slug);
    assert.ok(guide.sources.length >= 2, guide.slug);
    assert.ok(new Set(guide.sources.map((s) => s.organization)).size >= 2, `${guide.slug}: multiple source organizations`);
    const ids = new Set(guide.sources.map((s) => s.id));
    for (const section of guide.sections) {
      assert.ok(section.paragraphs.length, `${guide.slug}: paragraph`);
      for (const id of section.sourceIds || []) assert.ok(ids.has(id), `${guide.slug}: source ${id}`);
    }
    for (const source of guide.sources) {
      assert.equal(new URL(source.url).protocol, 'https:');
      assert.ok(Date.parse(source.accessedAt));
    }
    for (const field of ['hero', 'thumbnail', 'socialImage']) {
      assert.ok(guide[field]?.startsWith('/rehber-gorseller/'), `${guide.slug}: ${field}`);
      assert.ok(existsSync(path.join(root, 'public', guide[field])), `${guide.slug}: missing ${field}`);
    }
    assert.ok(guide.heroAlt.includes('temsili'), `${guide.slug}: illustration disclosure`);
    for (const slug of guide.relatedGuides) {
      assert.notEqual(slug, guide.slug);
      assert.ok(slugs.has(slug), `${guide.slug}: broken related link ${slug}`);
    }
    assert.ok(Date.parse(guide.updatedAt) >= Date.parse(guide.publishedAt));
  }
});

test('every article publishes a titled watermarked rendition and no old unmarked asset',()=>{
 for(const guide of guides){
  assert.equal(guide.imageVersion,'kriptonik-watermark-v2');
  assert.equal(guide.heroWidth,1200);assert.equal(guide.heroHeight,630);
  const png=readFileSync(path.join(root,'public',guide.socialImage));
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
  assert.equal(existsSync(path.join(root,'public/rehber-gorseller',guide.slug+'.webp')),false);
 }
});
