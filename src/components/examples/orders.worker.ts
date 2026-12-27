// Keep the data here. The page sends a prefix and receives a count and three examples.
const orders = Array.from({ length: 50000 }, (_, i) => String(10000 + i))
self.onmessage = (event: MessageEvent<string>) => {
  const matches = orders.filter(id => id.startsWith(event.data))
  self.postMessage({ prefix: event.data, count: matches.length, sample: matches.slice(0, 3) })
}
export {}
