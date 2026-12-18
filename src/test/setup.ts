import '@testing-library/jest-dom/vitest'
import { initCatalog } from '../content/catalog'
import topics from '../content/generated/topics.json'
import type { Topic } from '../content/types'

initCatalog(topics as Topic[])
