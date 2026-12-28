import { describe, expect, it } from 'vitest'
import { pageTitle } from './pageTitle'
import { allTopics } from '../../content/catalog'

describe('pageTitle', () => {
  const t = allTopics[0]!
  it('names the quest on home and section maps', () => {
    expect(pageTitle('/', null)).toBe('All sections · Learning Quest')
    expect(pageTitle('/s/frontend', 'frontend')).toBe('Frontend · Learning Quest')
  })
  it('names the page and topic', () => {
    expect(pageTitle(`/topic/${t.slug}`, 'system-design')).toBe(`${t.title} · System Design · Learning Quest`)
    expect(pageTitle(`/quiz/${t.slug}`, 'system-design')).toBe(`Quiz: ${t.title} · System Design · Learning Quest`)
    expect(pageTitle('/settings', null)).toBe('Settings · Learning Quest')
  })
  it('matches the selected activity even when the path stays the same', () => {
    expect(pageTitle('/find', null)).toBe('Find a problem · Learning Quest')
    expect(pageTitle('/find', null, 'experiments')).toBe('Labs · Learning Quest')
    expect(pageTitle('/find', null, 'sql')).toBe('SQL practice · Learning Quest')
    expect(pageTitle('/find', null, 'bosses')).toBe('Boss fights · Learning Quest')
    expect(pageTitle('/sets', null)).toBe('Sets of 3 · Learning Quest')
  })
  it('says when a page is missing', () => {
    expect(pageTitle('/nope', null)).toBe('Page not found · Learning Quest')
    expect(pageTitle('/topic/nope', null)).toBe('Page not found · Learning Quest')
  })
})
