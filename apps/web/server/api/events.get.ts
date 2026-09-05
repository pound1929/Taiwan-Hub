export default defineEventHandler((event) => {
  const { apiOrigin } = useRuntimeConfig(event)
  return $fetch(`${apiOrigin}/api/v1/events`)
})
