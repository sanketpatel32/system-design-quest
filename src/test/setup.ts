import '@testing-library/jest-dom/vitest'
import { initCatalog } from '../content/catalog'
import { fullCatalog } from './topics'
import { summarise } from '../content/summary'

initCatalog(fullCatalog.map(t => summarise(t, '/assets/lessons/' + t.id + '.json')))
